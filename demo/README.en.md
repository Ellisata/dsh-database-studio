# Demo dataset

A **fixed-seed** smart-meter dataset that walks through “connect → read-only queries → AI report suggestions → dashboard → thing-model Chinese labels” on your machine in a few minutes.

Watch the [30-second feature demo](../docs/demo-30s.gif) (GIF): dashboard overview → read-only SQL preview → AI dashboard suggestions → drag-to-swap cards.

| Item | Value |
| --- | --- |
| Time range | 2026-12-17 00:00Z .. 2026-12-23 23:55Z (7 days, one point every 5 minutes) |
| Devices | 4: METER-01 / 02 (`SMART_METER_1P`, single-phase) and METER-03 / 04 (`SMART_METER_3P`, three-phase smart meters) |
| Readings | 8064 rows (4 × 2016): `voltage`, `current`, `power`, `temperature`, plus device, location and thing-model code |
| Alarms | 9 rows: `level` (严重/预警/提示), `status` (活跃/已恢复), `property_code`, `message` |
| Planted anomalies | METER-03 over-voltage (~420 V) on 12-20 14:00–15:30 UTC+8; METER-02 cabinet temperature above 40℃ on 12-22 10:00–11:00 UTC+8 |
| Data source | `demo/seed.mjs` uses deterministic hash noise (FNV-1a) and a fixed time anchor — no network, no randomness, identical output on every run |

## Prerequisites

- Docker with `docker compose`;
- Node.js `>=22.13` (`seed.mjs` only uses built-in `fetch`, so no `npm install` is needed).

## Three steps

```bash
# 1. Start the demo database (InfluxDB 3 Core, in-memory, bound to 127.0.0.1:8181 only)
docker compose -f demo/docker-compose.yml up -d

# To also run TDengine 3.x (adds 127.0.0.1:6041):
# docker compose -f demo/docker-compose.yml --profile tdengine up -d

# 2. Write the fixed dataset, verify row counts, print connection values
node demo/seed.mjs

# 3. In DSH open Database Studio → Connections → Add connection, paste the printed values, then Test connection
```

`seed.mjs` writes to every reachable engine by default; use `--engine influx` or `--engine tdengine` to target one. See `node demo/seed.mjs --help` for all options.

## Connection values

| Field | InfluxDB 3 | TDengine 3.x |
| --- | --- | --- |
| Connection type | InfluxDB 3 | TDengine 3.x |
| Address | `http://127.0.0.1:8181` | `http://127.0.0.1:6041` |
| Database | `demo` | `demo` |
| Default super table (optional) | — | `meters` |
| Username / password | — | `root` / `taosdata` |
| Token | leave empty | — |

## 30-second demo script

1. **AI report suggestions**: click “AI 推荐报表” on the Reports page, pick the new connection and add “按设备看电压、功率趋势和温度”, then “发送到 AI 对话”. Real chart previews appear in the pending area; click “保存为报表”.
2. **AI dashboard suggestions**: click “AI 推荐看板” on the Dashboards page, pick the saved reports and a cockpit theme (e.g. “驾驶舱 · 星云极光”), then save.
3. **Ask the agent directly**:
   - “用数据库工作台看一下配置好的电表连接，按小时统计 12 月 20 日到 23 日的平均电压并画趋势”
   - “找一下 12 月 20 日 METER-03 的电压异常，保存成折线图报表”
   - “按 device_id 对比最大功率，用柱状图”
4. **Thing-model Chinese labels** (optional): see the next section.

> Time note: timestamps are stored in UTC and the load curve is designed in UTC+8 (morning peak 7–11, evening peak 17–22); charts label times in the browser’s local timezone.

## Optional: thing-model code dictionary

Start the local thing-model endpoint in another terminal (it mimics an open-platform API with cursor pagination and `X-Api-Key` auth, serving the 2 models and 16 properties in `demo/fixtures/thing-model.json`):

```bash
node demo/thing-model-server.mjs      # http://127.0.0.1:19085/openApi/thingModel/sync
```

Fill in “物模型 → 添加物模型源” as follows:

| Field | Value |
| --- | --- |
| Name | 演示电表物模型 |
| Auth | Header API key; header name `X-Api-Key`; key `demo-key` |
| Method | GET |
| Base URL | `http://127.0.0.1:19085` |
| Path | `/openApi/thingModel/sync` |
| Pagination | Cursor |
| Model array path | `data.records` |
| Next cursor path | `data.nextAfter` |
| hasMore path | `data.hasMore` |
| Page-size parameter / size | `size` / `2` |
| Cursor parameter | `after` |
| Transform | Field mapping: model code `thingModelCode`, model name `thingModelName`, properties `properties`, property code `propertyCode`, property name `propertyName`, unit `unit`, data type empty, access mode `accessMode`, description `description` |

“测试并预览” should show 2 models and 16 properties; save, then sync the source into the `demo` connection’s dictionary under “编码字典”. Then run (use `ts` and `meter_alarms` on TDengine):

```sql
SELECT time, device_id, thing_model_code, property_code, level, status, message
FROM meter_alarms
ORDER BY time DESC
LIMIT 20
```

`thing_model_code` and `property_code` render as Chinese names such as “三相智能电表” and “电压过高”; hover to see the raw code.

## Schema

**InfluxDB 3** (table names; tags and fields are both plain columns):

- `meter_readings`: tags `device_id`, `location`, `thing_model_code`; fields `voltage` (V), `current` (A), `power` (kW), `temperature` (℃).
- `meter_alarms`: tags `device_id`, `thing_model_code`, `property_code`, `level`, `status`; field `message`.

**TDengine 3.x** (super tables):

- `meters`: columns `ts`, `voltage`, `current`, `power`, `temperature`, `thing_model_code`; tags `device_id`, `location`; child tables `meter_01` .. `meter_04`.
- `meter_alarms`: columns `ts`, `property_code`, `thing_model_code`, `level`, `status`, `message`; tags `device_id`; child tables `alarm_meter_01` .. `alarm_meter_04`.

Sample SQL to preview in the plugin:

```sql
-- InfluxDB 3
SELECT device_id, AVG(voltage) AS avg_voltage, MAX(power) AS max_power
FROM meter_readings
GROUP BY device_id
ORDER BY device_id

-- TDengine 3.x (database-level connection; sample query uses the default super table meters)
SELECT device_id, AVG(voltage) AS avg_voltage, MAX(power) AS max_power
FROM meters
GROUP BY device_id
ORDER BY device_id
```

## Cleanup, re-runs and safety

- `npm run demo:down` (same as `docker compose -f demo/docker-compose.yml --profile tdengine down -v`) stops and removes the demo containers.
- Re-running `node demo/seed.mjs` is idempotent: InfluxDB 3 overwrites points with the same timestamp; TDengine runs `DROP DATABASE IF EXISTS demo` and recreates it first.
- Both containers bind to `127.0.0.1` only; InfluxDB 3 runs with `--without-auth` and `--object-store memory`. Do **not** expose the ports publicly, and never point `seed.mjs` at a production database.
- The CI `demo-smoke` job starts InfluxDB 3 Core on every push, runs `seed.mjs --engine influx` and verifies the row counts, so the commands above stay reproducible.
