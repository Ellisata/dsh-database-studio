# 演示数据集

用一套**固定种子**的智能电表数据，在本机几分钟内跑通「连接 → 只读查数 → AI 推荐报表 → 看板 → 物模型中文名」。

先看 [30 秒功能演示动图](../docs/demo-30s.gif)：看板总览 → 只读 SQL 查询预览 → AI 推荐看板 → 拖拽互换卡片。

| 项目 | 值 |
| --- | --- |
| 时间范围 | 2026-12-17 00:00Z ～ 2026-12-23 23:55Z（7 天，每 5 分钟一个点） |
| 设备 | 4 台：METER-01 / 02（单相智能电表 `SMART_METER_1P`），METER-03 / 04（三相智能电表 `SMART_METER_3P`） |
| 读数 | 8064 行（4 × 2016），列：`voltage`、`current`、`power`、`temperature`，另带设备、位置、物模型编码 |
| 告警 | 9 行：`level`（严重/预警/提示）、`status`（活跃/已恢复）、`property_code`、`message` |
| 特意埋的异常 | METER-03 在 12-20 14:00–15:30（UTC+8）电压升到约 420V；METER-02 在 12-22 10:00–11:00（UTC+8）箱体温度超过 40℃ |
| 数值来源 | `demo/seed.mjs` 内置确定性哈希噪声（FNV-1a）与固定时间锚点，不联网、不用随机数，重复运行结果完全一致 |

## 前置条件

- Docker（带 `docker compose`）；
- Node.js `>=22.13`（`seed.mjs` 只用内置 `fetch`，无需 `npm install`）。

## 三步跑通

```bash
# 1. 启动演示数据库（InfluxDB 3 Core，数据在内存中，仅监听 127.0.0.1:8181）
docker compose -f demo/docker-compose.yml up -d

# 想同时演示 TDengine 3.x（额外监听 127.0.0.1:6041）：
# docker compose -f demo/docker-compose.yml --profile tdengine up -d

# 2. 写入固定数据集、校验行数、打印连接参数
node demo/seed.mjs

# 3. 打开 DSH → 数据库工作台 → 连接 → 添加连接，照终端打印的参数填写并「测试连接」
```

`seed.mjs` 默认写入所有能连上的引擎；也可以用 `--engine influx` / `--engine tdengine` 只写一个。完整选项见 `node demo/seed.mjs --help`。

## 连接参数

| 字段 | InfluxDB 3 | TDengine 3.x |
| --- | --- | --- |
| 连接类型 | InfluxDB 3 | TDengine 3.x |
| 连接地址 | `http://127.0.0.1:8181` | `http://127.0.0.1:6041` |
| 数据库 | `demo` | `demo` |
| 默认超级表（可选） | — | `meters` |
| 用户名 / 密码 | — | `root` / `taosdata` |
| Token | 留空 | — |

## 30 秒演示脚本

1. **AI 推荐报表**：报表页点「AI 推荐报表」，选择刚创建的连接，补充说明填「按设备看电压、功率趋势和温度」→「发送到 AI 对话」。待确认区会出现真实图表，点「保存为报表」。
2. **AI 推荐看板**：看板页点「AI 推荐看板」，选刚才保存的报表和「驾驶舱 · 星云极光」等主题 → 保存。
3. **对话直接查数**：对 AI 说：
   - 「用数据库工作台看一下配置好的电表连接，按小时统计 12 月 20 日到 23 日的平均电压并画趋势」
   - 「找一下 12 月 20 日 METER-03 的电压异常，保存成折线图报表」
   - 「按 device_id 对比最大功率，用柱状图」
4. **物模型中文名**（可选）：见下一节。

> 时间说明：数据集按 UTC 存储，数值里的用电曲线按 UTC+8 设计（早高峰 7–11 点、晚高峰 17–22 点）；图表上的时间标签按浏览器本地时区显示。

## 可选：物模型编码字典

另开一个终端启动本地物模型接口（模拟带游标分页和 `X-Api-Key` 鉴权的开放平台接口，返回 `demo/fixtures/thing-model.json` 里的 2 个模型、16 个属性）：

```bash
node demo/thing-model-server.mjs      # http://127.0.0.1:19085/openApi/thingModel/sync
```

在「物模型 → 添加物模型源」按下面填写：

| 配置项 | 填写值 |
| --- | --- |
| 名称 | 演示电表物模型 |
| 鉴权方式 | 请求头 API Key；密钥请求头名称 `X-Api-Key`；密钥 `demo-key` |
| 请求方法 | GET |
| 接口基础地址 | `http://127.0.0.1:19085` |
| 接口路径 | `/openApi/thingModel/sync` |
| 分页方式 | 游标分页 |
| 模型数组路径 | `data.records` |
| 下一页游标路径 | `data.nextAfter` |
| hasMore 字段路径 | `data.hasMore` |
| 每页条数参数名 / 每页条数 | `size` / `2` |
| 游标参数名 | `after` |
| 转换方式 | 字段映射：模型编码 `thingModelCode`、模型名称 `thingModelName`、属性列表 `properties`、属性编码 `propertyCode`、属性名称 `propertyName`、单位 `unit`、数据类型留空、访问模式 `accessMode`、说明 `description` |

点「测试并预览」应看到 2 个模型、16 个属性；保存后在「编码字典」把来源同步到 `demo` 连接。然后运行（TDengine 把 `time` 换成 `ts`，表名换成 `meter_alarms`）：

```sql
SELECT time, device_id, thing_model_code, property_code, level, status, message
FROM meter_alarms
ORDER BY time DESC
LIMIT 20
```

结果里的 `thing_model_code`、`property_code` 会显示为「三相智能电表」「电压过高」等中文名，悬停可看原编码。

## 数据字典

**InfluxDB 3**（表名，tag 与 field 都是普通列）：

- `meter_readings`：tag `device_id`、`location`、`thing_model_code`；field `voltage`（V）、`current`（A）、`power`（kW）、`temperature`（℃）。
- `meter_alarms`：tag `device_id`、`thing_model_code`、`property_code`、`level`、`status`；field `message`。

**TDengine 3.x**（超级表）：

- `meters`：列 `ts`、`voltage`、`current`、`power`、`temperature`、`thing_model_code`；标签 `device_id`、`location`；子表 `meter_01` ～ `meter_04`。
- `meter_alarms`：列 `ts`、`property_code`、`thing_model_code`、`level`、`status`、`message`；标签 `device_id`；子表 `alarm_meter_01` ～ `alarm_meter_04`。

可在插件里直接预览的示例 SQL：

```sql
-- InfluxDB 3
SELECT device_id, AVG(voltage) AS avg_voltage, MAX(power) AS max_power
FROM meter_readings
GROUP BY device_id
ORDER BY device_id

-- TDengine 3.x（库级连接，示例查询默认超级表 meters）
SELECT device_id, AVG(voltage) AS avg_voltage, MAX(power) AS max_power
FROM meters
GROUP BY device_id
ORDER BY device_id
```

## 清理、重复运行与安全

- `npm run demo:down`（等价于 `docker compose -f demo/docker-compose.yml --profile tdengine down -v`）停止并删除演示容器。
- 重跑 `node demo/seed.mjs` 是幂等的：InfluxDB 3 覆盖相同时间戳的点；TDengine 会先 `DROP DATABASE IF EXISTS demo` 再重建。
- 两个演示容器都只绑定 `127.0.0.1`；InfluxDB 3 以 `--without-auth` 启动、数据放在内存（`--object-store memory`）。**不要**把端口暴露到公网，也不要把 `seed.mjs` 指向任何生产库。
- CI 的 `demo-smoke` 作业会在每次提交时启动 InfluxDB 3 Core、运行 `seed.mjs --engine influx` 并校验行数，保证本页命令持续可复现。
