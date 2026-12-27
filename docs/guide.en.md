# Database Studio — detailed guide

This document supplements [README](../README.en.md): the full workflow, thing-model configuration, dashboard layout/colors/auto-refresh, data directory migration, security boundaries and development notes.

Watch the [30-second feature demo](demo-30s.gif) (GIF): dashboard overview → read-only SQL preview → AI dashboard suggestions → drag-to-swap cards.

## Workflow

1. Open **Database Studio → Connections → Add connection**, choose the database type, and fill in the address, database and (for TDengine) the username; TDengine also takes an optional default super table (leave blank for none). TDengine connections are database-level and can query any super or child table in the database; the default super table is only the first choice for schema description and AI report suggestions. Click **Test connection** to verify the address, authentication and (when configured) default super-table access before saving.
   - The copy button on an existing connection card opens a prefilled new-copy form with a non-conflicting "(copy)" name generated automatically; the configuration and saved credentials are copied host-side, and passwords/tokens are never returned to the page. The new connection is created only after you modify and save it; the original is unaffected.
2. Open **Reports → New report**, choose a data connection and chart type (line, area, bar, combo, stacked bar, stacked area, dual-axis combo, scatter, heatmap, histogram, stat, gauge, tank / level, sparkline stat, pie, donut, alarm list, state timeline, table), write one read-only SQL query and click **Run preview**. After the query succeeds you can pick the X axis and value columns; left empty, they are inferred from column types. Saved reports can be reopened for editing from the Reports list.
   - Gauge and tank / level charts configure range minimum/maximum, warn and danger thresholds, and display unit; combo draws the first value column as bars and the rest as lines; stacked types accumulate over value columns in order.
   - Dual-axis combo draws the first value column on the left axis as bars and the remaining value columns on the right axis as lines, computing ticks independently and labelling which axis each series belongs to.
   - Scatter uses numeric columns for both X and Y and can draw multiple Y series; heatmap picks a time/category column, a row-category column (device or measurement) and a value column, averaging values when a cell has multiple rows; histogram picks a value column and sets the bin count between 3 and 40 (default 12).
   - Pie / donut pick one category column and one value column and compute shares from positive values; at most the first 8 categories are shown individually and the rest merge into "Other". The sparkline stat shows the latest value and a mini trend ordered by time.
   - The alarm list maps time, severity and message columns, lists rows newest first and counts severe/warning rows; the state timeline picks time and state columns, draws consecutive states as colored bands and totals each state's duration. Common severity/state labels are colored automatically, and empty fields fall back to common column names.
3. Open **Dashboards → New dashboard → Edit dashboard**. In edit mode, drag reports from the report drawer on the left onto empty grid cells on the canvas, or click Add. Drag a widget onto empty grid space to move it, or onto another card to swap positions; focus the upper-left handle and use the arrow keys to swap with a neighbor, or drag the lower-right corner / use the arrow keys to resize. Choose the auto-refresh interval (default "No polling") and time range (default last 24 hours) in the same editor, then click **Finish and save**.
   - Dashboard styles include Classic light, Cockpit · midnight aurora, Cockpit · ice-blue aurora, Cockpit · deep-sea aurora, Cockpit · misty-blue aurora, Cockpit · starlit aurora, and Custom colors · light; the cockpit styles use a deep-space blue-black background, low-saturation cool-blue layers, a soft title glow and series colors, a slowly drifting aurora atmosphere, restrained glass highlights, fine metallic grain and cool-tone gradient charts — comfortable for long sessions and big-screen walls.
4. Talk to the AI agent directly, for example: "Use Database Studio to look at the configured meter data, compute yesterday's hourly average voltage and show me the trend". The AI calls `db_list_connections` → `db_describe` → `db_query` automatically; when you want a draggable chart saved, it can call `db_save_report`.
5. For report suggestions, click **AI report suggestions** on the **Reports** tab, choose the target connection (optionally add extra instructions) and click **Send to AI conversation**. Both TDengine and InfluxDB 3 connections list tables from the database (super tables for TDengine), and you can pick up to 8 to scope the analysis (leave empty and the AI chooses; a TDengine default super table starts selected); the picked tables are written into the prompt so the AI no longer stops to ask. The plugin starts a new AI conversation (or reuses the workspace's blank conversation) with the `/db-report-advisor` prompt, keeping existing conversations clean; when a new conversation cannot be created it falls back to the current or most recent session, and the page explains when the host lacks the conversation services. The AI first inspects the table structure and data distribution, then proposes chart types, SQL and reasons citing observed columns and values, submitting candidates to the Reports page's "AI suggestions (pending)" area; there you see a real chart preview for each suggestion and click "Save as report" to save it or "Dismiss" to drop it. You can also type `/db-report-advisor` directly in the AI conversation.
6. For dashboard suggestions, click **AI dashboard suggestions** on the **Dashboards** tab, optionally pick up to 12 saved reports (leave empty and the AI chooses) and add extra instructions, then click **Send to AI conversation**. The plugin starts a new AI conversation with the `/db-dashboard-advisor` prompt; the AI only composes saved reports — it never generates SQL or new reports — checks existing dashboards to avoid duplicates, and proposes a dashboard plan under the 12-column grid (KPI, trend, comparison, share, detail/alarm zones and per-chart sizes), the 10 preset themes and the refresh-interval rules. Candidates are submitted to the Dashboards page's "AI dashboard suggestions (pending)" area, where every widget renders a live preview; click "Save as dashboard" to save the plan or "Dismiss" to drop it. You can also type `/db-dashboard-advisor` directly in the AI conversation.

## Thing models and code dictionaries

Raw codes are never rewritten or written back to the time-series database; Chinese display names are stored separately in a per-connection code dictionary and resolved when query results are returned to the browser. Dictionaries translate `thing_model_code` and `property_code` columns by default, and each connection can customize which column names to translate so the dictionary is not tied to one table schema.

1. Open **Thing models → Add thing-model source** and fill in the name, API base address, authentication method and OpenAPI key.
   - The copy button on an existing thing-model source card opens a prefilled new-copy form with a non-conflicting "(copy)" name generated automatically; the saved key is copied host-side, and entering a new key overrides the copy's key. The new source is created only after saving; the original is unaffected.
2. Configure the request method (GET / POST), API path, fixed query parameters and headers (one `name=value` per line), optional JSON body, timeout and pagination. Every item labelled "parameter name" is a query parameter name in the API URL and must match the API documentation; the plugin never guesses names. For example, if the API actually requests `/models?page=2&pageSize=100`, the page-number parameter name is `page` and the page-size parameter name is `pageSize`; other APIs may use `size`, `limit`, `after`, and so on.
   - Page-based pagination: starting from "Page start", each request sends the page number and page size under their parameter names. "Page start" is the number of the API's first page (usually 1, sometimes 0), not a total page count; "Page size" is the number of models you want per request (for example 100), not a page count. An optional "Total path" points at the total count in the response; when empty, a page returning fewer models than the page size is treated as the last page.
   - Cursor pagination: the first page sends no cursor; later requests put the value at "Next-cursor path" in the response verbatim into "Cursor parameter name". "Cursor parameter name" is only the URL parameter name (for example `cursor` or `after`), not the cursor value; "Next-cursor path" is a response field path (for example `data.nextCursor`). The page-size parameter and page size are also sent in cursor pagination; leave the page-size parameter name empty to omit them. With `hasMore` configured, paging stops when it is `false`; a `true` value without a next cursor is an error. Without `hasMore`, an empty cursor ends paging.
   - "Max pages" is the plugin's own read limit, between 1 and 50, and is **never sent to the API as a parameter**. For example, 100 models per page and at most 20 pages reads up to about 2,000 models. It guards against APIs that keep reporting "there is a next page" or never change the cursor; reaching the limit while a next page remains is an error, and no incomplete data is written.
   - Regardless of pagination, fill in the "Model array path" in the response, for example `data.items`.

   **Configuration example: the thing-model sync API of one data-management platform (an example for that API only, not a generic default)**

   That platform's documentation uses `GET /openApi/thingModel/sync` with an `X-Api-Key` request-header API key; the only query parameters are `size` and `after`, with no page numbers or total count. The plugin does not prefill these values, nor treat them as conventions for other APIs; configure each item according to the actual API documentation.

   | Setting | Value |
   | --- | --- |
   | Authentication | Header API key |
   | Key header name | `X-Api-Key` |
   | Method | `GET` |
   | API base address | `http://<platform-ip>:9085` (`http://127.0.0.1:9085` locally) |
   | API path | `/openApi/thingModel/sync` |
   | Pagination | Cursor pagination |
   | Model array path | `data.records` |
   | Next-cursor path | `data.nextAfter` |
   | hasMore field path | `data.hasMore` |
   | Page-size parameter name / page size | `size` / `100` (range 1–500; the documentation example uses 2) |
   | Cursor parameter name | `after` (omitted on the first request; later echoed back verbatim from the previous page's `nextAfter`) |

   Field mapping: model code `thingModelCode`, model name `thingModelName`, properties `properties`, property code `propertyCode`, property name `propertyName`, unit `unit`, access mode `accessMode`, description `description`. The documentation has no `dataType`, so leave the data-type field empty. Models with `properties: []` are kept as zero-property models.

   If the API uses a top-level `isSuccess` / `code` / `msg` response envelope, the plugin detects business failures and shows `msg` together with the business code (for example invalid cursor `10001`, invalid key HTTP 401 / `38004`); APIs without that envelope are unaffected. A `nextAfter` in a successful response is echoed verbatim as the next page's `after`, and `hasMore=false` avoids one extra empty request.
3. Choose **Field mapping** or **JSONata** to convert the response into the fixed structure:

   ```json
   {
     "thingModels": [
       {
         "thingModelCode": "TEST",
         "thingModelName": "Test model",
         "properties": [
           {
             "propertyCode": "TEMP",
             "propertyName": "Temperature",
             "unit": "°C",
             "dataType": "double",
             "accessMode": "read/write",
             "description": "optional"
           }
         ]
       }
     ]
   }
   ```

   - Required: `thingModelCode`, `thingModelName`, `properties[].propertyCode`, `properties[].propertyName`; `unit`, `dataType`, `accessMode` and `description` may be empty.
   - Field mapping uses dotted paths and array indices relative to a model object, such as `code` or `capabilities[0].properties`; quoted field names are also supported.
   - JSONata mode receives the raw API response and must output the fixed structure above. Wrap arrays in `[ $map(...) ]` so a single result is not collapsed into an object by JSONata.
   - JSONata runs in a separate worker thread for at most 1.5 seconds; scripts cannot see the API key and cannot access the network or files. Missing required fields, duplicate codes, a missed model array path, invalid JSON or HTTP failures all produce clear errors and never save half a result.
4. Click **Test and preview** to see the model count, property count and the first 60 fixed-field rows; save the source after it succeeds. Test changes never write to the dictionary.
5. In "Code dictionary", choose the target data connection and thing-model source, click **Sync to dictionary** and confirm. Each sync replaces that connection's dictionary; models and properties match by the composite model-code and property-code key. You can expand a dictionary to inspect its rows or clear it.
   - Each connection's dictionary card has **Model code columns** and **Property code columns** inputs. Enter one or more column names separated by commas or newlines (case-insensitive); for example `model_code, device_model` lets columns from different table schemas all display Chinese names. Leave an input blank to skip translating that column type; defaults are `thing_model_code` and `property_code`.
   - Custom column names are saved with **Sync to dictionary**. For an existing dictionary, **Save columns** updates them without fetching the thing-model API again. Resyncing the same connection also keeps the saved column configuration.
6. In addition to API sync, entries can be configured manually under "Manual entries" on each dictionary card: click **Add model** to enter a model code and display name; each model row has an **Add property** button that prefills the model and lets you enter a property code, display name and optional unit, data type, access mode and description. Manual entries can be edited and deleted.
   - Manual entries merge with synced entries; for the same model code or `(model code, property code)` key, the manual entry wins and is marked "Manual override". Deleting the manual override reveals the synced value again.
   - Resyncing replaces only the synced part and **keeps manual entries**. A dictionary can also be built without any thing-model API; deleting the last manual entry of a manual-only dictionary removes the empty dictionary. Clearing a dictionary removes both synced and manual entries.

**Display rules in query results**

- Only result columns matching the dictionary's configured column names (case-insensitive) are replaced; defaults are `thing_model_code` and `property_code`, and any column name or list of names can be configured on the dictionary card. Unconfigured aliased columns are not translated automatically. SQL filtering and aggregation still use the raw codes.
- Dictionary entries merge synced and manual layers, with manual entries taking precedence on the same key. When both model and property columns are present, labels resolve by the composite key; with only a property column, a property code is translated only when it maps to a unique Chinese name across the whole merged dictionary. Unknown or conflicting names keep the raw code.
- Hovering a translated cell in the result table shows "raw code → display name"; chart categories, legends and accessible data tables use the display name.
- Deleting a thing-model source does not delete its synced dictionary, but marks it "source deleted"; deleting a data connection also removes its dictionary. A failed sync keeps the last successful dictionary.

**Scope and limits**

- Authentication supports none, Bearer token, header API key and query-parameter API key. OAuth2 and AK/SK dynamic signing are not included, and "list models + per-model detail" two-step APIs are not supported; such APIs need a JSONata script that reshapes the response into the fixed structure, or a future dedicated adapter.
- Keys are written only to the DSH credential store; state files and browser responses contain only the `hasApiKey` flag. API responses are capped at 2 MB, page size supports 1–1,000, at most 2,000 thing models and 10,000 properties; a fixed request body must be valid JSON.
- Thing-model sources are fetched by the plugin host; redirects are rejected. Usernames, passwords and query strings in the API base address are disallowed, and a path starting with `/` cannot jump to another domain.
- Syncing is currently manual — no background scheduled jobs, change-diff audits or rollback; individual dictionary entries can be added, edited and deleted manually, but CSV import/export and automatic discovery of unmatched codes in the time-series database are not supported yet. All translation metadata is independent of the raw time-series data.

## Dashboard layout model

Each dashboard widget is stored as `{ id, reportId, x, y, w, h }` on a fixed 12-column grid: `x` is the starting column (0–11), `y` the non-negative starting row, and `w`/`h` the column/row spans. New widgets find the nearest free slot to the drop point, and dragging an existing widget onto empty grid space also searches from the drop point for a non-overlapping spot; dropping onto another card swaps positions. Resizing keeps the widget's top-left corner, and any overlapped neighbor is pushed to the next free slot below; pushed widgets can later be dragged back into empty space. Saving on the host clamps sizes again, checks overlaps and normalizes invalid coordinates. Legacy dashboards that stored only order, width and height get deterministic coordinates when state is read; no manual migration is needed.

Cockpit themes only rewrite the plugin's own `--ts-ui-*` semantic tokens; the classic theme then maps those tokens to DSH's `--dsw-alias-*`. This way the page never redefines host theme variables, and host theme switching stays under the host's control.

## Dashboard colors

Dashboards include "Classic light", four light presets ("Sea salt blue", "Pine green", "Amber glow", "Wisteria mist"), and five dark cockpit styles: "Cockpit · midnight aurora" (the original blue-purple aurora), plus "Cockpit · ice-blue aurora", "Cockpit · deep-sea aurora", "Cockpit · misty-blue aurora" and "Cockpit · starlit aurora". The four added styles follow midnight aurora's deep-space blue-black background, soft cool glow, light title gradient and low-saturation chart series colors, varying only subtly in blue temperature, brightness and saturation — no high-saturation warm colors, large green areas or heavy purple. The former jade, amber and violet styles were removed from the options; data still storing those ids displays as midnight aurora and is saved back as `cockpit`. Each preset and cockpit style fixes one accent, one interface palette and one series palette, applied only to the current dashboard's content area; selection previews instantly and is written only when you click **Finish and save**. For finer control, "Advanced customization" sets the accent color and series palette:

- The accent uses a `#RGB` or `#RRGGBB` hex color; on save its contrast against white text and the light canvas background is checked, and values below 4.5:1 or with an invalid format fall back to `#2563eb`.
- The series palette offers four pre-validated choices ("Balanced", "Cool", "Warm", "High contrast"); the host validates again on save and unknown palettes fall back to "Balanced". The 8 swatches on the right after choosing a palette are a **read-only color-order preview**: in one chart, the 1st data series uses slot 1, the 2nd uses slot 2, and so on. A "data series" here is one group of data drawn in the same color — a line in a line chart, one group of bars in a multi-series bar chart, or a group of points in a scatter chart.
- Every chart restarts at slot 1 independently; numbering does not continue across charts, and fewer than 8 series use only the leading slots. Pie and donut charts assign slots to the top 8 categories by share, highest first, merging the rest into a gray "Other". These swatches are not individually clickable pickers; only the palette name is stored, and individual slot colors cannot be changed yet.
- Success, warning, error and normal state colors stay fixed and are not affected by customization; custom colors replace only the accent and the 8 series colors, and per-widget colors are not supported.
- Presets store only their `theme` id; advanced customization stores `theme: "custom"`, `themeAccent` and `themePalette`. Older dashboards receive defaults on read with no migration.

## Dashboard auto-refresh

While editing a dashboard, choose the "Auto-refresh" interval: no polling (default), every 5 seconds, 10 seconds, 30 seconds, 1 minute, 5 minutes, 15 minutes, 30 minutes, or 1 hour. After saving, the view toolbar shows the active interval and re-reads dashboard data and reruns every widget query at that interval.

- The interval is stored in the dashboard's `refreshIntervalSec`, with 0 meaning off; older dashboards and save requests that omit the field default to off, with no migration.
- Only the dashboard currently being viewed polls; entering edit mode pauses further polling, and switching dashboards, turning the option off or leaving the Dashboards tab stops and clears the timer; switching dashboards or leaving the page also aborts unfinished widget queries.
- Each widget starts its next timer only after the previous query settles, so a slow query never overlaps the next poll. Auto-refresh reruns widget queries only and does not re-read the dashboard definition; the **Refresh data** button remains a full manual refresh.
- When polling or manually refreshing existing results, a widget keeps its previous chart in place until the new result arrives; a loading placeholder appears only on first load, when no usable result exists, or when the query source (connection, SQL, field mapping) changes — so polling does not flash the whole block to "querying…" every time.
- A failed refresh keeps the last successful data and shows a non-blocking error in the widget's upper-right corner; the next interval retries and clears the error on success. The manual **Refresh data** button is always available. Short intervals query the same data source more frequently — choose according to database load.

## Dashboard time range

A dashboard can configure a time range so the same dashboard shows report data for "last hour / last 6 hours / last 24 hours / last 7 days / last 30 days"; the default is last 24 hours.

- **Dashboard configuration**: while editing, pick a preset in **Time range**; it is stored in the dashboard's `timeRange` field (`1h`, `6h`, `24h`, `7d`, `30d`; legacy dashboards and invalid values normalize to `24h`). In view mode the toolbar offers a **View time range** dropdown that switches the current view temporarily without changing the saved configuration; widgets requery on switch and auto-refresh uses the active view range.
- **Report SQL macros**: reports still run their own SQL by default; to follow the dashboard range, use two controlled macros:
  - `{{range}}`: the range start. TDengine expands it to `NOW() - 1h` / `NOW() - 24h` / `NOW() - 7d` and so on; InfluxDB 3 expands it to `now() - INTERVAL '1 hour'` / `now() - INTERVAL '24 hours'` / `now() - INTERVAL '7 days'` and so on. Use it as `WHERE ts >= {{range}}`.
  - `{{bucket}}`: a bucket width matching the range so wider ranges do not return too many points. Use it in TDengine `INTERVAL({{bucket}})` (1h→`1m`, 6h→`5m`, 24h→`1h`, 7d→`6h`, 30d→`1d`) and in InfluxDB 3 `date_bin({{bucket}}, time)` (`INTERVAL '1 minute'` through `INTERVAL '1 day'`).
  - Examples: TDengine `SELECT _wstart AS ts, AVG(voltage) AS 平均电压 FROM meters WHERE ts >= {{range}} INTERVAL({{bucket}})`; InfluxDB 3 `SELECT date_bin({{bucket}}, time) AS ts, avg(temp) AS 平均温度 FROM sensors WHERE time >= {{range}} GROUP BY 1`.
  - The host expands macros for the bound connection's engine before the read-only check, time-range guardrail and execution; `{{range}}` / `{{bucket}}` inside string literals or comments are left untouched. Every other placeholder (`{{start}}`, `${start}`, `:start`, ...) is still rejected with `sql-placeholder`.
- **Other behavior**: reports without macros are unaffected by the dashboard range and run their own SQL; standalone report previews expand macros with the last 24 hours; dashboard template export / import preserves `timeRange` and older templates without the field import as `24h`; `db_list_dashboards` / `db_get_dashboard` report `timeRange`, and `db_propose_dashboard` / `db_save_dashboard` accept `timeRange`.

## Dashboard template export, import and read-only sharing

The top of the Dashboards tab provides **Export template** and **Import template** to deliver a dashboard as a **static, read-only template** — for example an electric-power cockpit template or a temperature/humidity monitor template. The whole deliverable is one sanitized JSON file (`*.dashboard-template.json`) that can be shared through chat, email or a repository without any external service.

**Export**

- **Export template** writes the current dashboard as `dsh-database-studio.dashboard-template` format, version 1 JSON: `readOnly: true`, `exportedAt`, `connections` (connection placeholders), `reports` (reports referenced by the dashboard) and `dashboard` (name, description, theme, accent, series palette, auto-refresh interval, time range `timeRange` and widget layout).
- Sanitizing rule: a connection keeps only `id` (a placeholder such as `connection-1`), `name`, `kind`, `database` and `superTable` — **no** connection address, username, password, token, `hasSecret` flag or local entity id. A report keeps only its read-only SQL and chart configuration (`chartType`, `xField`, `yFields`, gauge range/thresholds/unit, field mappings, bins and so on). The dashboard and widgets use template-local ids (`report-1`, `widget-1`) and keep 12-column grid coordinates, sizes, order and theme settings; `createdAt` / `updatedAt` are never exported. Connection placeholders are matching hints only, not usable connections.
- Export backfills missing coordinates on legacy dashboards with the current layout rules; if a referenced report or connection is missing, export fails instead of writing an incomplete template.

**Import (read-only preview → bind local connections → create copies)**

- **Import template** accepts pasted JSON text or a `.dashboard-template.json` file. Click **Parse & preview** first: it shows the template dashboard name (editable), theme, report count, widget count, and each report's chart type, read-only SQL and connection placeholder.
- Every connection placeholder must be bound to an **existing local connection of the same kind** (TDengine only to TDengine, InfluxDB 3 only to InfluxDB 3). The page preselects a suggestion by "kind + database + default super table → kind + database → kind + name → the only local same-kind connection", and every row can be changed. When no connection of that kind exists, the page tells the user to add one on the Connections tab.
- Import runs in one transaction: each SQL statement is re-validated against the bound connection (still one read-only statement, checked by connection kind), together with chart types, ranges and layout, then independent reports and a dashboard are created. Any failure (write SQL, unknown chart type, a widget referencing a missing report, format/version mismatch) aborts everything and leaves no partial data.
- Import **never creates or modifies connections or credentials**: even if a hand-edited template adds `url`, `username`, `password` or `token`, those fields are ignored; local connection settings, the credential store and existing reports/dashboards stay untouched. The imported dashboard is a normal editable dashboard that can be adjusted and exported again.
- Format limits: at most 20 connection placeholders, 50 reports, 50 widgets and 1,000,000 characters for text input; a mismatched format identifier or version is rejected.
- The template file is a static read-only snapshot: its SQL is not executed during preview, it contains no live data, and the sharer cannot use the template to change the recipient's connections or credentials.

## Data directory configuration

The default data directory remains `$DSH_HOME/dsh-database-studio`, with the database file `store.sqlite` inside it. Set `dataDir` in the Database Studio plugin config to change the default location, for example:

```yaml
- id: dsh-database-studio
  name: "dsh-database-studio"
  config:
    dataDir: D:\database-studio-data
```

- `dataDir` is a **directory** and must be an absolute path, or use `~`/`~/...` for the user home directory; relative paths are rejected so the plugin never depends on the DSH process working directory. When omitted or empty, `$DSH_HOME/dsh-database-studio` is used. Reload the plugin after changing it for the new path to take effect.
- If the target directory already contains `store.sqlite`, that database is used directly; it is never overwritten by the default database or merged with it.
- If the target directory has no database but has its own legacy `store.json`, that file is migrated with priority.
- If the target directory is empty and this is the first configuration, data from the original default location is brought in automatically: a consistent snapshot of `$DSH_HOME/dsh-database-studio/store.sqlite` is copied first; the legacy `$DSH_HOME/dsh-database-studio/store.json` is migrated only when the default SQLite database does not exist. After the copy or migration verifies successfully, the old active default database/JSON is renamed to `store.sqlite.moved.bak` or `store.json.migrated.bak` so removing the config later cannot silently reopen stale data.
- To roll back a directory migration: disable the plugin, move `store.sqlite` (and any `-wal`/`-shm` files) out of the custom directory, rename the original directory's `store.sqlite.moved.bak` back to `store.sqlite`, then clear or remove the `dataDir` config and re-enable the plugin. The legacy JSON backup works the same way.

## Time-series query guardrails

Time-series tables grow without bound, so page previews, report/dashboard refreshes and AI tools (`db_query`) share one set of guardrails:

- **Query timeout**: one data query times out after 20 seconds (`DEFAULT_TIMEOUT_MS`) and a connection test after 10 seconds (`CONNECTION_TEST_TIMEOUT_MS`). On timeout the host aborts the outbound HTTP request and returns `db-timeout`; the error suggests retrying with a smaller time range or a coarser aggregation granularity. Timeouts are not retried automatically. Dashboard auto-refresh, report runs and `db_query` all use the same timeout.
- **Missing-time-condition hint / interception**: a time-series-aware lexical analysis inspects `WHERE` / `HAVING` / `ON` predicates of `SELECT` / `WITH` statements. Time columns are recognized by common names (`ts`, `time`, `timestamp`, `datetime`, `date`, `_wstart`, `*_time`, `*_ts`, `*_at` and so on), and predicates compared against `NOW()`, `now()`, `CURRENT_TIMESTAMP`, `CURRENT_DATE` or an ISO date string also count as a time condition.
  - A query that scans an ordinary time-series table with neither a time condition nor a top-level `LIMIT` is **rejected** with `sql-time-range`, and the error includes a time-condition example for the current engine. `SHOW` / `DESCRIBE` / `EXPLAIN`, `SELECT 1`, queries that only read system tables such as `information_schema`, and `WITH` queries that reference no base table are exempt.
  - A query with only a top-level `LIMIT` and no time condition runs, but its result carries a warning (`code: time-range-missing`), shown in the report preview and in `db_query` output.
  - A query with a fixed absolute time range (such as `WHERE ts BETWEEN '2026-12-01' AND '2026-12-02'`) runs with a `time-range-absolute` warning noting that a saved report will not roll forward with the current time.
  - Report saving, AI suggestions and dashboard template import share the same rule: report SQL with neither a time condition nor a `LIMIT` is rejected at save/import time and re-checked when an existing report runs.
- **Placeholder rejection and relative-time best practices**: the plugin performs no generic SQL template substitution, so placeholders such as `{{start}}`, `${start}` or `:start` are rejected with `sql-placeholder`; report SQL may only use the controlled `{{range}}` and `{{bucket}}` time macros, expanded by the host from the dashboard time range and connection engine (see "Dashboard time range" above); `db_query` never expands macros. Reports that should keep refreshing must use the database's native relative time expressions directly:
  - TDengine 3.x: `WHERE ts >= NOW() - 24h` (`NOW() - 7d` for the last 7 days), usually combined with `INTERVAL(1h)` windows.
  - InfluxDB 3: `WHERE time >= now() - INTERVAL '24 hours'`, usually combined with `date_bin(INTERVAL '1 hour', time)`.
  - One-off analysis may use explicit ISO bounds (such as `'2026-12-25T00:00:00Z'`), but do not save those as reports expected to keep refreshing; when a fixed period is intentional, state it in the report name or description.
- These checks are early-failure hints for time-series queries and do not replace least-privilege database accounts. When a time column has an unusual name, a predicate whose other side is `NOW()` / `now()`, `CURRENT_TIMESTAMP` or an ISO date string still counts as a time condition. The embedded `db-report-advisor` skill and the `db_query` tool description document the same SQL-generation rules.

## Security and boundaries

- Credentials are stored as plugin records in the DSH credential store (`ctx.credentials`); the plugin's own SQLite state database stores only connection names, addresses, databases, default super tables and report/dashboard definitions — never passwords, tokens or OpenAPI keys. Database secrets and thing-model API keys share `SecretJournal`'s staged-intent protocol: an intent carrying a target configuration snapshot is written to the credential store first, then the SQLite transaction commits; if the credential service fails temporarily, the valid staged credential is still used for queries/tests and promotion is retried on the next state read. The first read after startup cleans up orphaned credentials for entities that no longer exist.
- SQL pre-checks use lexical analysis to confirm a single statement whose main statement is read-only, and block `SELECT INTO` and write statements inside `WITH`. Ordinary column names such as `comment`, `set` and `refresh` are no longer misclassified as write keywords. TDengine connections are database-level and no longer require queries to reference the default super table; this is a read-only pre-check and early-failure hint, not access isolation, and does not restrict table scope, JOINs or subqueries — what can be read is ultimately decided by the database account's privileges. See "Time-series query guardrails" above for the time-range and placeholder checks.
- A query times out after 20 seconds (`DEFAULT_TIMEOUT_MS`) and a connection test after 10 seconds (`CONNECTION_TEST_TIMEOUT_MS`); rows returned to pages and tools are capped. For `SELECT` / `WITH` queries, the host tightens the top-level `LIMIT` to `maxRows + 1` (appending one when missing) to detect truncation earlier; other read-only statements are still truncated before returning.
- Page previews, dashboard widgets and AI tools share the host query coordinator: identical SQL and row limits under the same connection snapshot coalesce into one in-flight request, and at most 4 data queries run at once (connection tests and schema descriptions have separate flows); the browser aborts queries through the RPC cancellation signal when re-previewing, closing a widget or leaving the page.
- These are application-layer defenses, not a database permission boundary. Real deployments should still grant the database account used by the plugin least-privilege read-only access; what can be read is ultimately decided by that account's own privileges.
- The default state database lives at `$DSH_HOME/dsh-database-studio/store.sqlite` (change the directory via `dataDir` above), uses Node's built-in `node:sqlite` with WAL and `synchronous=FULL`, and has one table each for connections, reports, dashboards, thing-model sources and code dictionaries; entity bodies are stored as JSON documents and `position` preserves UI order. Each write runs in a single `BEGIN IMMEDIATE` transaction and upserts/deletes only added, changed, removed or reordered rows; failures roll back completely, and the whole global document is no longer rewritten.
- Legacy JSON data migrates automatically: only when the SQLite database does not exist and a `store.json` sits in the same directory is the JSON parsed, upgraded from v1 to the current logical schema v2 by ordered migrations, written in one transaction and read back for comparison; on success the old file is renamed to `store.json.migrated.bak` as a rollback backup. A failed migration leaves no partial database and never modifies the source JSON; once a SQLite database exists the legacy JSON is never imported again. Unknown higher JSON schema versions and unknown higher SQLite `user_version` values are rejected rather than overwritten.
- A connection must have no reports referencing it before deletion; deleting a report removes its widgets from dashboards automatically, and delete confirmations first show the affected scope.

## Troubleshooting

Set the environment variable `DSH_DATABASE_STUDIO_DEBUG=1` and the plugin logs errors it intentionally swallows to stderr with a `[dsh-database-studio]` prefix, and attaches a `diagnostics` field (latest error and count per stage, see `diagnostics.js`) to Connection RPC response envelopes. Debug logging is off by default and does not affect normal operation. Common recorded stages include `tools.register`, `connection.rpc`, `credentials.service`, `credential-reconcile`, `credential-apply`, `credential-cleanup`, `thing-source-reconcile`, `thing-source-apply`, `thing-source-cleanup`, `dashboard-hydrate`, `store-backup`, `store-permissions` and `rpc-handler`.

## Development and verification

The host entry `index.js` only wires things together: `tools.js` defines the AI agent tools, `routes.js` serves the browser Connection RPC routes, `contracts.js` defines RPC envelopes, `diagnostics.js` records errors swallowed by graceful degradation, and `host-adapter.js` isolates assumptions about DSH host internals (`ctx.tools`, `ctx.connection.rpc`, `ctx.credentials`, `ctx.effect`). Host domain services and persistence live in `lib/`: the `StudioService` facade composes connection, query, report, dashboard, thing-source and secret-journal services; the SQLite driver comes from Node's built-in `node:sqlite` (`DatabaseSync`); runtime dependencies are `jsonata` for thing-model OpenAPI transforms and `@deepseek-ai/schemastery` for the plugin `Config`. esbuild and ESLint are development-only. The browser-to-host API travels over DSH's Connection RPC channel, so it does not depend on the page's own `fetch` and works for both Web and desktop transports.

Client sources live in `src/client/` by responsibility: `index.js` registers the module through `host-adapter.js`, which isolates DSH client internals (module loader, `slots`, `locale`, `connection.rpc`, DOM confirm dialogs, page unload and random ids); `app.js` only declares the plugin and slots, and `page.js` renders the main page; `runtime.js` holds React hooks, `api.js` wraps RPC calls, and `constants.js`/`locales.js`/`utils.js`/`ui.js`/`style.js` provide constants, copy, pure helpers, base components and styles. Feature views (`connections.js`, `reports.js`, `dashboard.js`, `dashboard-widget.js`, `thing-models.js`, `charts.js`) keep pure rules in `*-logic.js` / `chart-model.js` and side-effect hooks in `use-*.js`, leaving state and rendering to the views. `scripts/build-client.mjs` bundles `client.js` with esbuild — the artifact DSH actually loads — so run `npm run build` after editing client sources and never edit the generated file by hand.

`shared/` holds pure domain rules imported by both the host and the browser bundle: chart definitions (`chart-types.js`), dashboard grid (`dashboard-grid.js`), theme/refresh policy (`dashboard-policy.js`), engine capabilities (`engines.js`) and RPC wire names (`rpc-actions.js`); neither side duplicates them, and `test/parity.test.mjs` checks that both sides reference the same rules. Backend tests use local mock TDengine REST, InfluxDB 3 HTTP and thing-model OpenAPI servers. Run:

```sh
npm test          # rebuild client.js, then run all tests
npm run lint      # check client modules for unresolved imports/undefined variables
```

Extension points:

- **New chart type**: declare the id, default size, minimum height and options in `shared/chart-types.js`, then register field resolution and the component in `src/client/charts.js` via `registerChartView(id, resolver)`; regular time-series charts without a dedicated registration are handled by `STANDARD_CHART_VIEW`. Server validation and the tool enum read the same chart definitions.
- **New database engine**: register one definition containing `spec` and `adapter` in `ENGINE_DEFINITIONS` in `lib/adapters.js`; the adapter provides query, schema description, connection test and SQL policy. The SQL lexical validation core (`lib/sql.js`) contains no engine-specific branches.
- **New AI tool or RPC action**: define tools in `tools.js`; declare RPC actions in `shared/rpc-actions.js` first, then route them in `rpc()` in `lib/studio.js`; the client calls them through `src/client/api.js`.
- **New credential-backed entity**: reuse `lib/secret-journal.js`; do not modify credentials in business methods and then try to compensate by writing back.

Queries, connection tests and schema descriptions can all be verified without a real database; actual query behavior still depends on server version, permissions, SQL dialect and network reachability.
