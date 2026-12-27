# Database Studio

[![CI](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Ellisata/dsh-database-studio/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-database-studio.svg)](https://www.npmjs.com/package/dsh-database-studio)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

English | [简体中文](README.md)

Adds a **time-series database workspace** to DeepSeek Harness: connect TDengine 3.x / InfluxDB 3, let the AI query data with read-only SQL tools and save reports, then compose reports into dashboards by dragging.

![Database Studio 30-second feature demo: dashboard overview, read-only SQL preview, AI dashboard suggestions, and drag-to-swap cards](docs/demo-30s.gif)

_30-second GIF (~9.5 MB): dashboard overview → read-only SQL preview → AI dashboard suggestions → drag-to-swap cards. (UI in Chinese.)_

## How it differs from dsh-db-studio

`dsh-db-studio` and this plugin target different databases and tasks; this plugin is neither a replacement nor a fork, and both can be installed side by side:

| | dsh-db-studio | dsh-database-studio (this plugin) |
| --- | --- | --- |
| Data sources | SQLite / PostgreSQL / MySQL | **TDengine 3.x / InfluxDB 3 (time series, IoT)** |
| Operations | Writable: create tables, edit data | **Read-only SQL** (lexical guard blocks writes and `SELECT INTO`) |
| AI capabilities | Query/edit tools | **11 read-only tools + 2 built-in advisor skills** (report / dashboard suggestions, saved only after confirmation) |
| Visualization | None | **19 hand-written SVG chart types, 12-column drag-and-drop dashboards, cockpit themes** |
| Domain features | General purpose | **Thing-model OpenAPI sync + code dictionaries** (code columns render as Chinese names) |
| Best for | Managing business data in conversation | Time-series analysis and dashboard building in conversation |

## Try it in 30 seconds

The repo ships a reproducible demo dataset (fixed seed, no network: 4 smart meters × 7 days = 8064 readings + 9 alarms):

```bash
git clone https://github.com/Ellisata/dsh-database-studio && cd dsh-database-studio
docker compose -f demo/docker-compose.yml up -d    # InfluxDB 3 Core; add --profile tdengine to also start TDengine 3.x
node demo/seed.mjs                                 # writes data, verifies row counts and prints connection values
```

In DSH open **Database Studio → Connections → Add connection**, paste the printed values and click **Test connection**, then use **AI report suggestions** on the Reports page and **AI dashboard suggestions** on the Dashboards page. Full steps, TDengine values, sample prompts and the thing-model demo endpoint are in [demo/README.en.md](demo/README.en.md).

![Midnight aurora cockpit style preview](docs/cockpit-preview.png)

## Features

- **Connections**: configure and test TDengine 3.x / InfluxDB 3 connections; duplicate connections with credentials copied host-side and never returned to the page; warn about plain `http://` links to non-local hosts.
- **AI tools**: `db_list_connections`, `db_describe`, `db_query` (read-only SQL), `db_list_reports`, `db_get_report`, `db_propose_report`, `db_save_report`, `db_list_dashboards`, `db_get_dashboard`, `db_propose_dashboard` and `db_save_dashboard`, sharing the host validation and storage logic with the page forms.
- **Report advisor skill**: ships a `db-report-advisor` skill (invoke explicitly with `/db-report-advisor`). It profiles the chosen connection or table, applies built-in chart-selection rules to propose reports with evidence-backed reasons, verifies every SQL statement through `db_query`, and submits candidates to the Reports page's "AI suggestions (pending)" area where real chart previews are rendered; reports are saved only after the user confirms. The Reports page also has an **AI report suggestions** button: pick a target connection, optionally add extra instructions, and send the `/db-report-advisor` prompt in a new AI conversation (or the workspace's blank conversation), keeping existing conversations clean; when a new conversation cannot be created it falls back to the current or most recent session, and on hosts without the conversation services the UI tells the user to type the prompt manually.
- **Dashboard advisor skill**: ships a `db-dashboard-advisor` skill (invoke explicitly with `/db-dashboard-advisor`) that only composes saved reports, proposes dashboard plans under the 12-column grid, chart-size, theme and refresh-interval rules, and submits them to the Dashboards page's "AI dashboard suggestions (pending)" area where real previews are rendered; dashboards are saved only after the user confirms. The Dashboards page also has an **AI dashboard suggestions** button that lets the user scope up to 12 saved reports plus extra instructions and sends the `/db-dashboard-advisor` prompt in a new AI conversation.
- **Reports and charts**: write read-only SQL, run a live query preview and save reports; the reports page and dashboard report drawer support keyword search over name/description/SQL plus connection and chart-type filters, sorted by last update or name; 19 chart types, all rendered with hand-written SVG and no charting library dependency.
- **Drag-and-drop dashboards**: 12-column grid for dragging, moving, swapping and resizing widgets; classic light, four light presets, five cockpit aurora styles and advanced custom colors; per-dashboard auto-refresh interval and time range (last 1 / 6 / 24 hours, last 7 / 30 days), with a temporary view-time range switch.
- **Dashboard template export / import (static read-only sharing)**: export the current dashboard as a sanitized `.dashboard-template.json` containing only connection placeholders, read-only SQL, widget layout and theme — no password, token, connection address, username or local id — ready to share or commit as a delivery template (for example an electric-power cockpit or a temperature/humidity monitor). Import pastes JSON or picks a file, shows a read-only preview of report SQL and placeholders, then binds each placeholder to an existing same-kind local connection; importing creates independent reports and a dashboard only and never creates or modifies connections or writes credentials.
- **Thing models and code dictionaries**: configure thing-model OpenAPI sources, transform responses with field mapping or JSONata into a fixed shape, and sync them into a per-connection code dictionary; models and properties can also be added or edited manually (manual entries win on the same key and survive sync); `thing_model_code` and `property_code` result columns display Chinese names by default, and each connection can customize which column names to translate.
- **Security and storage**: credentials live only in the DSH credential store; state lives in `$DSH_HOME/dsh-database-studio/store.sqlite` (Node's built-in `node:sqlite`). Exported dashboard templates likewise carry only connection placeholders (name, kind, database, default super table), read-only SQL, layout and theme; import ignores any extra fields, re-validates SQL as read-only against the bound connection, and never creates or modifies connections or writes credentials.

## Install

Requires DSH `0.3.x` or `0.4.x` (`engines.dsh` is `^0.3.0-rc.4 || ^0.4.0-rc.1`, see `package.json`) and Node.js `>=22.13`.

**Option 1: Install online from the GitHub address (recommended)**

In DSH open **Plugins > Add plugin** and enter the GitHub repository address `https://github.com/Ellisata/dsh-database-studio` (or `Ellisata/dsh-database-studio`, `github:Ellisata/dsh-database-studio`); the plugin manager pulls and installs it from GitHub automatically.

You can also install from the command line (replace `--profile` with your profile name, e.g. `desktop` or `web`):

```bash
dsh plugin --profile web add dsh-database-studio                     # from npm (web profile)
dsh plugin --profile desktop add github:Ellisata/dsh-database-studio
dsh plugin --profile desktop add dsh-database-studio                 # from npm (desktop profile)
```

**Option 2: Download the release zip (no Node.js needed, installs offline)**

1. Download `dsh-database-studio-<version>.zip` or `dsh-database-studio-<version>-offline.tar.gz` from [Releases](https://github.com/Ellisata/dsh-database-studio/releases/latest) (same contents; runtime dependencies are bundled, so both install offline).
2. Unzip/untar it anywhere; you get a `dsh-database-studio-<version>/` folder.
3. In DSH open **Plugins > Add plugin** and select that folder (or use `plugin_manager` `install_bundle` to install it as a local plugin bundle). It affects every session in the profile.

**Option 3: Install from npm**

In DSH open **Plugins > Add plugin** and enter the npm package name `dsh-database-studio` (optionally with a version, e.g. `dsh-database-studio@0.1.0`) to install it online; for networks in mainland China you can switch the Registry to the npmmirror mirror in the install dialog. npm package: <https://www.npmjs.com/package/dsh-database-studio>.

## Version compatibility

The plugin declares its supported DSH version range via `engines.dsh` in `package.json`:

| Plugin version | Required DSH version | Node.js | Notes |
|---|---|---|---|
| Unreleased | `0.3.x` / `0.4.x` | `>=22.13` | Compatible with DSH `0.4.0-rc.1`; adds dashboard time ranges and report time macros |
| `0.1.2` | `0.3.x` | `>=22.13` | Adds the demo environment, custom dictionary columns and manual entries, and database-level TDengine connections |
| `0.1.1` | `0.3.x` | `>=22.13` | Adds the AI report / dashboard advisor skills and tools |
| `0.1.0` | `0.3.x` | `>=22.13` | First public release |

`0.3.x` in the table corresponds to `^0.3.0-rc.4` (which means `>=0.3.0-rc.4 <0.4.0`) and `0.4.x` to `^0.4.0-rc.1` (`>=0.4.0-rc.1 <0.5.0`, including the `0.4.0-rc.1` prerelease). From the unreleased version on, `engines.dsh` is `^0.3.0-rc.4 || ^0.4.0-rc.1`: it supports the DSH `0.3.x` line (`0.3.0` stable and later `0.3.x` releases, `0.3.0-rc.x` prereleases) and `0.4.x` (`0.4.0-rc.1` and later `0.4.x` releases).

## Workflow

After installing and enabling the plugin, click **Database Studio** in the left navigation. The page has four tabs:

1. **Connections**: configure and test TDengine 3.x / InfluxDB 3 connections.
2. **Reports**: write read-only SQL, pick a chart type, run a live query preview, and save it as a report.
3. **Dashboards**: create a dashboard, enter edit mode and drag reports from the left drawer onto grid cells; drag to move, swap positions and resize, choose a style, auto-refresh interval and time range, then click **Finish and save**. The time range (default last 24 hours) applies to reports whose SQL uses the `{{range}}` / `{{bucket}}` macros; while viewing you can also switch the time range temporarily from the toolbar.
4. **Thing models**: configure thing-model OpenAPI sources, test them, and sync them into a data connection's code dictionary.
5. Talk to the AI agent directly, for example: "Use Database Studio to look at the configured meter data, compute yesterday's hourly average voltage and show me the trend". The AI calls `db_list_connections` → `db_describe` → `db_query`; it can call `db_save_report` when you want a draggable chart saved.
6. Ask the AI for report suggestions: on the **Reports** tab click **AI report suggestions**, pick the target connection (both TDengine and InfluxDB 3 connections list tables from the database that you can multi-select up to 8 to scope the request; leave empty and the AI chooses; a TDengine default super table starts selected) — optionally add extra instructions — and click **Send to AI conversation**; the plugin starts a new AI conversation with the `/db-report-advisor` prompt, where the AI inspects the table structure and data distribution and proposes chart types, SQL and a "why it fits" reason, submitting candidates to the Reports page's "AI suggestions (pending)" area — there you see a real chart preview for each suggestion and click **Save as report** to turn it into a saved report. You can also type `/db-report-advisor` directly in the conversation.
7. Ask the AI for dashboard suggestions: on the **Dashboards** tab click **AI dashboard suggestions**, optionally pick up to 12 saved reports (leave empty and the AI chooses) and add extra instructions, then click **Send to AI conversation**; the plugin starts a new AI conversation with the `/db-dashboard-advisor` prompt, where the AI proposes a dashboard name, theme, refresh interval, widget list and layout reasons, submitting candidates to the Dashboards page's "AI dashboard suggestions (pending)" area — there you see a live preview of every widget and click **Save as dashboard** to turn the plan into a saved dashboard. You can also type `/db-dashboard-advisor` directly in the conversation.
8. Export / import dashboard templates (static read-only sharing): click **Export template** at the top of the **Dashboards** tab to download the current dashboard as a sanitized `.dashboard-template.json` (connection placeholders, read-only SQL, layout and theme only — no credentials or addresses); click **Import template** to paste JSON or choose a file, review it read-only, bind every connection placeholder to an existing same-kind local connection, then click **Import as dashboard**. Importing creates independent reports and a dashboard and never creates or modifies connections, which makes reusable delivery templates such as an electric-power cockpit or a temperature/humidity monitor practical.

See [docs/guide.en.md](docs/guide.en.md) for per-chart options, thing-model pagination details and examples, and dashboard layout/colors/auto-refresh rules.

## Supported data sources

| Type | Required settings | Authentication | HTTP endpoint used |
| --- | --- | --- | --- |
| TDengine 3.x | Base address, database name, username; the default super table is optional | Username + password (Basic) | `POST <address>/rest/sql/<database>` (taosAdapter, default port 6041) |
| InfluxDB 3 | Base address, database name | Optional Bearer token | `POST <address>/api/v3/query_sql` (default port 8181) |

TDengine connections are database-level and can query any super or child table in the database; the default super table is only the first choice for schema description and AI report suggestions.

Enter the HTTP(S) base address; endpoint suffixes added by mistake are stripped before saving. Only `http://` and `https://` are supported — WebSocket, native connectors, and Flight/gRPC are not. When a non-local address uses `http://`, the form shows a plaintext warning and asks for confirmation before saving.

## Tools for the AI

- `db_list_connections`: lists connection id, name, kind, database and the optional TDengine default super table; never returns passwords or tokens.
- `db_describe`: without `table`, shows the columns of the TDengine default super table (or lists the database's super tables when none is configured) or lists InfluxDB 3 user tables; with `table`, returns that table's columns.
- `db_query`: runs one read-only SQL statement and returns `columns`, `rows`, `rowCount`, `truncated`, `elapsedMs` plus optional `warnings`; at most 200 rows (pass `maxRows` 1–200) and a 20-second timeout per query. Queries that scan time-series tables must bound time in `WHERE` (TDengine: `ts >= NOW() - 24h`; InfluxDB 3: `time >= now() - INTERVAL '24 hours'`); queries with neither a time condition nor a top-level `LIMIT` are rejected (`sql-time-range`), `LIMIT`-only queries return a `time-range-missing` warning, fixed date ranges return a `time-range-absolute` warning, and template placeholders such as `{{start}}` or `:start` are rejected with `sql-placeholder` (`{{range}}` / `{{bucket}}` macros belong to saved reports only and `db_query` does not expand them).
- `db_list_reports`: searches saved reports by keyword (name, description, SQL, chart type, connection name/database), connection and chart type; returns metadata and last-updated time without SQL bodies.
- `db_get_report`: reads one report's full configuration and read-only SQL by id, so existing reports can be reused or edited.
- `db_save_report`: saves a confirmed query as a report for the user to drag into a dashboard; supports all 19 chart types. The saved SQL must bound time (prefer relative expressions such as `ts >= NOW() - 24h` / `time >= now() - INTERVAL '24 hours'` so the report keeps refreshing), or use the controlled `{{range}}` (range start, e.g. `WHERE ts >= {{range}}`) and `{{bucket}}` (bucket width, e.g. `INTERVAL({{bucket}})` / `date_bin({{bucket}}, time)`) macros expanded from the dashboard time range; SQL without a time condition and without `LIMIT`, or containing other template placeholders, is rejected.
- `db_propose_report`: submits a validated report suggestion to the Reports page's "AI suggestions (pending)" area (same chart configuration as `db_save_report`; `description` holds the reason), where the user sees a real chart preview and confirms saving; stores only a pending suggestion, never a saved report.
- `db_list_dashboards`: lists saved dashboards with id, name, description, theme, refresh interval, time range, widget count, referenced report ids / names and connections.
- `db_get_dashboard`: reads one dashboard's full layout (widget coordinates and sizes), time range and report-id-to-name map by id.
- `db_propose_dashboard`: submits a dashboard plan (name, theme, refresh interval, `timeRange` (`1h` / `6h` / `24h` / `7d` / `30d`), `widgets` referencing saved report ids) to the Dashboards page's "AI dashboard suggestions (pending)" area, where a real preview is rendered; stores only a pending suggestion, never a saved dashboard.
- `db_save_dashboard`: saves a dashboard plan as a real dashboard only after explicit user confirmation.

AI tools and page forms share the same host validation and storage logic. Tool results never contain plaintext credentials; only the host service uses credentials internally to reach configured data sources.

## Skills for the AI

- `db-report-advisor`: recommends reports for the connection or table the user selected. The skill is registered as an embedded runtime skill on the host skills service (not listed in `inject`, so the plugin still activates when the host lacks skill support); the model can load it automatically and users can invoke `/db-report-advisor` explicitly. It orchestrates the tools above: inspect columns with `db_describe`, profile the table with a few aggregate queries, check `db_list_reports` to skip existing reports, then apply the built-in chart-selection rules. Every candidate SQL statement must pass `db_query` before it is recommended and is submitted through `db_propose_report` to the Reports page's "AI suggestions (pending)" area (up to 8), where the user sees real chart previews and confirms saving; each "why it fits" reason cites observed field types, dimension cardinality, time span or thing-model display names. The skill requires a relative time condition on every query (TDengine `WHERE ts >= NOW() - 24h`, InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`), forbids fixed dates and template placeholders such as `{{start}}`, and says to narrow the time range before retrying after a timeout. It never calls `db_save_report` without explicit user confirmation.
- `db-dashboard-advisor`: recommends dashboard plans from saved reports. It only composes saved reports (no SQL generation, no fabricated `reportId`): inventories reports with `db_list_reports` / `db_get_report`, avoids duplicating existing dashboards with `db_list_dashboards` / `db_get_dashboard`, then arranges widgets under the 12-column grid and per-chart size table, theme and refresh-interval rules. Each candidate is submitted through `db_propose_dashboard` to the Dashboards page's "AI dashboard suggestions (pending)" area (up to 3 candidates, at most 12 widgets each) with reasons citing report names, chart types, connections and layout trade-offs. It never calls `db_save_dashboard` without explicit user confirmation.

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
- Read-only SQL pre-checks use lexical analysis to confirm a single read-only statement and block `SELECT INTO` and write statements inside `WITH`; TDengine connections are database-level and can query any super or child table in the database, with what can be read ultimately bounded by the database account's privileges.
- Time-series query guardrails: queries time out after 20 seconds and connection tests after 10 seconds; a query scanning an ordinary time-series table with neither a time condition nor a top-level `LIMIT` is rejected (`sql-time-range`), `LIMIT`-only queries warn with `time-range-missing`, fixed date ranges warn with `time-range-absolute`, and template placeholders such as `{{start}}` are rejected with `sql-placeholder`; report SQL may only use the controlled `{{range}}` / `{{bucket}}` macros (expanded per dashboard time range and connection engine; every other placeholder is still rejected) or plain relative time expressions (TDengine `WHERE ts >= NOW() - 24h`, InfluxDB 3 `WHERE time >= now() - INTERVAL '24 hours'`). See [docs/guide.en.md](docs/guide.en.md#time-series-query-guardrails). Page previews, dashboard widgets and AI tools share the query coordinator (identical requests coalesce, at most 4 run concurrently, and cancellation works).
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
