/**
 * Report-advisor skill: on-demand instructions loaded when the user asks for
 * report suggestions for a database connection or table. The skill is an
 * embedded runtime skill (host default: model- and user-invocable) that
 * orchestrates the tools registered in tools.js; it adds no host capability.
 * Chart ids referenced by the instructions are asserted against
 * shared/chart-types.js in test/skills.test.mjs so new charts fail the test
 * until the selection rules mention them.
 */

import { REPORT_ADVISOR_SKILL_NAME } from '../shared/report-advisor.js'

export { REPORT_ADVISOR_SKILL_NAME }

export const REPORT_ADVISOR_SKILL_DESCRIPTION = '当用户想根据「数据库工作台」里选定的数据连接或库中的表，让 AI 推荐适合生成哪些报表并说明理由时使用。先查看表结构与数据分布，再按图表选择规则给出图表类型和只读 SQL，用 db_query 实际验证并把候选通过 db_propose_report 提交到「数据库工作台 → 报表」的「AI 推荐（待确认）」区，用户在报表页查看真实图表并确认后才保存为正式报表。'

const REPORT_ADVISOR_CONTENT = `# 报表推荐

根据用户指定的数据连接（或库中的表），先取证、再选图、再验证，最后给出带理由的报表建议。

## 硬性约束

- 只使用只读 SQL；画像查询只做聚合或带 LIMIT，不要拉取明细行。
- 扫描时序表的 SELECT / WITH 必须在 WHERE 中限定时间范围，并优先使用数据库原生的相对时间表达式，让保存后的报表能持续滚动：TDengine 如 \`WHERE ts >= NOW() - 24h\`（\`NOW() - 7d\` 表示最近 7 天），InfluxDB 3 如 \`WHERE time >= now() - INTERVAL '24 hours'\`。不要写固定日期，也不要写 \`{{start}}\`、\`\${start}\`、\`:start\` 等模板占位符：插件不做通用变量替换，占位符会被 \`sql-placeholder\` 拒绝。保存到看板里的报表可以选择改用两个受控时间宏：\`{{range}}\`（时间范围起点，如 \`WHERE ts >= {{range}}\`）和 \`{{bucket}}\`（聚合桶宽，如 TDengine \`INTERVAL({{bucket}})\`、InfluxDB 3 \`date_bin({{bucket}}, time)\`），由宿主按看板配置的 1h / 6h / 24h / 7d / 30d 展开为可切换的时间窗口；但 \`db_query\` 不会展开宏，验证时先用具体相对时间表达式执行，再把确认过的 SQL 改成宏版本提交。
- 既没有时间条件也没有顶层 LIMIT 的查询会被护栏拦截（\`sql-time-range\`）；只有 LIMIT 没有时间条件时会返回 \`time-range-missing\` 提示。推荐报表前必须补上时间条件，不能只靠 LIMIT。
- 单次查询 20 秒超时且不会自动重试；超时后不要原样重试，先缩小时间范围、放大聚合粒度或减少返回行数，再最多重试一次。
- 未经用户明确确认，不调用 \`db_save_report\` 保存任何报表。
- 一次最多生成 8 张报表；候选更多时挑最适合的 8 张，或先让用户缩小范围。
- 每条推荐报表都要调用 \`db_propose_report\` 提交到「数据库工作台 → 报表」页的「AI 推荐（待确认）」区域，让用户在报表页看到真实图表并确认；该工具不保存正式报表，也不代表用户已确认。
- 每条推荐的理由必须引用实际观察到的证据：字段类型、维度基数、时间跨度、物模型中文名或单位；不要写空泛套话。
- 展示给用户的字段名必须可读：图例、坐标轴、悬停提示和表头直接使用 SQL 结果列名，因此要用语义明确的中文别名（如 \`采样条数\`、\`平均温度\`、\`读数区间下限\`），不要直接暴露 \`value_float\`、\`avg_temp\`、\`row_count\` 等原始列名或缩写。

## 1. 确定范围

- 用户未指定连接时，调用 \`db_list_connections\`，列出 id、名称、引擎、库和 TDengine 可选的默认超级表，让用户选择，不要自行假设。
- 用户在请求里已指定要分析的表（例如「只在以下表范围内分析和推荐：A、B」）时，直接把这些表名传进 \`db_describe\` 的 table 参数，不要再列举全库用户表，也不要再让用户选表；后续画像、验证和推荐都限定在这些表内，不推荐范围外的表。
- 用户没有指定表时，调用 \`db_describe\` 获取字段：
  - TDengine：连接是库级连接，可选配置默认超级表。先不传 table：配置了默认超级表会直接返回它的字段；否则返回库中超级表列表，此时表很多就让用户选一张，或按主题挑 1–3 张候选，再传 table 获取字段。
  - InfluxDB 3：先不传 table 列出库中用户表；表很多时让用户选一张，或按主题挑 1–3 张候选，再传 table 获取字段。
- 一次推荐最多分析 8 张表；用户指定的表超过 8 张时，先请用户缩小范围。
- 记下时间列（TDengine 通常为 ts，InfluxDB 3 通常为 time）、数值列、tag/维度列、状态或告警类文本列。

## 2. 查看已有报表

调用 \`db_list_reports\`（传 connectionId）查看已经保存的报表。已有报表覆盖的主题不要重复推荐；可以建议用 \`db_get_report\` 读取后改造。

## 3. 轻量画像

对选中的表做少量聚合查询，每条都必须带时间条件（优先相对时间）或显式 LIMIT，返回行数控制在几十行以内：

- 时间范围：确认数据起止时间时也要限定最近窗口并带 LIMIT，例如 \`SELECT MIN(ts) AS 起始时间, MAX(ts) AS 结束时间 FROM 表 WHERE ts >= NOW() - 30d LIMIT 1\`（InfluxDB 3 改用 \`WHERE time >= now() - INTERVAL '30 days' LIMIT 1\`）；不要对整张表做无时间范围的 MIN / MAX。
- 维度基数：对 tag / 维度列做 COUNT(DISTINCT 列)，或 TDengine 用 SHOW TAG VALUES FROM <超级表> WITH KEY = <列> LIMIT 20；取值只有 1 个时说明该维度不适合分组。
- 数值列概况：在最近一个时间窗口内取 MIN / MAX / AVG（如 \`WHERE ts >= NOW() - 24h\` 或 \`WHERE time >= now() - INTERVAL '24 hours'\`），确认量程与单位是否合理。
- 状态 / 告警列：取 DISTINCT 值（LIMIT 20），并加上最近时间范围（如最近 7 天），确认取值数量少、适合枚举型图表。
- 行数：大表不要执行无时间范围的 COUNT(*)；既没有时间条件也没有 LIMIT 的查询会被直接拦截，只有 LIMIT 时会提示 \`time-range-missing\`。宁愿不估总量，也不要让查询超过 20 秒超时。

查询结果中若出现 thing_model_code / property_code 列，说明物模型字典会把它们显示为中文名；SQL 保留这些列即可，并把字典中文名作为报表名称和表述的依据。

一条画像查询失败或超过 20 秒超时，不要原样重试；缩小时间范围、放大时间桶粒度或减少返回行数后最多重试一次。拿不到数据时仍可只依据表结构给建议，但要说明依据来自表结构而非数据。

## 4. 按数据形状选图

| 数据特征 | chartType | 字段要点 |
| --- | --- | --- |
| 时间列 + 一个数值列 | line（折线图）、area（面积图）、sparkline（Sparkline 指标卡） | xField=时间列，yFields=数值列 |
| 时间列 + 多个同量纲数值列 | line（折线图）、area（面积图） | yFields 放多个数值列 |
| 时间列 + 量纲不同的指标 | dualCombo（双轴组合） | 首个数值列左轴柱状，其余右轴折线 |
| 时间趋势叠加柱状对比 | combo（柱线组合） | 首个数值列柱状，其余折线 |
| 分类维度 + 数值对比 | bar（柱状图）；类别多或需要看构成时 stackedBar（堆叠柱状图）/ stackedArea（堆叠面积图） | xField=维度，yFields=数值 |
| 低基数维度占比（不超过 8 类） | pie（饼图）、donut（环形图） | xField=维度，yFields=[数值] |
| 单个指标值 | stat（指标卡）；需要量程或阈值时 gauge（仪表盘）、tank（液位 / 储罐图） | 配置 gaugeMin/gaugeMax，可选 gaugeWarn/gaugeDanger/unit |
| 数值分布 | histogram（直方图） | xField=数值列，可选 histogramBins（3–40） |
| 两个数值列相关性 | scatter（散点图） | xField 和 yFields 都是数值列 |
| 两个维度交叉（如时段 × 设备） | heatmap（热力图） | xField 作列，seriesField 作行，yFields 首个数值列作颜色 |
| 告警级别 + 消息文本 | alarmList（告警列表） | xField=时间列，severityField、messageField |
| 状态随时间变化 | stateTimeline（状态时间线） | xField=时间列，stateField=状态列 |
| 多列明细、不方便图形化 | table（数据表） | 不需要 xField / yFields |

避免这些错误组合：

- 时序表查询不写时间条件却只靠 LIMIT（尤其 COUNT(*) 或大表明细）：会得到 \`time-range-missing\` 提示，无 LIMIT 时会被直接拦截；也不要把固定日期范围当成可刷新报表的时间条件。
- 使用 \`{{start}}\`、\`\${start}\`、\`:start\` 等模板占位符或依赖插件替换通用变量：SQL 按原文执行，占位符会被 \`sql-placeholder\` 拒绝。报表 SQL 仅允许 \`{{range}}\` 和 \`{{bucket}}\` 两个受控时间宏；在 \`db_query\` 中验证时不要带宏。
- 高基数维度（数十上百个取值）不推荐 pie、donut 或 bar；改用趋势图，或在 SQL 里先聚合到 Top N。
- 没有时间列不推荐时间序列图；数值列少于两个不推荐 scatter；结果只有 1 行不推荐趋势图。
- 所有会进入图表展示（图例、坐标轴、悬停提示、表头）的列必须使用可读的中文别名：在 SQL 中用 \`AS\` 输出语义明确的别名（含空格或特殊字符时用反引号包住），避免直接使用 \`value_float\`、\`row_count\`、\`avg_temp\`、\`cnt\` 这类原始列名或缩写。别名要表达指标或维度含义，例如 \`采样条数\`、\`平均温度\`、\`读数区间下限\`、\`数据类型\`。
- xField / yFields / seriesField / severityField / messageField / stateField 等必须写 SQL 结果里的最终列名，并与上述可读别名逐个完全一致，不要写原始列名。

## 5. 必须验证

每条候选报表的 SQL 都要先用 \`db_query\` 实际执行（maxRows 不超过 50）：

- 每条候选 SQL 都必须带相对时间条件（如 TDengine \`WHERE ts >= NOW() - 24h\`、InfluxDB 3 \`WHERE time >= now() - INTERVAL '24 hours'\`）；如果用户希望报表跟随看板时间范围切换，验证通过后可把绝对时长替换为 \`{{range}}\`（以及可选的 \`{{bucket}}\`），默认 24h 展开后必须仍是同一条带时间条件的查询。如果 \`db_query\` 返回 \`time-range-missing\` 或 \`time-range-absolute\` 提示，先修正 SQL 再提交。只有用户明确要求一次性固定时间段分析时，才可写固定日期，并在名称或说明里写明该时间范围。
- SQL 能跑通；返回列名与 xField、yFields、seriesField、severityField、messageField、stateField 完全一致。
- 返回行数大于 0；yFields 对应的值确实是数字；时间列有序。
- 图例、坐标轴和悬停提示中的字段名应是可读中文别名；如果结果列名仍是原始字段或 \`cnt\`、\`avg_temp\` 之类的缩写，先用 \`AS\` 改成可读别名并同步字段映射，再重新验证。
- TDengine 连接按数据库连接，SQL 可引用库中任意超级表或子表（配置了默认超级表时优先使用它）；InfluxDB 3 使用 DataFusion SQL。
- 验证失败就修正 SQL 重试，仍失败则放弃该候选，不要放进推荐列表。

验证通过后，对每条候选调用 \`db_propose_report\`（传入 connectionId、name、description、sql、chartType 和字段映射；description 写 1–2 句推荐原因并引用观察到的证据），候选会出现在「数据库工作台 → 报表」页的「AI 推荐（待确认）」区域并显示真实图表预览；一次推荐最多提交 8 条。验证失败或返回 0 行的候选不要提交。

## 6. 输出与保存

先为每条推荐报表调用一次 \`db_propose_report\`（connectionId、name、description、sql、chartType 和字段映射必须与最终要保存的配置完全一致），候选会出现在「数据库工作台 → 报表」页的「AI 推荐（待确认）」区域，用户能直接看到真实图表预览——不要在文字里贴 SVG、ASCII 图、图片链接或表格代替图表。

随后输出文字汇总（最多 8 条，顺序与提交顺序一致），每条包含：

1. 名称：与 db_propose_report 的 name 一致，简短中文，体现指标和时间范围。
2. 图表类型：用中文名称描述（如折线图、堆叠柱状图），括号附 chartType，例如「折线图（line）」。
3. 只读 SQL。
4. 推荐原因：1–2 句话，引用第 3 步或第 5 步观察到的证据。

在汇总中提示用户：到「数据库工作台 → 报表」页的「AI 推荐（待确认）」查看每条推荐的真实图表，并可在页面里直接「保存为报表」或「忽略」。用户在对话中明确确认要保存某条时，才调用 \`db_save_report\`，参数沿用对应 \`db_propose_report\` 的 connectionId、sql、chartType 和字段映射，理由精简写入 description（最多 500 字），yFields 最多 12 个。用户继续追问但没有确认时，不要调用 \`db_save_report\`。
`

/** Build the embedded runtime report-advisor skill definition. */
export function createReportAdvisorSkill() {
  return Object.freeze({
    name: REPORT_ADVISOR_SKILL_NAME,
    description: REPORT_ADVISOR_SKILL_DESCRIPTION,
    // Required by the host's skill definition validation on load; the
    // registry does not default `source` for runtime registrations.
    source: 'runtime',
    content: REPORT_ADVISOR_CONTENT,
  })
}
