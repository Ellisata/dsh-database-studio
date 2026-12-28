# 更新日志

本文件记录 dsh-database-studio 的重要变更，遵循[语义化版本](https://semver.org/)。每个版本先列中文条目，再列英文条目。

All notable changes to dsh-database-studio are documented here, following
[Semantic Versioning](https://semver.org/). Chinese entries come first under
each release, followed by English entries.

## [Unreleased]

### 修复

- **SQL 护栏与行数上限**：`applyRowLimit` 不再被名为 `limit` 的列/别名/表名或 `(SELECT …) UNION (SELECT …)` 的括号结构误导，始终为 `SELECT` / `WITH` 注入或收紧顶层 `LIMIT`；时间范围护栏的顶层 `LIMIT` 判定同步修正。`WITH` 查询补齐 `SELECT … INTO` 只读拦截，且只把语句起始位置的写关键字视为写入，`WITH x AS (SELECT update FROM …)` 等列名不再被误报。数据库 HTTP 响应改为流式读取并限制 16MB；物模型源的请求取消与 JSONata 中止统一返回 `query-cancelled`；旧看板缺少 `widgets` 时删除报表不再抛错；React StrictMode 下页面焦点/意图处理恢复可用。

### 性能

- **存储与查询热路径**：字典实体冻结后写时复制共享，修改报表/看板等其他实体不再克隆或重写大字典（10k 属性字典下小实体写入约从 45ms 降到 2.5ms）；`state()` 与只读查询改用无克隆视图，查询结果字典索引按对象缓存（每次结果附加标签约从 32ms 降到 1.3ms）；写操作只序列化变化实体；SQLite 连接初始化不再每次重设 WAL/synchronous。
- **凭据读取**：reconcile 干净后跳过 pending 记录读取，`state()` 缓存连接的 `hasSecret` / 物模型源的 `hasApiKey` 标志，列表刷新不再逐个读取凭据库。
- **客户端渲染**：图表预览按数据与配置缓存、看板组件数据子树在拖拽时保持稳定；看板拖拽测量网格与组件矩形一次并复用；物模型手动条目列表分页显示（每次 40 个并保留手动条目）；AI 推荐预览进入视口后才发起查询；窗口焦点刷新做 1 秒合并；报表列表用量统计改为按看板/组件一次聚合。

### Fixed

- **SQL guardrails and row limits**: `applyRowLimit` is no longer fooled by columns/aliases/tables named `limit` or `(SELECT …) UNION (SELECT …)` parenthesized unions, and the time-range guard's top-level LIMIT detection matches. `WITH` queries now block `SELECT … INTO` and only treat write keywords at statement starts as writes, so columns named `update`/etc. are not rejected. Database HTTP responses are streamed with a 16MB cap; thing-source request cancellation and JSONata aborts report `query-cancelled`; deleting a report no longer throws for legacy dashboards without a `widgets` array; page intent/focus handling works again under React StrictMode.

### Performance

- **Store and query hot paths**: frozen dictionary entities are shared copy-on-write, so unrelated mutation no longer clones or rewrites a large dictionary (~45ms to ~2.5ms per small-entity write with a 10k-property dictionary); `state()` and read-only queries use clone-free views, and per-result dictionary label indexes are cached per dictionary object (~32ms to ~1.3ms per result); writes serialize only changed entities; SQLite initialization no longer re-applies WAL/synchronous on every connection.
- **Credential reads**: pending reads are skipped once reconciliation is clean, and `state()` caches `hasSecret` / `hasApiKey` flags so list refreshes no longer read the credential store per connection or source.
- **Client rendering**: chart previews are memoized by data/config and widget data subtrees stay stable during dashboard drags; pointer drags measure grid and widget rects once; the manual dictionary model list is paged (40 at a time, manual entries kept visible); AI suggestion previews query only when scrolled near the viewport; focus refreshes are coalesced over a 1s window; report usage counts aggregate dashboards/widgets in one pass.

## [0.2.0] - 2026-12-27

### 新增

- **看板时间范围**：看板新增 `timeRange` 配置（`1h` / `6h` / `24h` / `7d` / `30d`，默认 `24h`，旧看板自动按 `24h` 读取），编辑时在「时间范围」中选择；查看状态下工具栏提供「查看时间范围」下拉，可临时切换当前视图的时间范围而不修改保存的配置，切换后组件重新查询、自动刷新也按当前查看范围运行。报表 SQL 新增两个受控时间宏：`{{range}}`（时间范围起点，TDengine 展开为 `NOW() - 24h` 等，InfluxDB 3 展开为 `now() - INTERVAL '24 hours'` 等）和 `{{bucket}}`（与范围匹配的聚合桶宽，TDengine 用于 `INTERVAL({{bucket}})`，InfluxDB 3 用于 `date_bin({{bucket}}, time)`），由宿主在只读校验、时间范围护栏和执行前按连接引擎与看板范围展开；字符串和注释中的宏不会被替换，其余 `{{start}}` 等占位符仍按 `sql-placeholder` 拒绝，`db_query` 不展开宏。未使用宏的报表仍按自身 SQL 执行，报表页预览按默认近 24 小时展开。看板模板导出 / 导入保留 `timeRange`（旧模板缺省为 `24h`）；`db_list_dashboards` / `db_get_dashboard` 返回 `timeRange`，`db_propose_dashboard` / `db_save_dashboard` 支持 `timeRange` 参数；新增 `shared/time-range.js`，报表、看板与工具说明、两种语言的文案和指南同步更新。

### 兼容性

- **兼容 DSH `0.4.0-rc.1`**：`engines.dsh` 更新为 `^0.3.0-rc.4 || ^0.4.0-rc.1`，在继续支持 DSH `0.3.x` 的同时可在 DSH `0.4.0-rc.1` 上安装并激活（此前 `^0.3.0-rc.4` 会被 DSH 0.4 的版本兼容检查拒绝）。已按 0.4.0-rc.1 核对并实测插件依赖的宿主契约：`tools.register`、skills 注册、凭据记录读写、Connection RPC `handle`、`ctx.effect`、客户端 `__ModuleLoader__`、`slots` / `locale` / `layout` / `sessions` / `uiWorkspace` / `uiConversation` 服务与 `main` / `sidebar.panellist` / `conversation.chat.turnTail` 槽位；AI 推荐对话的工作区选择同时识别 DSH 0.4 工作区环境的多个文件夹（`workspaces.environments`），会话 cwd 位于非主目录时也能落到正确工作区。新增 `test/compatibility.test.mjs` 校验 `engines.dsh` 范围，无需迁移数据。

### Added

- **Dashboard time range**: dashboards gain a `timeRange` setting (`1h` / `6h` / `24h` / `7d` / `30d`, default `24h`; legacy dashboards read as `24h`) chosen in the editor's **Time range** field. View mode adds a **View time range** dropdown that temporarily switches the current view without changing the saved setting; widgets requery on switch and auto-refresh follows the active view range. Report SQL gains two controlled time macros: `{{range}}` (range start — TDengine expands to `NOW() - 24h`, InfluxDB 3 to `now() - INTERVAL '24 hours'`, and so on) and `{{bucket}}` (matching bucket width — TDengine `INTERVAL({{bucket}})`, InfluxDB 3 `date_bin({{bucket}}, time)`), expanded by the host for the connection engine and dashboard range before the read-only check, time-range guardrail and execution. Macros inside strings and comments are untouched, every other placeholder such as `{{start}}` is still rejected with `sql-placeholder`, and `db_query` never expands macros. Reports without macros keep running their own SQL; report previews expand with the default last 24 hours. Dashboard template export / import preserves `timeRange` (older templates default to `24h`); `db_list_dashboards` / `db_get_dashboard` report `timeRange` and `db_propose_dashboard` / `db_save_dashboard` accept it. Adds `shared/time-range.js` and updates report/dashboard/tool descriptions, both locales and the guides.

### Compatibility

- **Compatible with DSH `0.4.0-rc.1`**: `engines.dsh` is now `^0.3.0-rc.4 || ^0.4.0-rc.1`, so the plugin keeps supporting DSH `0.3.x` while installing and activating on DSH `0.4.0-rc.1` (the previous `^0.3.0-rc.4` is rejected by DSH 0.4's version compatibility check). The host contracts the plugin uses were checked and exercised on 0.4.0-rc.1: `tools.register`, skill registration, credential record reads/writes, Connection RPC `handle`, `ctx.effect`, the client `__ModuleLoader__`, the `slots` / `locale` / `layout` / `sessions` / `uiWorkspace` / `uiConversation` services and the `main` / `sidebar.panellist` / `conversation.chat.turnTail` slots. Advisory-conversation workspace picking now also recognizes the multiple folders of a DSH 0.4 workspace environment (`workspaces.environments`), so a session whose cwd is outside the main folder still lands in the right workspace. Adds `test/compatibility.test.mjs` to guard the `engines.dsh` range; no data migration is needed.

## [0.1.3] - 2026-12-25

### 新增

- **时序查询护栏**：`lib/sql.js` 新增 `analyzeTimeRange` 词法分析，识别 `SELECT` / `WITH` 的 `WHERE` / `HAVING` / `ON` 谓词是否限定时间范围（常见时间列名、`NOW()` / `now()` / `CURRENT_TIMESTAMP` / ISO 日期字符串）。扫描普通时序表且既没有时间条件也没有顶层 `LIMIT` 的查询会被拦截并返回 `sql-time-range`；只有 `LIMIT` 时在查询结果 `warnings` 中返回 `time-range-missing`，固定绝对时间范围返回 `time-range-absolute` 并建议改用相对时间。报表保存、AI 推荐与看板模板导入复用同一规则；SQL 中的 `{{start}}`、`${start}`、`:start` 等模板占位符会被 `sql-placeholder` 拒绝，并提示改用数据库原生相对时间表达式（TDengine `WHERE ts >= NOW() - 24h`，InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`）。同时把查询超时（`DEFAULT_TIMEOUT_MS` 20 秒）与连接测试超时（`CONNECTION_TEST_TIMEOUT_MS` 10 秒）统一为具名常量并明确超时错误提示；`db_query` 输出新增 `warnings` 字段，报表查询预览显示提示；`db-report-advisor` 技能与工具说明补充了无时间条件、20 秒超时、时间范围占位符和相对时间的最佳实践，指南新增「时序查询护栏」章节。
- **30 秒功能演示动图**：新增 `docs/demo-30s.gif`（1120×800，30 秒，约 9.5 MB），覆盖看板总览、只读 SQL 查询预览、AI 推荐看板与拖拽互换卡片；中英文 README 首屏已嵌入，详细说明与演示数据集文档已添加链接。
- **看板模板导出 / 导入（静态只读分享）**：看板页顶部新增「导出模板」与「导入模板」。导出生成脱敏的 `*.dashboard-template.json`（格式 `dsh-database-studio.dashboard-template`，版本 1），只包含连接占位符（名称、类型、数据库、默认超级表）、被引用报表的只读 SQL 与图表配置、12 列网格布局和主题，不含密码、Token、连接地址、用户名或本地实体 id。导入支持粘贴 JSON 或选择文件，先只读预览报表 SQL 与连接占位符，再把每个占位符绑定到本机同类已有连接；导入在单个事务中重新校验只读 SQL 与图表/布局并新建独立报表和看板，忽略模板中的凭据类额外字段，绝不创建或修改连接与凭据。新增 `dashboards.export` / `dashboards.import` RPC；共享规则位于 `shared/dashboard-template.js`，宿主逻辑位于 `lib/dashboard-template.js`，连接匹配建议在导入预览中自动预选。

### Added

- **Time-series query guardrails**: `lib/sql.js` adds an `analyzeTimeRange` lexical analysis that detects whether `SELECT` / `WITH` statements bound time in `WHERE` / `HAVING` / `ON` predicates (common time column names, `NOW()` / `now()` / `CURRENT_TIMESTAMP` / ISO date strings). Queries that scan an ordinary time-series table with neither a time condition nor a top-level `LIMIT` are rejected with `sql-time-range`; `LIMIT`-only queries return a `time-range-missing` warning in the result's `warnings`, and fixed absolute time ranges return `time-range-absolute` suggesting relative time. Report saving, AI suggestions and dashboard template import share the rule; template placeholders such as `{{start}}`, `${start}` and `:start` are rejected with `sql-placeholder`, with guidance to use native relative time expressions (TDengine `WHERE ts >= NOW() - 24h`, InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`). Query timeout (`DEFAULT_TIMEOUT_MS`, 20 seconds) and connection-test timeout (`CONNECTION_TEST_TIMEOUT_MS`, 10 seconds) are named constants with clearer timeout errors; `db_query` output gains a `warnings` field and report query previews display warnings; the `db-report-advisor` skill and tool descriptions document missing-time, timeout, placeholder and relative-time best practices, and the guides add a "Time-series query guardrails" section.
- **30-second demo GIF**: add `docs/demo-30s.gif` (1120×800, 30 seconds, ~9.5 MB) covering the dashboard overview, live read-only SQL preview, AI dashboard suggestions and drag-to-swap cards; embedded at the top of both READMEs and linked from the detailed guide and demo docs.
- **Dashboard template export / import (static read-only sharing)**: the Dashboards tab adds **Export template** and **Import template**. Export writes a sanitized `*.dashboard-template.json` (format `dsh-database-studio.dashboard-template`, version 1) holding only connection placeholders (name, kind, database, default super table), referenced reports' read-only SQL and chart configuration, 12-column grid layout and theme — no password, token, connection address, username or local entity id. Import accepts pasted JSON or a file, previews report SQL and connection placeholders read-only, then binds each placeholder to an existing same-kind local connection; import re-validates read-only SQL, chart config and layout in one transaction, creates independent reports and a dashboard, ignores credential-like extra fields, and never creates or modifies connections or credentials. Adds `dashboards.export` / `dashboards.import` RPC actions; shared format rules live in `shared/dashboard-template.js`, host logic in `lib/dashboard-template.js`, and the import preview suggests local connection bindings automatically.

## [0.1.2] - 2026-12-24

### 新增

- **可复现演示环境**：新增 `demo/` 目录，包含 InfluxDB 3 Core / TDengine 3.x 的 Docker Compose、固定种子的智能电表演示数据脚本 `demo/seed.mjs`（4 台电表 × 7 天 = 8064 行读数 + 9 条告警，写入后校验行数并打印连接参数）、物模型演示接口 `demo/thing-model-server.mjs` 与演示说明；新增 `test/demo-seed.test.mjs` 确定性测试和 CI `demo-smoke` 作业。
- **编码字典自定义翻译列名**：每个数据连接的编码字典支持自定义「模型编码列名」和「属性编码列名」（可填多个逗号或换行分隔的列名，留空可关闭该类列翻译，默认仍为 `thing_model_code` / `property_code`），通过新增的 `dictionaries.save` RPC 保存或随同步一并提交，再次同步会保留配置；字典不再绑定单一表结构，查询结果与图表按配置的列名解析中文名。
- **编码字典手动条目**：除物模型接口同步外，每个数据连接的编码字典支持手动添加、编辑、删除模型和属性条目（`dictionaries.manual.save` / `dictionaries.manual.delete` RPC）；手动条目与同步条目分层存储并合并生效，同键时手动条目优先（标记「手动覆盖」），再次同步只替换同步部分并保留手动条目，删除手动覆盖恢复同步值；没有物模型源时也可只用手动配置，删除最后一个手动条目后空字典自动移除。
- **README 首屏定位**：中英文 README 首屏新增与 `dsh-db-studio` 的对比表、「30 秒试一下」演示步骤和命令行安装方式。

### 变更

- **TDengine 改为库级连接 + 可选默认超级表**：连接不再必填超级表，可访问整个数据库中的任意超级表或子表，只读 SQL 预检不再要求查询必须引用某个超级表；`superTable` 变为可选的默认超级表，`db_describe` 不传 `table` 时优先描述默认超级表、否则列出库中超级表，`db_query`/报表可自由查询库中表。AI 推荐报表复用 InfluxDB 3 的多表挑选体验：通过 `connections.tables` RPC 列出 TDengine 库中的超级表（`SHOW STABLES`），可多选最多 8 张限定分析范围，配置了默认超级表时默认勾选它。

### Added

- **Reproducible demo environment**: new `demo/` directory with a Docker Compose file for InfluxDB 3 Core / TDengine 3.x, the fixed-seed smart-meter dataset script `demo/seed.mjs` (4 meters × 7 days = 8064 readings + 9 alarms; verifies row counts and prints connection values), the mock thing-model endpoint `demo/thing-model-server.mjs` and demo docs; plus the deterministic `test/demo-seed.test.mjs` test and a CI `demo-smoke` job.
- **Custom translation columns for code dictionaries**: each connection's code dictionary supports custom "Model code columns" and "Property code columns" (comma- or newline-separated lists; leave blank to disable that column type; defaults remain `thing_model_code` / `property_code`). They are saved through the new `dictionaries.save` RPC or together with a sync, and resync preserves them. Query results and charts resolve Chinese names from the configured column names, so dictionaries are no longer tied to one table schema.
- **Manual dictionary entries**: besides thing-model API sync, each connection's code dictionary supports manually adding, editing and deleting model and property entries (`dictionaries.manual.save` / `dictionaries.manual.delete` RPC). Manual and synced entries are stored in separate layers and merged; on the same key the manual entry wins (marked "Manual override"), resyncing replaces only the synced layer and keeps manual entries, and deleting an override restores the synced value. A dictionary can also be built purely manually without a thing-model source; deleting its last manual entry removes the empty dictionary.
- **README first-screen positioning**: both READMEs now open with a comparison against `dsh-db-studio`, a "Try it in 30 seconds" demo walkthrough, and command-line install commands.

### Changed

- **TDengine is now a database-level connection with an optional default super table**: the super table is no longer required; a connection can query any super table or child table in the database, and the read-only SQL pre-check no longer requires queries to reference one super table. `superTable` becomes an optional default super table; `db_describe` without `table` describes the default super table when configured and otherwise lists the database's super tables, while `db_query` and reports may query any table in the database. AI report suggestions reuse the InfluxDB 3 multi-table picker: the `connections.tables` RPC lists TDengine super tables (`SHOW STABLES`), up to 8 can be selected to scope analysis, and a configured default super table starts selected.

## [0.1.1] - 2026-12-22

### 新增

- **报表推荐技能**：新增内置运行时技能 `db-report-advisor`，支持 `/db-report-advisor` 显式调用；按表结构与轻量画像选择图表类型，所有候选 SQL 须经 `db_query` 验证，并引用实际证据说明「为什么适合」，用户确认后才保存报表。技能经宿主 skills 服务可选注册，宿主缺少 skills 服务时插件仍正常启用。
- **报表页 AI 推荐按钮**：报表页新增「AI 推荐报表」按钮，选择目标数据连接（可选补充说明）后新建一个 AI 对话（优先通过 `uiWorkspace.connectWorkspace` 复用目标工作区的空白会话或创建新会话）并发送带 `/db-report-advisor` 的提示，避免污染已有对话；发送通过 `sessions.using` 保留会话后调用 Session 接口的 `prompt`（与聊天输入框同一路径），成功后用 `uiWorkspace.openSession` 切换到该对话；同时兼容旧版宿主的 `connection.api.sessions.*`、`sessions.scope().conversation` 与最近会话回退，无法解析会话时附带诊断信息。
- **AI 推荐报表可选表范围**：选择 InfluxDB 3 连接后，表单通过新增的 `connections.tables` RPC 列出库中用户表，可按需多选最多 8 张来限定分析和推荐范围（不选则由 AI 自行挑选；TDengine 连接只读显示其超级表）；选中的表写入 `/db-report-advisor` 提示，技能据此跳过让用户选表的步骤，只在指定表内画像和推荐。
- **看板推荐技能**：新增内置运行时技能 `db-dashboard-advisor`，支持 `/db-dashboard-advisor` 显式调用；只编排已保存报表（不生成 SQL、不编造 `reportId`），先检查现有看板，再按 12 列网格、图表尺寸、主题与刷新间隔规则组合候选，引用报表名称、图表类型、连接和布局取舍说明理由，经 `db_propose_dashboard` 提交到看板页的「AI 推荐看板（待确认）」区，用户确认后才保存为正式看板。
- **看板 AI 推荐与工具**：新增 `db_list_dashboards`、`db_get_dashboard`、`db_propose_dashboard`、`db_save_dashboard` 工具和看板页「AI 推荐看板」按钮（新建 AI 对话并发送 `/db-dashboard-advisor` 提示，可多选最多 12 张报表限定范围）；待确认看板推荐保存在新增的 `dashboard_suggestions` 表（状态版本 v4，旧数据自动迁移），看板页显示真实预览并支持保存或忽略；删除报表时自动清理待确认推荐中对它的引用。

### Added

- **Report advisor skill**: new embedded runtime skill `db-report-advisor`, invocable with `/db-report-advisor`; selects chart types from table structure and lightweight profiling, verifies every candidate SQL through `db_query`, and explains "why it fits" with observed evidence; reports are saved only after user confirmation. The skill registers through the optional host skills service, so the plugin still activates on hosts without skill support.
- **Reports page AI suggestion button**: the Reports page adds an "AI report suggestions" button that picks a target connection (plus optional extra instructions), starts a new AI conversation (preferring `uiWorkspace.connectWorkspace` to reuse the target workspace's blank session or create one) and sends a `/db-report-advisor` prompt there, keeping existing conversations clean; sending retains the session through `sessions.using` and calls the Session face's `prompt` (the same path as the composer), then reveals the conversation through `uiWorkspace.openSession`. Older hosts fall back to `connection.api.sessions.*`, `sessions.scope().conversation` or the most recent session, and unresolvable sessions include diagnostics.
- **Optional table scope for AI suggestions**: after picking an InfluxDB 3 connection, the form loads the database's user tables through the new `connections.tables` RPC and lets the user pick up to 8 to scope analysis and recommendations (empty lets the AI choose; TDengine connections show their super table read-only). The picked tables go into the `/db-report-advisor` prompt, and the skill skips its table-picking step to profile and recommend only within those tables.
- **Dashboard advisor skill**: new embedded runtime skill `db-dashboard-advisor`, invocable with `/db-dashboard-advisor`; it only composes saved reports (no SQL generation, no fabricated `reportId`), checks existing dashboards first, arranges candidates under the 12-column grid, chart-size, theme and refresh-interval rules, explains choices with report names, chart types, connections and layout trade-offs, and submits them through `db_propose_dashboard` to the Dashboards page's "AI dashboard suggestions (pending)" area; dashboards are saved only after user confirmation.
- **Dashboard AI suggestions and tools**: new `db_list_dashboards`, `db_get_dashboard`, `db_propose_dashboard` and `db_save_dashboard` tools plus an **AI dashboard suggestions** button on the Dashboards page (starts a new AI conversation with the `/db-dashboard-advisor` prompt and lets the user scope up to 12 reports); pending dashboard suggestions live in the new `dashboard_suggestions` table (state version v4, old data migrates automatically), render real previews on the Dashboards page and can be saved or dismissed; deleting a report prunes pending suggestions that referenced it.

## [0.1.0] - 2026-12-22

首个公开版本，以 MIT 协议开源。

### 新增

- **数据库工作台**：为 DeepSeek Harness 提供连接、报表、看板、物模型四个页签的完整数据工作区。
- **数据连接**：配置并测试 TDengine 3.x（HTTP REST / taosAdapter）与 InfluxDB 3 连接；连接地址自动去除多余接口后缀；明文 `http://` 非本机地址提示风险并二次确认；支持复制连接（凭据在宿主端一并复制，不回传页面）。
- **19 种图表类型**：折线图、面积图、柱状图、柱线组合、堆叠柱状图、堆叠面积图、双轴组合、散点图、热力图、直方图、指标卡、仪表盘、液位 / 储罐图、Sparkline 指标卡、饼图、环形图、告警列表、状态时间线、数据表；全部为手写 SVG，无额外图表库依赖。
- **拖拽看板**：12 列网格布局，从报表抽屉拖入、移动、交换与缩放；经典浅色、四套浅色预置、五套驾驶舱极光风格与高级自定义配色；按看板设置自动刷新间隔。
- **物模型与编码字典**：配置物模型 OpenAPI 来源（请求头/查询参数鉴权、固定请求头与参数、页码或游标分页），通过字段映射或隔离工作线程中的 JSONata 脚本转换为固定结构，再同步到数据连接的编码字典；查询结果中的 `thing_model_code`、`property_code` 列在浏览器端解析为中文名。
- **AI 工具**：`db_list_connections`、`db_describe`、`db_query`（只读 SQL）与 `db_save_report`，与页面表单共用同一套宿主校验与存储逻辑，不返回凭据明文。
- **只读 SQL 防护**：词法分析确认单条只读语句，阻止 `SELECT INTO` 和 `WITH` 中的写语句；TDengine 查询须引用已配置超级表；顶层 `LIMIT` 收紧到 `maxRows + 1`；单次查询 20 秒超时、连接测试 10 秒超时。
- **查询协调器**：相同连接快照与 SQL 的并发请求合并执行，最多同时执行 4 个数据查询，取消信号可中止底层请求。
- **凭据与存储**：数据库连接密钥与物模型 API Key 只写入 DSH 凭据库，使用 `SecretJournal` 暂存意图协议与崩溃恢复对账；状态保存在 Node 内置 `node:sqlite`（WAL + `synchronous=FULL`），支持 `dataDir` 配置、旧 JSON 自动迁移与目录数据迁入。
- **工程配套**：宿主拆分为工具（`tools.js`）、RPC 路由（`routes.js`）、契约（`contracts.js`）、诊断（`diagnostics.js`）与宿主适配（`host-adapter.js`）；客户端源码位于 `src/client/` 并由 esbuild 构建为 `client.js`；`shared/` 存放双端共享规则并有 Host↔Client 一致性测试；123 个 `node --test` 用例、GitHub Actions CI、MIT `LICENSE`、中英文 README（默认中文）。

### 兼容性

- **依赖 DSH `0.3.x`（`^0.3.0-rc.4`）与 Node.js `>=22.13`**；首个公开发布版本，不涉及迁移。

### Added

- **Database workspace**: a full data workspace in DeepSeek Harness with Connections, Reports, Dashboards, and Thing models tabs.
- **Connections**: configure and test TDengine 3.x (HTTP REST / taosAdapter) and InfluxDB 3 connections; base addresses are normalized by stripping redundant endpoint suffixes; plain `http://` links to non-local hosts show a warning and require confirmation; connections can be duplicated with credentials copied host-side and never returned to the browser.
- **19 chart types**: line, area, bar, combo, stacked bar, stacked area, dual-axis combo, scatter, heatmap, histogram, stat, gauge, tank / level, sparkline stat, pie, donut, alarm list, state timeline, and table; all rendered with hand-written SVG and no charting library dependency.
- **Drag-and-drop dashboards**: 12-column grid layout; drag reports from the drawer, move, swap, and resize widgets; classic light, four light presets, five cockpit aurora styles, and advanced custom colors; optional per-dashboard auto-refresh interval.
- **Thing models and code dictionaries**: configure thing-model OpenAPI sources (header/query API-key auth, fixed headers and query parameters, page or cursor pagination), transform responses into the fixed shape with field mapping or a JSONata script in an isolated worker thread, and sync the result into a connection's code dictionary; `thing_model_code` and `property_code` result columns are resolved to display names in the browser.
- **AI tools**: `db_list_connections`, `db_describe`, `db_query` (read-only SQL), and `db_save_report`, sharing the host validation and storage logic with the page forms and never returning plaintext credentials.
- **Read-only SQL guard**: lexical analysis ensures a single read-only statement and blocks `SELECT INTO` and write statements inside `WITH`; TDengine queries must reference the configured super table; the top-level `LIMIT` is tightened to `maxRows + 1`; queries time out after 20 seconds and connection tests after 10 seconds.
- **Query coordinator**: identical in-flight queries for the same connection snapshot and SQL are deduplicated, at most four data queries run at once, and cancellation signals abort the underlying request.
- **Credentials and storage**: database secrets and thing-model API keys live only in the DSH credential store using the `SecretJournal` staged-intent protocol with crash recovery; state is stored in Node's built-in `node:sqlite` (WAL + `synchronous=FULL`) with `dataDir` configuration, automatic legacy JSON migration, and one-time seeding from the default directory.
- **Project tooling**: Host split into tools (`tools.js`), RPC routes (`routes.js`), contracts (`contracts.js`), diagnostics (`diagnostics.js`), and host adapter (`host-adapter.js`); Client sources live in `src/client/` and bundle to `client.js` via esbuild; `shared/` holds cross-runtime rules with Host↔Client parity tests; 123 `node --test` cases, GitHub Actions CI, MIT `LICENSE`, and Chinese/English READMEs (Chinese by default).

### Compatibility

- **Requires DSH `0.3.x` (`^0.3.0-rc.4`) and Node.js `>=22.13`**; this is the first public release, with no migration involved.

[0.1.0]: https://github.com/Ellisata/dsh-database-studio/releases/tag/v0.1.0
