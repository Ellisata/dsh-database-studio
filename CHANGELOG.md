# 更新日志

本文件记录 dsh-database-studio 的重要变更，遵循[语义化版本](https://semver.org/)。每个版本先列中文条目，再列英文条目。

All notable changes to dsh-database-studio are documented here, following
[Semantic Versioning](https://semver.org/). Chinese entries come first under
each release, followed by English entries.

## [Unreleased]

### 新增

- **可复现演示环境**：新增 `demo/` 目录，包含 InfluxDB 3 Core / TDengine 3.x 的 Docker Compose、固定种子的智能电表演示数据脚本 `demo/seed.mjs`（4 台电表 × 7 天 = 8064 行读数 + 9 条告警，写入后校验行数并打印连接参数）、物模型演示接口 `demo/thing-model-server.mjs` 与演示说明；新增 `test/demo-seed.test.mjs` 确定性测试和 CI `demo-smoke` 作业。
- **README 首屏定位**：中英文 README 首屏新增与 `dsh-db-studio` 的对比表、「30 秒试一下」演示步骤和命令行安装方式。

### Added

- **Reproducible demo environment**: new `demo/` directory with a Docker Compose file for InfluxDB 3 Core / TDengine 3.x, the fixed-seed smart-meter dataset script `demo/seed.mjs` (4 meters × 7 days = 8064 readings + 9 alarms; verifies row counts and prints connection values), the mock thing-model endpoint `demo/thing-model-server.mjs` and demo docs; plus the deterministic `test/demo-seed.test.mjs` test and a CI `demo-smoke` job.
- **README first-screen positioning**: both READMEs now open with a comparison against `dsh-db-studio`, a "Try it in 30 seconds" demo walkthrough, and command-line install commands.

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

- **依赖 DSH `^0.3.0-rc.4` 与 Node.js `>=22.13`**；首个公开发布版本，不涉及迁移。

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

- **Requires DSH `^0.3.0-rc.4` and Node.js `>=22.13`**; this is the first public release, with no migration involved.

[0.1.0]: https://github.com/Ellisata/dsh-database-studio/releases/tag/v0.1.0
