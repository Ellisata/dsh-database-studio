# 数据库工作台（Database Studio）

[![CI](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

简体中文 | [English](README.en.md)

为 DeepSeek Harness 增加一个数据库工作区：连接 TDengine 3.x / InfluxDB 3，让 AI 使用只读 SQL 工具查数并保存报表，再通过拖拽把报表组成看板。

![深蓝物联驾驶舱的星云极光风格预览](docs/cockpit-preview.webp)

## 功能

- **数据连接**：配置并测试 TDengine 3.x / InfluxDB 3 连接；支持复制连接（凭据在宿主端复制，不回传页面）；非本机 `http://` 地址提示明文风险。
- **AI 工具**：`db_list_connections`、`db_describe`、`db_query`（只读 SQL）、`db_list_reports`、`db_get_report` 与 `db_save_report`，与页面表单共用同一套宿主校验与存储。
- **报表与图表**：写只读 SQL、运行真实查询预览并保存为报表；报表页和看板报表抽屉支持按名称/说明/SQL 关键词、连接和图表类型检索，并按最近更新或名称排序；支持 19 种图表类型，全部手写 SVG，无额外图表库。
- **拖拽看板**：12 列网格拖入、移动、交换与缩放；经典浅色、四套浅色预置、五套驾驶舱极光风格与高级自定义配色；按看板设置自动刷新间隔。
- **物模型与编码字典**：配置物模型 OpenAPI 来源，通过字段映射或 JSONata 转换为固定结构，同步为按数据连接隔离的编码字典；查询结果中的 `thing_model_code`、`property_code` 显示为中文名。
- **安全与存储**：凭据只写入 DSH 凭据库，状态保存在 `$DSH_HOME/dsh-database-studio/store.sqlite`（Node 内置 `node:sqlite`）。

## 安装

需要 DSH `^0.3.0-rc.4` 与 Node.js `>=22.13`（见 `package.json` 的 `engines`）。

**方式一：通过 GitHub 地址在线安装（推荐）**

在 DSH 中打开 **Plugins > Add plugin**，输入 GitHub 仓库地址 `https://github.com/Ellisata/dsh-database-studio`（或 `Ellisata/dsh-database-studio`、`github:Ellisata/dsh-database-studio`），插件管理器会自动从 GitHub 拉取并安装。

**方式二：下载 Release 包（无需 Node.js，可离线安装）**

1. 从 [Releases](https://github.com/Ellisata/dsh-database-studio/releases/latest) 下载 `dsh-database-studio-<版本>.zip`（已内置运行依赖，可离线安装）。
2. 解压到任意目录，得到 `dsh-database-studio-<版本>/` 文件夹。
3. 在 DSH 中打开 **Plugins > Add plugin**，选择该文件夹（或通过 `plugin_manager` 的 `install_bundle` 安装为本地插件 bundle）。插件对该 profile 下所有会话生效。

**方式三：从 npm 安装**

在 DSH 中打开 **Plugins > Add plugin**，输入 npm 包名 `dsh-database-studio`（可带版本，如 `dsh-database-studio@0.1.0`）即可在线安装；国内网络可在安装界面把 Registry 切换为 npmmirror 镜像。npm 包地址：<https://www.npmjs.com/package/dsh-database-studio>。

## 版本兼容

插件通过 `package.json` 的 `engines.dsh` 声明所支持的 DSH 版本范围：

| 插件版本 | 要求的 DSH 版本 | Node.js | 说明 |
|---|---|---|---|
| `0.1.0` | `^0.3.0-rc.4` | `>=22.13` | 首个公开版本 |

`^0.3.0-rc.4` 表示支持 DSH `0.3.0-rc.4` 及以上、低于 `0.4.0` 的版本（含 `0.3.x`）。

## 使用流程

安装并启用本插件后，在左侧导航点击 **数据库工作台**。页面有四个页签：

1. **连接**：配置和测试 TDengine 3.x / InfluxDB 3 连接。
2. **报表**：写只读 SQL、选择图表类型、运行真实查询预览，并保存为报表。
3. **看板**：新建看板并进入编辑模式，把报表从左侧抽屉拖到画布网格；可拖拽移动、交换位置、调整大小，并选择风格与自动刷新间隔，点「完成并保存」。
4. **物模型**：配置物模型 OpenAPI 来源，测试并同步到某个数据连接的编码字典。
5. 直接和 AI 智能体对话，例如：「用数据库工作台看一下配置好的电表数据，按小时统计昨天的平均电压并给我趋势」。AI 会自动调用 `db_list_connections` → `db_describe` → `db_query`；需要保存为可拖拽的图表时，可以调用 `db_save_report`。

各图表配置项、物模型分页参数与示例、看板布局/配色/自动刷新规则见 [docs/guide.md](docs/guide.md)。

## 支持的数据源

| 类型 | 必填配置 | 鉴权 | 使用的 HTTP 接口 |
| --- | --- | --- | --- |
| TDengine 3.x | 连接地址、数据库名称、超级表名称、用户名 | 用户名 + 密码（Basic） | `POST <地址>/rest/sql/<数据库>`（taosAdapter，默认端口 6041） |
| InfluxDB 3 | 连接地址、数据库名称 | 可选 Bearer Token | `POST <地址>/api/v3/query_sql`（默认端口 8181） |

连接地址填写 HTTP(S) 基础地址即可，误填的接口后缀会在保存前自动去掉；仅支持 `http://` / `https://`，不支持 WebSocket、原生连接器或 Flight/gRPC。对非本机地址使用 `http://` 时，表单会显示明文传输警告并在保存前再次确认。

## 给 AI 的工具

- `db_list_connections`：列出连接 id、名称、类型、数据库和 TDengine 超级表；不返回密码或 Token。
- `db_describe`：查看 TDengine 配置超级表的字段，或 InfluxDB 3 的用户表与字段。
- `db_query`：执行单条只读 SQL，返回 `columns`、`rows`、`rowCount`、`truncated`、`elapsedMs`；最多返回 200 行（可传 `maxRows` 1–200）。
- `db_list_reports`：按关键词（名称、说明、SQL、图表类型、连接名/库名）、连接和图表类型检索已保存的报表，返回元数据与最近更新时间，不返回 SQL 正文。
- `db_get_report`：按报表 id 读取完整配置与只读 SQL，便于复用或修改已有报表。
- `db_save_report`：把已确认的查询保存为报表，供用户随后拖进看板；支持全部 19 种图表类型。

AI 工具和页面表单调用同一套宿主校验与存储逻辑。工具结果不包含凭据明文；只有宿主服务内部使用凭据访问已配置的数据源。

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

- 凭据只写入 DSH 凭据库，插件 SQLite 状态库与浏览器回传只保存 `hasSecret` / `hasApiKey` 标志，不保存密码、Token 或 OpenAPI 密钥。
- 只读 SQL 预检使用词法分析确认单条只读语句，阻止 `SELECT INTO` 和 `WITH` 中的写语句；TDengine 查询须引用该连接配置的超级表。
- 单次查询 20 秒超时、测试连接 10 秒超时，页面与工具返回行数有上限；页面预览、看板组件和 AI 工具共用查询协调器（合并相同请求、最多 4 个并发、可取消）。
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
