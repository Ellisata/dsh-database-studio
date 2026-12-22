# 更新日志

本文件记录 dsh-database-studio 的重要变更，遵循[语义化版本](https://semver.org/)。每个版本先列中文条目，再列英文条目。

All notable changes to dsh-database-studio are documented here, following
[Semantic Versioning](https://semver.org/). Chinese entries come first under
each release, followed by English entries.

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
