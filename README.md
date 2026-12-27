# 数据库工作台（Database Studio）

[![CI](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

简体中文 | [English](README.en.md)

为 DeepSeek Harness 增加一个**时序数据库工作台**：连接 TDengine 3.x / InfluxDB 3，让 AI 使用只读 SQL 工具查数并保存报表，再通过拖拽把报表组成看板。

![数据库工作台 30 秒功能演示：看板总览、只读 SQL 查询预览、AI 推荐看板、拖拽互换卡片](docs/demo-30s.gif)

## 和 dsh-db-studio 的区别

`dsh-db-studio` 与本插件面向不同的数据库和任务，不是替代关系，也不是它的分支，可以同时安装：

| | dsh-db-studio | dsh-database-studio（本插件） |
| --- | --- | --- |
| 数据源 | SQLite / PostgreSQL / MySQL | **TDengine 3.x / InfluxDB 3（时序、物联）** |
| 操作方式 | 可写：建表、改数据 | **只读 SQL**（词法预检拦截写语句与 `SELECT INTO`） |
| AI 能力 | 查改数据的工具 | **11 个只读工具 + 2 个内置顾问技能**（报表 / 看板推荐，先进入「待确认」再保存） |
| 可视化 | 无 | **19 种手写 SVG 图表、12 列拖拽看板、驾驶舱主题** |
| 领域能力 | 通用 | **物模型 OpenAPI 同步 + 编码字典**（代码列显示中文名） |
| 适合 | 在对话里管理业务库数据 | 在对话里做时序数据分析与看板搭建 |

## 30 秒试一下

仓库自带可复现的演示数据集（固定种子、不联网，4 台智能电表 × 7 天 = 8064 行读数 + 9 条告警）：

```bash
git clone https://github.com/Ellisata/dsh-database-studio && cd dsh-database-studio
docker compose -f demo/docker-compose.yml up -d    # InfluxDB 3 Core；加 --profile tdengine 可同时起 TDengine 3.x
node demo/seed.mjs                                 # 写入数据、校验行数并打印连接参数
```

在 DSH 中打开 **数据库工作台 → 连接 → 添加连接**，照终端打印的参数填写并「测试连接」，然后在 **报表** 页点「AI 推荐报表」、在 **看板** 页点「AI 推荐看板」。完整步骤、TDengine 参数、示例提示词和物模型演示接口见 [demo/README.md](demo/README.md)。

## 功能

- **数据连接**：配置并测试 TDengine 3.x / InfluxDB 3 连接；支持复制连接（凭据在宿主端复制，不回传页面）；非本机 `http://` 地址提示明文风险。
- **AI 工具**：`db_list_connections`、`db_describe`、`db_query`（只读 SQL）、`db_list_reports`、`db_get_report`、`db_propose_report`、`db_save_report`、`db_list_dashboards`、`db_get_dashboard`、`db_propose_dashboard` 与 `db_save_dashboard`，与页面表单共用同一套宿主校验与存储。
- **报表推荐技能**：内置 `db-report-advisor` 技能（可通过 `/db-report-advisor` 显式调用），根据用户选定的连接或表先做轻量画像，再按图表选择规则给出带证据理由的报表建议，SQL 经 `db_query` 实际验证后提交到报表页的「AI 推荐（待确认）」区展示真实图表，用户确认后才保存。报表页提供「AI 推荐报表」按钮：选择目标连接并可选填补充说明后，新建一个 AI 对话（或复用工作区的空白对话）发送 `/db-report-advisor` 提示，避免污染已有对话；无法新建对话时回退到当前或最近会话，宿主未提供会话服务时提示改为手动输入。
- **看板推荐技能**：内置 `db-dashboard-advisor` 技能（可通过 `/db-dashboard-advisor` 显式调用），只编排已保存报表，按 12 列网格、图表尺寸、主题和刷新间隔规则给出看板方案，提交到看板页的「AI 推荐看板（待确认）」区展示真实预览，用户确认后才保存。看板页提供「AI 推荐看板」按钮：可多选最多 12 张报表限定范围并填写补充说明，新建 AI 对话发送 `/db-dashboard-advisor` 提示。
- **报表与图表**：写只读 SQL、运行真实查询预览并保存为报表；报表页和看板报表抽屉支持按名称/说明/SQL 关键词、连接和图表类型检索，并按最近更新或名称排序；支持 19 种图表类型，全部手写 SVG，无额外图表库。
- **拖拽看板**：12 列网格拖入、移动、交换与缩放；经典浅色、四套浅色预置、五套驾驶舱极光风格与高级自定义配色；按看板设置自动刷新间隔与时间范围（近 1 / 6 / 24 小时、近 7 / 30 天），查看时也可临时切换时间范围。
- **看板模板导出 / 导入（静态只读分享）**：把当前看板导出为脱敏的 `.dashboard-template.json`；文件只包含连接占位符、只读 SQL、组件布局和主题，不含密码、Token、连接地址、用户名或本地 id，可直接分享或提交版本库作为交付模板（如电力驾驶舱、温湿度监控）。导入时可粘贴 JSON 或选择文件，先只读预览报表 SQL 和连接占位符，再把每个占位符绑定到本机同类型已有连接；导入只新建独立报表和看板，不会创建或修改连接，也不会写入任何凭据。
- **物模型与编码字典**：配置物模型 OpenAPI 来源，通过字段映射或 JSONata 转换为固定结构，同步为按数据连接隔离的编码字典；也可手动添加/编辑模型和属性条目（同键手动优先，同步时保留）；默认把查询结果中的 `thing_model_code`、`property_code` 显示为中文名，也可按数据连接自定义要翻译的列名。
- **安全与存储**：凭据只写入 DSH 凭据库，状态保存在 `$DSH_HOME/dsh-database-studio/store.sqlite`（Node 内置 `node:sqlite`）。

## 安装

需要 DSH `0.3.x` 或 `0.4.x`（`engines.dsh` 为 `^0.3.0-rc.4 || ^0.4.0-rc.1`，见 `package.json`）与 Node.js `>=22.13`。

**方式一：通过 GitHub 地址在线安装（推荐）**

在 DSH 中打开 **Plugins > Add plugin**，输入 GitHub 仓库地址 `https://github.com/Ellisata/dsh-database-studio`（或 `Ellisata/dsh-database-studio`、`github:Ellisata/dsh-database-studio`），插件管理器会自动从 GitHub 拉取并安装。

也可以用命令行安装（`--profile` 换成你的 profile 名，如 `desktop` 或 `web`）：

```bash
dsh plugin --profile web add dsh-database-studio                     # 从 npm 安装（web profile）
dsh plugin --profile desktop add github:Ellisata/dsh-database-studio
dsh plugin --profile desktop add dsh-database-studio                 # 从 npm 安装（desktop profile）
```

**方式二：下载 Release 包（无需 Node.js，可离线安装）**

1. 从 [Releases](https://github.com/Ellisata/dsh-database-studio/releases/latest) 下载 `dsh-database-studio-<版本>.zip` 或 `dsh-database-studio-<版本>-offline.tar.gz`（两者内容相同，均已内置运行依赖，可离线安装）。
2. 解压到任意目录，得到 `dsh-database-studio-<版本>/` 文件夹。
3. 在 DSH 中打开 **Plugins > Add plugin**，选择该文件夹（或通过 `plugin_manager` 的 `install_bundle` 安装为本地插件 bundle）。插件对该 profile 下所有会话生效。

**方式三：从 npm 安装**

在 DSH 中打开 **Plugins > Add plugin**，输入 npm 包名 `dsh-database-studio`（可带版本，如 `dsh-database-studio@0.1.0`）即可在线安装；国内网络可在安装界面把 Registry 切换为 npmmirror 镜像。npm 包地址：<https://www.npmjs.com/package/dsh-database-studio>。

## 版本兼容

插件通过 `package.json` 的 `engines.dsh` 声明所支持的 DSH 版本范围：

| 插件版本 | 要求的 DSH 版本 | Node.js | 说明 |
|---|---|---|---|
| `0.1.4` | `0.3.x` / `0.4.x` | `>=22.13` | 兼容 DSH `0.4.0-rc.1`；新增看板时间范围与报表时间宏 |
| `0.1.2` | `0.3.x` | `>=22.13` | 新增演示环境、编码字典自定义列与手动条目、TDengine 库级连接 |
| `0.1.1` | `0.3.x` | `>=22.13` | 新增 AI 推荐报表 / 推荐看板技能与工具 |
| `0.1.0` | `0.3.x` | `>=22.13` | 首个公开版本 |

表中的 `0.3.x` 对应 `^0.3.0-rc.4`（等价于 `>=0.3.0-rc.4 <0.4.0`），`0.4.x` 对应 `^0.4.0-rc.1`（等价于 `>=0.4.0-rc.1 <0.5.0`，含 `0.4.0-rc.1` 预发布版）。自 `0.1.4` 起 `engines.dsh` 为 `^0.3.0-rc.4 || ^0.4.0-rc.1`：同时支持 DSH `0.3.x`（`0.3.0` 正式版及后续 `0.3.x` 版本、`0.3.0-rc.x` 预发布版）与 `0.4.x`（`0.4.0-rc.1` 及后续 `0.4.x` 版本）。

## 使用流程

安装并启用本插件后，在左侧导航点击 **数据库工作台**。页面有四个页签：

1. **连接**：配置和测试 TDengine 3.x / InfluxDB 3 连接。
2. **报表**：写只读 SQL、选择图表类型、运行真实查询预览，并保存为报表。
3. **看板**：新建看板并进入编辑模式，把报表从左侧抽屉拖到画布网格；可拖拽移动、交换位置、调整大小，并选择风格、自动刷新间隔与时间范围，点「完成并保存」。时间范围（默认近 24 小时）会对 SQL 中使用 `{{range}}` / `{{bucket}}` 宏的报表生效；查看状态下也可在工具栏临时切换时间范围。
4. **物模型**：配置物模型 OpenAPI 来源，测试并同步到某个数据连接的编码字典。
5. 直接和 AI 智能体对话，例如：「用数据库工作台看一下配置好的电表数据，按小时统计昨天的平均电压并给我趋势」。AI 会自动调用 `db_list_connections` → `db_describe` → `db_query`；需要保存为可拖拽的图表时，可以调用 `db_save_report`。
6. 让 AI 推荐报表：在 **报表** 页点击「AI 推荐报表」，选择目标数据连接（TDengine 与 InfluxDB 3 连接都会按需多选库中的表来限定范围，最多 8 张；不选则由 AI 自行挑选；TDengine 配置了默认超级表时会默认勾选它），可选填补充说明，点「发送到 AI 对话」；插件会新建一个 AI 对话并发送带 `/db-report-advisor` 的提示，AI 会查看表结构与数据分布，给出图表类型、SQL 和「为什么适合」的理由，并把候选提交到报表页的「AI 推荐（待确认）」区域——在那里能看到每条推荐的真实图表预览，点「保存为报表」后才写入正式报表。也可以直接在对话中输入 `/db-report-advisor` 并说明要看的连接或表。
7. 让 AI 推荐看板：在 **看板** 页点击「AI 推荐看板」，可按需多选最多 12 张已保存报表（不选则由 AI 自行挑选）并填写补充说明，点「发送到 AI 对话」；插件会新建 AI 对话并发送带 `/db-dashboard-advisor` 的提示，AI 会给出看板名称、主题、刷新间隔、组件清单与布局理由，并把候选提交到看板页的「AI 推荐看板（待确认）」区域——在那里能看到每个组件的真实预览，点「保存为看板」后才写入正式看板。也可以直接在对话中输入 `/db-dashboard-advisor`。
8. 导出 / 导入看板模板（静态只读分享）：在 **看板** 页顶部点击「导出模板」下载当前看板的 `.dashboard-template.json`（脱敏，只含连接占位符、只读 SQL、布局和主题，不含凭据与连接地址）；点击「导入模板」粘贴 JSON 或选择文件，先只读预览，再为每个连接占位符选择本机同类型连接后「导入为看板」。导入会新建独立报表和看板，不会创建或修改连接，适合交付「电力驾驶舱」「温湿度监控」等可复用模板。

各图表配置项、物模型分页参数与示例、看板布局/配色/自动刷新规则见 [docs/guide.md](docs/guide.md)。

## 支持的数据源

| 类型 | 必填配置 | 鉴权 | 使用的 HTTP 接口 |
| --- | --- | --- | --- |
| TDengine 3.x | 连接地址、数据库名称、用户名；默认超级表为可选 | 用户名 + 密码（Basic） | `POST <地址>/rest/sql/<数据库>`（taosAdapter，默认端口 6041） |
| InfluxDB 3 | 连接地址、数据库名称 | 可选 Bearer Token | `POST <地址>/api/v3/query_sql`（默认端口 8181） |

TDengine 连接按数据库建立，可查询库中任意超级表或子表；「默认超级表」只是描述表结构和 AI 推荐报表时的首选表。

连接地址填写 HTTP(S) 基础地址即可，误填的接口后缀会在保存前自动去掉；仅支持 `http://` / `https://`，不支持 WebSocket、原生连接器或 Flight/gRPC。对非本机地址使用 `http://` 时，表单会显示明文传输警告并在保存前再次确认。

## 给 AI 的工具

- `db_list_connections`：列出连接 id、名称、类型、数据库和 TDengine 可选的默认超级表；不返回密码或 Token。
- `db_describe`：不传 `table` 时查看 TDengine 默认超级表的字段（未配置默认超级表则列出库中超级表），或列出 InfluxDB 3 的用户表；传 `table` 时返回该表字段。
- `db_query`：执行单条只读 SQL，返回 `columns`、`rows`、`rowCount`、`truncated`、`elapsedMs` 和可选的 `warnings` 提示；最多返回 200 行（可传 `maxRows` 1–200），单次查询 20 秒超时。扫描时序表时必须用 `WHERE` 限定时间范围（TDengine 如 `ts >= NOW() - 24h`，InfluxDB 3 如 `time >= now() - INTERVAL '24 hours'`）；既没有时间条件也没有顶层 `LIMIT` 的查询会被拒绝（`sql-time-range`），只有 `LIMIT` 时会返回 `time-range-missing` 提示，固定日期范围会返回 `time-range-absolute` 提示；`{{start}}`、`:start` 等模板占位符会被 `sql-placeholder` 拒绝（`{{range}}` / `{{bucket}}` 时间宏只用于已保存的报表，`db_query` 也不展开）。
- `db_list_reports`：按关键词（名称、说明、SQL、图表类型、连接名/库名）、连接和图表类型检索已保存的报表，返回元数据与最近更新时间，不返回 SQL 正文。
- `db_get_report`：按报表 id 读取完整配置与只读 SQL，便于复用或修改已有报表。
- `db_save_report`：把已确认的查询保存为报表，供用户随后拖进看板；支持全部 19 种图表类型。保存的 SQL 必须带时间范围（推荐 `ts >= NOW() - 24h` / `time >= now() - INTERVAL '24 hours'` 这类相对时间，报表才能持续刷新），也可在报表 SQL 中使用受控时间宏 `{{range}}`（时间范围起点，如 `WHERE ts >= {{range}}`）和 `{{bucket}}`（聚合桶宽，如 `INTERVAL({{bucket}})` / `date_bin({{bucket}}, time)`），由看板配置的时间范围展开；无时间条件且无 `LIMIT`，或含其他模板占位符的 SQL 会被拒绝。
- `db_propose_report`：把已验证的推荐报表提交到「报表」页的「AI 推荐（待确认）」区域（参数与 `db_save_report` 的图表配置一致，`description` 写推荐原因），用户在报表页直接看到真实图表预览并确认保存；只写入待确认推荐，不保存正式报表。
- `db_list_dashboards`：列出已保存看板的 id、名称、说明、主题、刷新间隔、时间范围、组件数量、引用的报表 id / 名称和涉及连接。
- `db_get_dashboard`：按看板 id 读取完整布局（组件坐标与尺寸）、时间范围和报表名称映射。
- `db_propose_dashboard`：把看板方案（名称、主题、刷新间隔、时间范围 `timeRange`（`1h` / `6h` / `24h` / `7d` / `30d`）、`widgets` 引用已保存报表 id）提交到「看板」页的「AI 推荐看板（待确认）」区域，页面直接显示真实预览；只写入待确认推荐，不保存正式看板。
- `db_save_dashboard`：仅在用户明确确认后把看板方案保存为正式看板。

AI 工具和页面表单调用同一套宿主校验与存储逻辑。工具结果不包含凭据明文；只有宿主服务内部使用凭据访问已配置的数据源。

## 给 AI 的技能

- `db-report-advisor`：根据用户选定的数据连接或表推荐报表。技能内容随插件内置注册到宿主 skills 服务（不进入 `inject`，宿主缺少 skills 服务时插件仍可正常启用），模型可自动加载，用户也可用 `/db-report-advisor` 显式调用。它编排上面的工具：先用 `db_describe` 看字段、用少量聚合查询做画像、用 `db_list_reports` 排除已有报表，再按内置的图表选择规则给出候选，每条 SQL 必须经 `db_query` 实际验证后才推荐，并用 `db_propose_report` 提交到「报表」页的「AI 推荐（待确认）」区（最多 8 条），用户在页面里看到真实图表预览后确认保存，再引用字段类型、维度基数、时间跨度或物模型中文名说明「为什么适合」。技能明确要求每条 SQL 带相对时间条件（TDengine `WHERE ts >= NOW() - 24h`、InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`），不使用固定日期或 `{{start}}` 等模板占位符，超时后先缩小范围再重试。未经用户明确确认不会调用 `db_save_report`。
- `db-dashboard-advisor`：根据已保存报表推荐看板方案。只编排已保存报表（不生成 SQL、不编造 `reportId`），先用 `db_list_reports` / `db_get_report` 盘点报表，用 `db_list_dashboards` / `db_get_dashboard` 避免与现有看板重复；再按 12 列网格与图表类型尺寸表、主题和刷新间隔规则编排组件，每条候选调用 `db_propose_dashboard` 提交到「看板」页的「AI 推荐看板（待确认）」区（一次最多 3 个候选、每个最多 12 个组件），并用报表名称、图表类型、连接和布局取舍说明理由。未经用户明确确认不会调用 `db_save_dashboard`。

## 数据目录配置

默认数据目录为 `$DSH_HOME/dsh-database-studio`，数据库文件是该目录下的 `store.sqlite`。可在插件配置中设置 `dataDir` 改变默认位置，例如：

```yaml
- id: dsh-database-studio
  name: "dsh-database-studio"
  config:
    dataDir: D:\database-studio-data
```

- `dataDir` 必须是绝对路径或 `~`/`~/...` 开头的目录，相对路径会被拒绝；省略或留空时继续使用 `$DSH_HOME/dsh-database-studio`。首次修改后需要重新加载插件。
- 目标目录已有 `store.sqlite` 时直接使用，不会覆盖或合并；目录为空且首次配置时会自动迁入默认位置的数据。迁移与回滚细节见 [docs/guide.md](docs/guide.md#数据目录配置)。

## 安全说明

- 凭据只写入 DSH 凭据库，插件 SQLite 状态库与浏览器回传只保存 `hasSecret` / `hasApiKey` 标志，不保存密码、Token 或 OpenAPI 密钥。导出的看板模板同样只包含连接占位符（名称、类型、数据库、默认超级表）与只读 SQL、布局、主题；导入时忽略模板中的任何额外字段，SQL 仍按绑定连接做只读校验，且不会创建或修改连接。
- 只读 SQL 预检使用词法分析确认单条只读语句，阻止 `SELECT INTO` 和 `WITH` 中的写语句；TDengine 连接按数据库访问，可查询库中任意超级表或子表，读取范围最终由数据库账号权限约束。
- 时序查询护栏：单次查询 20 秒超时、测试连接 10 秒超时；扫描普通时序表但既没有时间条件也没有顶层 `LIMIT` 的查询会被拦截（`sql-time-range`），只有 `LIMIT` 时会提示 `time-range-missing`，固定日期范围会提示 `time-range-absolute`；SQL 不支持 `{{start}}` 等模板占位符（`sql-placeholder`），报表 SQL 仅允许受控时间宏 `{{range}}` / `{{bucket}}`（按看板时间范围与连接引擎展开，其余占位符仍拒绝），或直接使用相对时间表达式（TDengine `WHERE ts >= NOW() - 24h`，InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`）。详见 [docs/guide.md](docs/guide.md#时序查询护栏)。页面预览、看板组件和 AI 工具共用查询协调器（合并相同请求、最多 4 个并发、可取消）。
- 这些是应用层防护，不是数据库权限边界；真实部署应为插件使用的数据库账号授予最小只读权限。路由依赖 DSH 凭据与鉴权，不实现独立鉴权层。

更多安全与存储细节见 [docs/guide.md](docs/guide.md#安全与边界)。

## 排查问题

设置环境变量 `DSH_DATABASE_STUDIO_DEBUG=1` 后，插件会把降级吞掉的错误以 `[dsh-database-studio]` 前缀输出到 stderr，并在 Connection RPC 返回信封中附带 `diagnostics` 字段（各阶段最近错误与计数，见 `diagnostics.js`）。默认关闭，不影响正常运行。

## 开发与贡献

需要 Node.js `>=22.13`。欢迎提交 issue 和 pull request，提交前请运行：

```bash
git clone https://github.com/Ellisata/dsh-database-studio.git
cd dsh-database-studio
npm install
npm test
```

`client.js` 由 `src/client/` 经 esbuild 构建（`npm run build`，`npm test` 也会先构建），不要直接手改生成文件。`shared/` 存放宿主端与浏览器端共同导入的纯规则（图表定义、看板网格、主题/刷新策略、引擎能力与 RPC 线协议）。更多宿主/客户端结构与扩展位置见 [docs/guide.md](docs/guide.md#开发与验证)。发现安全漏洞请通过 [SECURITY.md](SECURITY.md) 说明的方式私密报告，历史变更见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE) © Ellisata
