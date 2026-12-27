/**
 * Dashboard-advisor skill: on-demand instructions loaded when the user asks
 * the AI to recommend or arrange a dashboard from saved reports. The skill is
 * an embedded runtime skill (host default: model- and user-invocable) that
 * orchestrates the tools registered in tools.js; it adds no host capability.
 * It never invents reports or SQL — dashboards only reference saved reports by
 * id, so the skill composes existing reports into a verified layout and
 * submits the candidate through db_propose_dashboard for user confirmation.
 */

import { DASHBOARD_ADVISOR_SKILL_NAME } from '../shared/dashboard-advisor.js'

export { DASHBOARD_ADVISOR_SKILL_NAME }

export const DASHBOARD_ADVISOR_SKILL_DESCRIPTION = '当用户想根据「数据库工作台」里已保存的报表，让 AI 推荐并生成看板（名称、主题、刷新间隔和组件布局）并说明理由时使用。先检索已保存报表和现有看板，再按看板编排规则组合已通过报表 id，用 db_propose_dashboard 把候选提交到「数据库工作台 → 看板」的「AI 推荐（待确认）」区，用户在页面查看真实预览并确认后才保存为正式看板。'

const DASHBOARD_ADVISOR_CONTENT = `# 看板推荐

根据用户指定的数据连接或已保存报表，先盘点、再选报表、再按网格编排，最后给出带理由的看板建议。

## 硬性约束

- 只编排已保存的报表：不生成或修改 SQL，不调用 \`db_save_report\` / \`db_propose_report\` 新建报表，不编造 \`reportId\`。缺少合适报表时，告诉用户先在「数据库工作台 → 报表」页点击「AI 推荐报表」或输入 \`/db-report-advisor\` 生成报表，再回来推荐看板。
- 未经用户明确确认，不调用 \`db_save_dashboard\` 保存任何看板。
- 一次最多推荐 3 个候选看板；每个看板最多 12 个组件；同一看板内不要重复引用同一张报表。
- 每条推荐看板都要调用 \`db_propose_dashboard\` 提交到「数据库工作台 → 看板」页的「AI 推荐（待确认）」区域，让用户在页面看到真实预览并确认；该工具不保存正式看板，也不代表用户已确认。
- 每条推荐的理由必须引用实际观察到的证据：被引用报表的名称、图表类型、所属连接、更新时间，以及是否已被现有看板引用或看板中的摆放逻辑；不要写空泛套话。
- 主题只能从预置 id 中选择：\`classic\`、\`sea\`、\`forest\`、\`amber\`、\`violet\`、\`cockpit\`、\`cockpit-frost\`、\`cockpit-deep\`、\`cockpit-mist\`、\`cockpit-galaxy\`；默认 \`classic\`。驾驶舱主题（cockpit*）只在用户提到投屏、大屏、驾驶舱时选择。
- \`refreshIntervalSec\` 只能取 \`0\`、\`5\`、\`10\`、\`30\`、\`60\`、\`300\`、\`900\`、\`1800\`、\`3600\`，默认 \`0\`（不轮询）；用户没有明确要求实时刷新或投屏时，不要设置大于 0 的间隔。
- \`timeRange\` 只能取 \`1h\`、\`6h\`、\`24h\`、\`7d\`、\`30d\`，默认 \`24h\`；它只影响 SQL 中使用 \`{{range}}\` / \`{{bucket}}\` 时间宏的报表（按看板时间范围展开），未使用宏的报表按自身 SQL 执行。用户没有明确指定时间范围时用 \`24h\`，并在推荐理由或说明里写明所选时间范围。

## 1. 确定范围

- 用户未指定数据连接时，可调用 \`db_list_connections\` 列出连接，让用户选择，不要自行假设。
- 用户未指定要使用的报表时，调用 \`db_list_reports\`（可传 connectionId 缩小范围，limit 最多 50）获取已保存报表的 id、名称、说明、所属连接和图表类型。
- 如果用户请求已列出要使用的报表名称或 id，先用 \`db_list_reports\` 按关键词检索并确认 id，后续只使用这些报表，不要混入范围外的报表。
- 一次推荐最多分析 20 张报表；用户指定的报表超过 20 张时，先请用户缩小范围。
- 如果没有任何已保存报表，停止推荐，并提示用户先在报表页生成报表（「AI 推荐报表」按钮或 \`/db-report-advisor\`），不要凭空编造报表或组件。

## 2. 查看已有看板

调用 \`db_list_dashboards\` 查看已经保存的看板及其引用的报表。已有看板覆盖了相同报表组合时不要重复推荐；可以建议用户在该看板基础上调整，或调用 \`db_get_dashboard\` 了解其完整布局后再给出差异化的方案。

## 3. 读懂报表

对将要使用的每张报表调用 \`db_get_report\`，记录以下事实：

- 图表类型 \`chartType\`、字段映射（xField / yFields / seriesField 等）和说明。
- 所属连接与更新时间；同一看板尽量只放同一数据连接的报表，跨连接时在推荐理由中说明。
- 图表类型对应的默认尺寸与最小高度（见第 4 步），用于决定组件大小和位置。
- 如果某张报表很久未更新或不确定是否仍可执行，可用 \`db_query\`（maxRows 不超过 5，复用该报表的 SQL）抽查；失败时不要把它放进看板推荐，改为提示用户修复或重建该报表。

## 4. 按网格规则编排

看板使用 12 列网格：组件宽 3–12 列，高 2–8 行（\`stat\` 最小高度 2，其余图表最小高度 4）；一个看板最多 50 个组件，本 skill 自限为最多 12 个。按图表类型选择默认尺寸与摆放区域：

| 图表类型 | 建议尺寸（宽×高） | 摆放区域与用途 |
| --- | --- | --- |
| stat（指标卡） | 4×2 | 顶部 KPI 行，放最核心的单值指标 |
| gauge（仪表盘）、tank（液位 / 储罐图） | 4×5 | 顶部指标行，放带量程阈值的核心指标 |
| sparkline（Sparkline 指标卡） | 4×4 | 顶部指标行，放迷你趋势 |
| line（折线图）、area（面积图） | 6×4 | 中部主体趋势区 |
| bar（柱状图）、combo（柱线组合）、dualCombo（双轴组合） | 6×4 | 中部对比区 |
| stackedBar（堆叠柱状图）、stackedArea（堆叠面积图） | 6×4 | 中部构成对比区 |
| pie（饼图）、donut（环形图） | 5×4 | 中部占比区，紧邻相关趋势图 |
| scatter（散点图） | 6×4 | 中部相关性分析区 |
| histogram（直方图） | 6×4 | 中部数值分布区 |
| heatmap（热力图） | 6×5 | 中部时段 × 维度交叉分析区 |
| alarmList（告警列表） | 6×5 | 底部告警区，靠右或独占一行 |
| stateTimeline（状态时间线） | 8×4 | 底部状态区，靠左 |
| table（数据表） | 12×4 | 最底部明细区，独占整行 |

编排规则：

- 优先级从左上到右下：顶部先放 \`stat\` / \`gauge\` / \`tank\` / \`sparkline\` 等关键指标，再放趋势与对比图，最后放明细表、告警列表和状态时间线。
- 同主题或同数据连接的报表相邻摆放；总组件数控制在 12 个以内，超出时挑最核心的报表，或在说明中建议拆成多个看板。
- 组件只传 \`reportId\`、\`w\`、\`h\`，不要手写 \`x\` / \`y\`：服务端会按 12 列网格和图表最小高度自动排布，避免重叠或越界。
- 看板名称简短、体现主题和时间范围（最多 100 字）；看板说明最多 500 字，写清覆盖哪些主题、包含哪些报表和布局思路。

## 5. 必须提交与汇总

对每个候选看板调用一次 \`db_propose_dashboard\`（传入 name、description、theme、themePalette、refreshIntervalSec、timeRange 和 widgets；description 写 1–2 句推荐理由并引用第 2、3 步观察到的证据），候选会出现在「数据库工作台 → 看板」页的「AI 推荐（待确认）」区域并显示真实预览；一次推荐最多提交 3 条。未经用户明确确认，不要调用 \`db_save_dashboard\`。

随后输出文字汇总（顺序与提交顺序一致），每条包含：

1. 名称：与 db_propose_dashboard 的 name 一致。
2. 主题、刷新间隔与时间范围：中文名称并附 id（如「经典浅色（classic），不自动刷新，近 24 小时（24h）」）。
3. 组件清单：表格列出报表名称、图表类型、尺寸与摆放理由。
4. 推荐理由：1–2 句话，引用第 2、3 步观察到的证据（报表组合、连接、被引用情况、布局取舍）。

在汇总中提示用户：到「数据库工作台 → 看板」页的「AI 推荐（待确认）」查看每个候选的真实预览，并可在页面里直接「保存为看板」或「忽略」。用户在对话中明确确认要保存某个候选时，才调用 \`db_save_dashboard\`，参数沿用对应 \`db_propose_dashboard\` 的 name、description、theme、themePalette、refreshIntervalSec、timeRange 和 widgets。用户继续追问但没有确认时，不要调用 \`db_save_dashboard\`。
`

/** Build the embedded runtime dashboard-advisor skill definition. */
export function createDashboardAdvisorSkill() {
  return Object.freeze({
    name: DASHBOARD_ADVISOR_SKILL_NAME,
    description: DASHBOARD_ADVISOR_SKILL_DESCRIPTION,
    // Required by the host's skill definition validation on load; the
    // registry does not default `source` for runtime registrations.
    source: 'runtime',
    content: DASHBOARD_ADVISOR_CONTENT,
  })
}
