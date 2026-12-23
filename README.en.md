# Database Studio

[![CI](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

English | [简体中文](README.md)

Adds a database workspace to DeepSeek Harness: connect TDengine 3.x / InfluxDB 3, let the AI query data with read-only SQL tools and save reports, then compose reports into dashboards by dragging.

![Midnight aurora cockpit style preview](docs/cockpit-preview.webp)

## Features

- **Connections**: configure and test TDengine 3.x / InfluxDB 3 connections; duplicate connections with credentials copied host-side and never returned to the page; warn about plain `http://` links to non-local hosts.
- **AI tools**: `db_list_connections`, `db_describe`, `db_query` (read-only SQL), `db_list_reports`, `db_get_report` and `db_save_report`, sharing the host validation and storage logic with the page forms.
- **Reports and charts**: write read-only SQL, run a live query preview and save reports; the reports page and dashboard report drawer support keyword search over name/description/SQL plus connection and chart-type filters, sorted by last update or name; 19 chart types, all rendered with hand-written SVG and no charting library dependency.
- **Drag-and-drop dashboards**: 12-column grid for dragging, moving, swapping and resizing widgets; classic light, four light presets, five cockpit aurora styles and advanced custom colors; optional per-dashboard auto-refresh interval.
- **Thing models and code dictionaries**: configure thing-model OpenAPI sources, transform responses with field mapping or JSONata into a fixed shape, and sync them into a per-connection code dictionary; `thing_model_code` and `property_code` result columns display Chinese names.
- **Security and storage**: credentials live only in the DSH credential store; state lives in `$DSH_HOME/dsh-database-studio/store.sqlite` (Node's built-in `node:sqlite`).

## Install

Requires DSH `^0.3.0-rc.4` and Node.js `>=22.13` (see `engines` in `package.json`).

**Option 1: Install online from the GitHub address (recommended)**

In DSH open **Plugins > Add plugin** and enter the GitHub repository address `https://github.com/Ellisata/dsh-database-studio` (or `Ellisata/dsh-database-studio`, `github:Ellisata/dsh-database-studio`); the plugin manager pulls and installs it from GitHub automatically.

**Option 2: Download the release zip (no Node.js needed, installs offline)**

1. Download `dsh-database-studio-<version>.zip` from [Releases](https://github.com/Ellisata/dsh-database-studio/releases/latest) (runtime dependencies are bundled, so it installs offline).
2. Unzip it anywhere; you get a `dsh-database-studio-<version>/` folder.
3. In DSH open **Plugins > Add plugin** and select that folder (or use `plugin_manager` `install_bundle` to install it as a local plugin bundle). It affects every session in the profile.

**Option 3: Install from npm**

In DSH open **Plugins > Add plugin** and enter the npm package name `dsh-database-studio` (optionally with a version, e.g. `dsh-database-studio@0.1.0`) to install it online; for networks in mainland China you can switch the Registry to the npmmirror mirror in the install dialog. npm package: <https://www.npmjs.com/package/dsh-database-studio>.

## Version compatibility

The plugin declares its supported DSH version range via `engines.dsh` in `package.json`:

| Plugin version | Required DSH version | Node.js | Notes |
|---|---|---|---|
| `0.1.0` | `^0.3.0-rc.4` | `>=22.13` | First public release |

`^0.3.0-rc.4` means DSH `0.3.0-rc.4` or newer and below `0.4.0` (including `0.3.x`).

## Workflow

After installing and enabling the plugin, click **Database Studio** in the left navigation. The page has four tabs:

1. **Connections**: configure and test TDengine 3.x / InfluxDB 3 connections.
2. **Reports**: write read-only SQL, pick a chart type, run a live query preview, and save it as a report.
3. **Dashboards**: create a dashboard, enter edit mode and drag reports from the left drawer onto grid cells; drag to move, swap positions and resize, choose a style and auto-refresh interval, then click **Finish and save**.
4. **Thing models**: configure thing-model OpenAPI sources, test them, and sync them into a data connection's code dictionary.
5. Talk to the AI agent directly, for example: "Use Database Studio to look at the configured meter data, compute yesterday's hourly average voltage and show me the trend". The AI calls `db_list_connections` → `db_describe` → `db_query`; it can call `db_save_report` when you want a draggable chart saved.

See [docs/guide.en.md](docs/guide.en.md) for per-chart options, thing-model pagination details and examples, and dashboard layout/colors/auto-refresh rules.

## Supported data sources

| Type | Required settings | Authentication | HTTP endpoint used |
| --- | --- | --- | --- |
| TDengine 3.x | Base address, database name, super table name, username | Username + password (Basic) | `POST <address>/rest/sql/<database>` (taosAdapter, default port 6041) |
| InfluxDB 3 | Base address, database name | Optional Bearer token | `POST <address>/api/v3/query_sql` (default port 8181) |

Enter the HTTP(S) base address; endpoint suffixes added by mistake are stripped before saving. Only `http://` and `https://` are supported — WebSocket, native connectors, and Flight/gRPC are not. When a non-local address uses `http://`, the form shows a plaintext warning and asks for confirmation before saving.

## Tools for the AI

- `db_list_connections`: lists connection id, name, kind, database and TDengine super table; never returns passwords or tokens.
- `db_describe`: shows the columns of the configured TDengine super table, or InfluxDB 3 user tables and columns.
- `db_query`: runs one read-only SQL statement and returns `columns`, `rows`, `rowCount`, `truncated`, `elapsedMs`; at most 200 rows (pass `maxRows` 1–200).
- `db_list_reports`: searches saved reports by keyword (name, description, SQL, chart type, connection name/database), connection and chart type; returns metadata and last-updated time without SQL bodies.
- `db_get_report`: reads one report's full configuration and read-only SQL by id, so existing reports can be reused or edited.
- `db_save_report`: saves a confirmed query as a report for the user to drag into a dashboard; supports all 19 chart types.

AI tools and page forms share the same host validation and storage logic. Tool results never contain plaintext credentials; only the host service uses credentials internally to reach configured data sources.

## Data directory configuration

The default data directory is `$DSH_HOME/dsh-database-studio`, with the database file `store.sqlite` inside it. Set `dataDir` in the plugin config to change it, for example:

```yaml
- id: dsh-database-studio
  name: "dsh-database-studio"
  config:
    dataDir: D:\database-studio-data
```

- `dataDir` must be an absolute path or start with `~`/`~/...`; relative paths are rejected. When omitted or empty, `$DSH_HOME/dsh-database-studio` is used. Reload the plugin after changing it.
- An existing `store.sqlite` in the target directory is used as-is and never overwritten or merged; an empty directory configured for the first time automatically receives the default location's data. See [docs/guide.en.md](docs/guide.en.md#data-directory-configuration) for migration and rollback details.

## Security notes

- Credentials live only in the DSH credential store; the plugin's SQLite state database and browser responses keep only `hasSecret` / `hasApiKey` flags — never passwords, tokens or OpenAPI keys.
- Read-only SQL pre-checks use lexical analysis to confirm a single read-only statement and block `SELECT INTO` and write statements inside `WITH`; TDengine queries must reference the connection's configured super table.
- Queries time out after 20 seconds and connection tests after 10 seconds, and returned rows are capped; page previews, dashboard widgets and AI tools share the query coordinator (identical requests coalesce, at most 4 run concurrently, and cancellation works).
- These are application-layer defenses, not a database permission boundary; grant the plugin's database account least-privilege read-only access. The RPC channel relies on DSH credentials and authentication and implements no independent auth layer.

See [docs/guide.en.md](docs/guide.en.md#security-and-boundaries) for more security and storage details.

## Troubleshooting

Set the environment variable `DSH_DATABASE_STUDIO_DEBUG=1` and the plugin logs errors it intentionally swallows to stderr with a `[dsh-database-studio]` prefix, and attaches a `diagnostics` field (latest error and count per stage, see `diagnostics.js`) to Connection RPC response envelopes. Off by default; it does not affect normal operation.

## Development and contributing

Requires Node.js `>=22.13`. Issues and pull requests are welcome; run this before submitting:

```bash
git clone https://github.com/Ellisata/dsh-database-studio.git
cd dsh-database-studio
npm install
npm test
```

`client.js` is bundled from `src/client/` by esbuild (`npm run build`; `npm test` also builds first) — never edit the generated file by hand. `shared/` holds pure rules imported by both host and browser (chart definitions, dashboard grid, theme/refresh policy, engine capabilities and RPC wire names). See [docs/guide.en.md](docs/guide.en.md#development-and-verification) for host/client structure and extension points. Please report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md); see [CHANGELOG.md](CHANGELOG.md) for history.

## License

[MIT](LICENSE) © Ellisata
