/**
 * Agent-facing tool catalog: connection listing, schema description, read-only
 * query execution, and report saving. Tool definitions validate input shapes
 * and delegate to the same StudioService the browser RPC uses, so validation,
 * storage and secret handling have one implementation.
 */

import { REPORT_MUTABLE_FIELDS } from './lib/report-model.js'
import { DASHBOARD_MUTABLE_FIELDS } from './lib/dashboard-model.js'
import { CHART_TYPES } from './shared/chart-types.js'
import {
  DASHBOARD_COCKPIT_THEMES,
  DASHBOARD_REFRESH_INTERVAL_OPTIONS,
  DASHBOARD_SERIES_PALETTES,
  DASHBOARD_THEME_PRESETS,
} from './shared/dashboard-policy.js'
import { DASHBOARD_TIME_RANGE_OPTIONS } from './shared/time-range.js'
import { PROPOSE_DASHBOARD_TOOL_NAME, PROPOSE_REPORT_TOOL_NAME } from './shared/tool-names.js'

const DASHBOARD_THEME_IDS = Object.freeze([
  'classic', ...Object.keys(DASHBOARD_THEME_PRESETS), ...DASHBOARD_COCKPIT_THEMES,
])
const DASHBOARD_PALETTE_IDS = Object.freeze(Object.keys(DASHBOARD_SERIES_PALETTES))

/** Structured query hints returned alongside query results (for example time-range warnings). */
const QUERY_WARNINGS_SCHEMA = Object.freeze({
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    properties: {
      code: { type: 'string' },
      message: { type: 'string' },
    },
    required: ['code', 'message'],
  },
})

function textBlock(text) {
  return { type: 'text', text }
}

/** Chart configuration parameters shared by db_save_report and db_propose_report. */
const CHART_PARAMETER_PROPERTIES = {
  chartType: {
    type: 'string',
    enum: [...CHART_TYPES],
    description: '图表类型；combo 的首个数值列画柱状，其余画折线；dualCombo 的首个数值列画左轴柱状、其余画右轴折线；scatter 为数值散点，heatmap 为行列热力矩阵，histogram 为数值分布，tank 为液位罐图，pie/donut 为占比图，sparkline 为趋势指标卡，alarmList 为告警列表，stateTimeline 为状态时间线。',
  },
  xField: { type: 'string', description: '可选：横轴时间或分类列名；heatmap 作列，scatter 作 X 数值列，alarmList/stateTimeline 作时间列。' },
  yFields: { type: 'array', items: { type: 'string' }, description: '可选：要绘制的数值列名；scatter 多列各自成系列，heatmap/histogram 取首个数值列。' },
  seriesField: { type: 'string', description: '仅 heatmap：行分类列名（如设备或测点）；与 xField、yFields 首个数值列组成矩阵。' },
  severityField: { type: 'string', description: '仅 alarmList：告警级别列名；省略时按常见字段名推断并使用中性样式。' },
  messageField: { type: 'string', description: '仅 alarmList：告警内容列名；省略时按常见字段名推断。' },
  stateField: { type: 'string', description: '仅 stateTimeline：设备/流程状态列名；省略时按常见字段名推断。' },
  histogramBins: { type: 'integer', minimum: 3, maximum: 40, description: '仅 histogram：分箱数量，默认 12。' },
  gaugeMin: { type: 'number', description: '仅 gauge / tank：量程下限，默认 0。' },
  gaugeMax: { type: 'number', description: '仅 gauge / tank：量程上限，默认 100，必须大于下限。' },
  gaugeWarn: { type: 'number', description: '仅 gauge / tank：预警阈值（绝对值），省略表示不启用。' },
  gaugeDanger: { type: 'number', description: '仅 gauge / tank：告警阈值（绝对值），省略表示不启用。' },
  unit: { type: 'string', description: '仅 gauge / tank：显示单位，例如 °C、MPa、kWh。' },
}

/** Dashboard configuration parameters shared by db_save_dashboard and db_propose_dashboard. */
const DASHBOARD_PARAMETER_PROPERTIES = {
  name: { type: 'string', description: '用户可读的看板名称，简短中文，体现主题和时间范围（最多 100 字）。' },
  description: { type: 'string', description: '可选：看板说明或推荐理由，1–2 句话，引用被引用报表的名称、图表类型和布局思路（最多 500 字）。' },
  theme: {
    type: 'string',
    enum: [...DASHBOARD_THEME_IDS],
    description: '可选：看板主题；classic 为经典浅色，sea / forest / amber / violet 为浅色预置，cockpit / cockpit-frost / cockpit-deep / cockpit-mist / cockpit-galaxy 为驾驶舱风格（适合投屏），默认 classic。',
  },
  themePalette: {
    type: 'string',
    enum: [...DASHBOARD_PALETTE_IDS],
    description: '可选：数据系列配色（balanced / cool / warm / contrast），省略时默认 balanced。',
  },
  refreshIntervalSec: {
    type: 'integer',
    enum: [...DASHBOARD_REFRESH_INTERVAL_OPTIONS],
    description: '可选：自动刷新间隔（秒），0 表示不轮询，默认 0；只有用户要求实时/轮询或投屏时才设置大于 0。',
  },
  timeRange: {
    type: 'string',
    enum: [...DASHBOARD_TIME_RANGE_OPTIONS],
    description: '可选：看板时间范围，1h（近 1 小时）、6h（近 6 小时）、24h（近 24 小时）、7d（近 7 天）或 30d（近 30 天），默认 24h。仅对报表 SQL 中使用 {{range}}（时间范围起点）或 {{bucket}}（聚合桶宽）宏的报表生效；未使用宏的报表按自身 SQL 执行。',
  },
  widgets: {
    type: 'array',
    minItems: 1,
    maxItems: 50,
    description: '看板组件列表，每个组件引用一张已保存报表并给出网格尺寸。',
    items: {
      type: 'object',
      properties: {
        reportId: { type: 'string', description: '已保存报表的 id，由 db_list_reports / db_get_report 取得。' },
        w: { type: 'integer', minimum: 3, maximum: 12, description: '占用网格列数（12 列网格，默认按图表类型自动取值）。' },
        h: { type: 'integer', minimum: 2, maximum: 8, description: '占用网格行数（默认按图表类型自动取值）。' },
        x: { type: 'integer', minimum: 0, maximum: 11, description: '可选：起始列；省略时由服务端自动排布。' },
        y: { type: 'integer', minimum: 0, description: '可选：起始行；省略时由服务端自动排布。' },
      },
      required: ['reportId'],
      additionalProperties: false,
    },
  },
}

function dashboardFieldsFrom(input) {
  return Object.fromEntries(DASHBOARD_MUTABLE_FIELDS.map((field) => [field, input[field]]))
}

function renderStructured(value) {
  const text = JSON.stringify(value, null, 2)
  if (text.length <= 24000) return [textBlock(text)]
  return [textBlock(`${text.slice(0, 24000)}\n… [输出过长而截断；请缩小 maxRows 或改用聚合查询]`)]
}

export function createTools(service) {
  const listConnectionsTool = {
    name: 'db_list_connections',
    description: '列出已在「数据库工作台」配置的时序数据库连接。返回 connectionId、名称、引擎（tdengine / influxdb3）、数据库名称和 TDengine 可选的默认超级表名称，不返回密码或 Token。查询数据前先调用它取得 connectionId。',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          connections: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                kind: { type: 'string' },
                database: { type: 'string' },
                superTable: { type: 'string' },
              },
              required: ['id', 'name', 'kind', 'database', 'superTable'],
            },
          },
        },
        required: ['connections'],
      },
      render: (_args, value) => {
        if (value.connections.length === 0) {
          return [textBlock('尚未配置时序数据库连接。请让用户在「数据库工作台 → 连接」中添加连接。')]
        }
        return [textBlock(value.connections.map((connection) =>
          `${connection.id} | ${connection.name} | ${connection.kind} | db=${connection.database}${connection.superTable ? ` | stable=${connection.superTable}` : ''}`).join('\n'))]
      },
    },
    async execute(_args, exec) {
      return service.listConnectionsForAgent()
    },
  }

  const describeTool = {
    name: 'db_describe',
    description: '查看时序库表结构。不传 table 时列出库中的表：TDengine 配置了默认超级表则返回它的字段，否则列出库中超级表；InfluxDB 3 列出 iox 用户表。传 table 时返回该表（TDengine 为超级表）的字段与类型。写 SQL 前先用它确认字段名。',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '由 db_list_connections 返回的连接 id。' },
        table: { type: 'string', description: '要查看的表名：TDengine 为超级表名，InfluxDB 3 为用户表名。省略时 TDengine 优先描述默认超级表或列出超级表，InfluxDB 3 列出用户表。' },
      },
      required: ['connectionId'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          connectionId: { type: 'string' },
          connectionName: { type: 'string' },
          kind: { type: 'string' },
          database: { type: 'string' },
          superTable: { type: 'string' },
          table: { type: 'string' },
          columns: { type: 'array' },
          tables: { type: 'array' },
          tableCount: { type: 'integer' },
          truncated: { type: 'boolean' },
          elapsedMs: { type: 'number' },
        },
        required: ['connectionId', 'connectionName', 'kind', 'database'],
      },
      render: (_args, value) => renderStructured(value),
    },
    async execute(args, exec) {
      const input = args && typeof args === 'object' ? args : {}
      return service.describeForAgent(input.connectionId, input.table, { signal: exec?.signal })
    },
  }

  const queryTool = {
    name: 'db_query',
    description: `对已配置的时序数据库执行一条只读 SQL，返回列名、行数组、行数、耗时和可选的 warnings 提示。一次仅允许 SELECT / WITH / SHOW / DESCRIBE 等只读语句，禁止写入和管理语句。TDengine 连接按数据库连接，可查询库中任意超级表或子表（配置了默认超级表时优先使用它）；InfluxDB 3 使用 DataFusion SQL。时序查询护栏：扫描普通时序表时必须在 WHERE 中限定时间范围（TDengine 如 WHERE ts >= NOW() - 24h，InfluxDB 3 如 WHERE time >= now() - INTERVAL '24 hours'）；既没有时间条件也没有顶层 LIMIT 的查询会被直接拒绝（sql-time-range），只有 LIMIT 没有时间条件时会执行并在 warnings 中返回 time-range-missing，使用固定日期而非相对时间时会提示 time-range-absolute（建议改用相对时间，保存为报表后才能持续滚动）。db_query 不支持 {{start}}、\${start}、:start 等模板占位符（sql-placeholder），请直接写相对时间表达式或明确的 ISO 时间；{{range}} / {{bucket}} 时间范围宏仅用于保存后的报表 SQL（由看板时间范围展开），db_query 同样拒绝。单次查询 20 秒超时，超时不会自动重试，请缩小时间范围或降低查询复杂度。请优先使用聚合、时间窗口和 LIMIT，默认只返回 100 行，最多 200 行。做图时让结果包含时间桶列和数值列；成功的查询可以用 db_save_report 保存为可拖拽的报表。`,
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '由 db_list_connections 返回的连接 id。' },
        sql: { type: 'string', description: "单条只读 SQL。先通过 db_describe 确认字段，且不要包含多条语句；时序表查询请带 WHERE 时间条件（如 TDengine 的 ts >= NOW() - 24h、InfluxDB 3 的 time >= now() - INTERVAL '24 hours'），不要写 {{start}} 或 :start 等占位符。" },
        maxRows: { type: 'integer', description: '最多返回的行数，范围 1–200，省略为 100。' },
      },
      required: ['connectionId', 'sql'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          connectionId: { type: 'string' },
          connectionName: { type: 'string' },
          columns: { type: 'array' },
          rows: { type: 'array' },
          rowCount: { type: 'integer' },
          totalRows: { type: 'integer' },
          truncated: { type: 'boolean' },
          elapsedMs: { type: 'number' },
          warnings: QUERY_WARNINGS_SCHEMA,
        },
        required: ['columns', 'rows', 'rowCount', 'truncated'],
      },
      render: (_args, value) => renderStructured(value),
    },
    async execute(args, exec) {
      const input = args && typeof args === 'object' ? args : {}
      return service.queryForAgent(input.connectionId, input.sql, input.maxRows, { signal: exec?.signal })
    },
  }

  const listReportsTool = {
    name: 'db_list_reports',
    description: '检索「数据库工作台」中已保存的报表，返回 id、名称、说明、所属连接、图表类型和更新时间，不返回 SQL 正文。query 按空白拆词后对名称、说明、SQL、图表类型和连接名/库名做大小写不敏感匹配；可另用 connectionId 和 chartType 筛选，结果按最近更新排序，最多返回 limit 条（默认 20，最多 50）。需要查看或复用某条报表的完整配置与 SQL 时，再用 db_get_report。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '可选：搜索关键词，多个词用空格分隔并同时满足。' },
        connectionId: { type: 'string', description: '可选：只返回指定连接的报表，可由 db_list_connections 取得。' },
        chartType: { type: 'string', enum: [...CHART_TYPES], description: '可选：只返回指定图表类型的报表。' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: '最多返回的报表数量，默认 20，最大 50。' },
      },
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          reports: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                connectionId: { type: 'string' },
                connectionName: { type: 'string' },
                chartType: { type: 'string' },
                updatedAt: { type: 'string' },
              },
              required: ['id', 'name', 'description', 'connectionId', 'connectionName', 'chartType', 'updatedAt'],
            },
          },
          total: { type: 'integer' },
          truncated: { type: 'boolean' },
        },
        required: ['reports', 'total', 'truncated'],
      },
      render: (_args, value) => {
        if (value.reports.length === 0) {
          return [textBlock('没有匹配的报表。可放宽 query，或不传 connectionId / chartType 重试。')]
        }
        const lines = value.reports.map((report) =>
          `${report.id} | ${report.name} | ${report.chartType} | conn=${report.connectionId}${report.connectionName ? ` (${report.connectionName})` : ''}${report.description ? ` | ${report.description}` : ''}`)
        if (value.truncated) lines.push(`… 共 ${value.total} 条匹配，已截断为前 ${value.reports.length} 条；可缩小 query 或调大 limit。`)
        return [textBlock(lines.join('\n'))]
      },
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      return service.listReportsForAgent(input)
    },
  }

  const getReportTool = {
    name: 'db_get_report',
    description: '按报表 id 读取「数据库工作台」中一条报表的完整配置，包括只读 SQL、图表类型、字段映射、量程阈值和所属连接。修改或复用已有报表前使用；可先用 db_list_reports 按名称、说明或 SQL 关键词找到 id。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '由 db_list_reports 返回的报表 id。' },
      },
      required: ['id'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          connectionId: { type: 'string' },
          connectionName: { type: 'string' },
          sql: { type: 'string' },
          chartType: { type: 'string' },
          xField: { type: 'string' },
          yFields: { type: 'array', items: { type: 'string' } },
          updatedAt: { type: 'string' },
        },
        required: ['id', 'name', 'connectionId', 'sql', 'chartType'],
      },
      render: (_args, value) => renderStructured(value),
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      return service.getReportForAgent(input.id)
    },
  }

  const saveReportTool = {
    name: 'db_save_report',
    description: `把一条已通过 db_query 验证的只读查询保存为「数据库工作台」中的报表，之后用户可在看板编辑模式里把它拖入看板。SQL 必须是带时间范围的只读查询：持续刷新的报表请使用数据库原生相对时间表达式（TDengine 如 WHERE ts >= NOW() - 24h，InfluxDB 3 如 WHERE time >= now() - INTERVAL '24 hours'），或在报表 SQL 中使用受控时间宏 {{range}}（时间范围起点）和 {{bucket}}（聚合桶宽，由看板时间范围决定），由宿主按看板配置的 1h / 6h / 24h / 7d / 30d 展开；不要写固定日期或 {{start}}、\${start}、:start 等其他模板占位符（会被 sql-placeholder 拒绝）；既没有时间条件也没有顶层 LIMIT 的 SQL 会被拒绝（含宏的 SQL 按默认 24h 展开校验）。支持 line、area、bar、combo（首系列柱状、其余折线）、stackedBar、stackedArea、scatter、heatmap、histogram、dualCombo（首系列左轴柱状、其余右轴折线）、stat、gauge、tank、pie、donut、sparkline、alarmList、stateTimeline、table 图表类型。xField 通常是时间/分类列，yFields 是数值列名数组，均指 SQL 结果列名；省略时由界面自动推断。scatter 的 xField 与 yFields 都应选数值列；heatmap 用 xField 作列、seriesField 作行分类、yFields 首个数值列作颜色值；histogram 用 yFields 首个数值列和 histogramBins 分箱；alarmList 可用 severityField/messageField 映射级别和内容；stateTimeline 用 stateField 映射状态。gauge 和 tank 可用 gaugeMin/gaugeMax/gaugeWarn/gaugeDanger/unit 定义量程阈值和单位；pie/donut 用 xField 分类、yFields 首个数值列计算占比，sparkline 用 xField 和 yFields 首个数值列展示迷你趋势。仅在用户希望保存或做成图表/报表时调用。`,
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '数据连接 id。' },
        name: { type: 'string', description: '用户可读的报表名称。' },
        description: { type: 'string', description: '可选：一句话说明报表展示什么。' },
        sql: { type: 'string', description: "已通过 db_query 验证的只读 SQL，必须带时间条件（推荐相对时间，如 TDengine 的 ts >= NOW() - 24h 或 InfluxDB 3 的 time >= now() - INTERVAL '24 hours'）；保存为报表时可使用受控时间宏 {{range}} / {{bucket}} 跟随看板时间范围，其余模板占位符会被拒绝。" },
        ...CHART_PARAMETER_PROPERTIES,
      },
      required: ['connectionId', 'name', 'sql', 'chartType'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          connectionId: { type: 'string' },
          chartType: { type: 'string' },
        },
        required: ['id', 'name', 'connectionId', 'chartType'],
      },
      render: (_args, value) => [textBlock(`已保存报表「${value.name}」（id: ${value.id}，图表: ${value.chartType}）。它已出现在「数据库工作台 → 报表」中，可在看板编辑模式里拖入看板。`)],
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const saved = await service.saveReport(Object.fromEntries(
        REPORT_MUTABLE_FIELDS.map((field) => [field, input[field]]),
      ))
      return { id: saved.id, name: saved.name, connectionId: saved.connectionId, chartType: saved.chartType }
    },
  }

  const proposeReportTool = {
    name: PROPOSE_REPORT_TOOL_NAME,
    description: `把一条已通过 db_query 验证的推荐报表提交到「数据库工作台 → 报表」页的「AI 推荐（待确认）」区域，用户在页面里可以直接看到真实图表预览并确认保存；本工具只保存待确认推荐，不写入正式报表，也不代表用户已同意保存。SQL 必须带时间范围并使用相对时间表达式（TDengine 如 WHERE ts >= NOW() - 24h，InfluxDB 3 如 WHERE time >= now() - INTERVAL '24 hours'），或在报表 SQL 中使用受控时间宏 {{range}} / {{bucket}} 让看板时间范围生效；不要写固定日期或 {{start}}、\${start}、:start 等其他模板占位符；既没有时间条件也没有顶层 LIMIT 的 SQL 会被拒绝。参数与 db_save_report 的图表配置一致：connectionId、name、description（推荐原因）、sql、chartType、xField、yFields 以及对应图表类型的可选字段。推荐报表时对每条候选调用一次（一次推荐最多 8 条），再输出文字汇总。`,
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '数据连接 id。' },
        name: { type: 'string', description: '用户可读的报表名称。' },
        description: { type: 'string', description: '推荐原因，1–2 句话，引用观察到的字段类型、维度基数、时间跨度等证据（最多 500 字）。' },
        sql: { type: 'string', description: "已通过 db_query 验证的只读 SQL，必须带时间条件（推荐相对时间，如 TDengine 的 ts >= NOW() - 24h 或 InfluxDB 3 的 time >= now() - INTERVAL '24 hours'）；保存为报表时可使用受控时间宏 {{range}} / {{bucket}} 跟随看板时间范围，其余模板占位符会被拒绝。" },
        ...CHART_PARAMETER_PROPERTIES,
      },
      required: ['connectionId', 'name', 'sql', 'chartType'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          connectionId: { type: 'string' },
          chartType: { type: 'string' },
        },
        required: ['id', 'name', 'connectionId', 'chartType'],
      },
      render: (_args, value) => [textBlock(`已将推荐「${value.name}」（图表: ${value.chartType}）提交到「数据库工作台 → 报表」的 AI 推荐（待确认）；用户可在报表页查看真实图表并确认保存。`)],
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const suggestion = await service.proposeReportSuggestion(Object.fromEntries(
        REPORT_MUTABLE_FIELDS.map((field) => [field, input[field]]),
      ))
      return { id: suggestion.id, name: suggestion.name, connectionId: suggestion.connectionId, chartType: suggestion.chartType }
    },
  }

  const listDashboardsTool = {
    name: 'db_list_dashboards',
    description: '列出「数据库工作台 → 看板」中已保存的看板，返回 id、名称、说明、主题、刷新间隔、时间范围、组件数量、引用的报表 id 与名称、涉及的数据连接和更新时间，不返回组件坐标与报表 SQL。推荐看板或检查是否已有相同报表组合前使用；需要看板完整布局时再用 db_get_dashboard。',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          dashboards: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                theme: { type: 'string' },
                refreshIntervalSec: { type: 'integer' },
                timeRange: { type: 'string' },
                widgetCount: { type: 'integer' },
                reportIds: { type: 'array', items: { type: 'string' } },
                reportNames: { type: 'array', items: { type: 'string' } },
                connectionNames: { type: 'array', items: { type: 'string' } },
                updatedAt: { type: 'string' },
              },
              required: ['id', 'name', 'description', 'theme', 'refreshIntervalSec', 'timeRange', 'widgetCount', 'reportIds', 'reportNames', 'connectionNames', 'updatedAt'],
            },
          },
        },
        required: ['dashboards'],
      },
      render: (_args, value) => {
        if (value.dashboards.length === 0) {
          return [textBlock('尚未保存任何看板。')]
        }
        return [textBlock(value.dashboards.map((dashboard) =>
          `${dashboard.id} | ${dashboard.name} | ${dashboard.theme} | range=${dashboard.timeRange} | widgets=${dashboard.widgetCount} | reports=${dashboard.reportNames.join('、') || '—'}${dashboard.connectionNames.length ? ` | conn=${dashboard.connectionNames.join('、')}` : ''}${dashboard.description ? ` | ${dashboard.description}` : ''}`).join('\n'))]
      },
    },
    async execute() {
      return service.listDashboardsForAgent()
    },
  }

  const getDashboardTool = {
    name: 'db_get_dashboard',
    description: '按看板 id 读取「数据库工作台」中一个看板的完整配置，包括名称、说明、主题、刷新间隔、时间范围和组件列表（每个组件的 reportId、坐标 x/y 与尺寸 w/h），并附带 reportId 到报表名称的映射。复用或调整已有看板前使用；可先用 db_list_dashboards 找到 id。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '由 db_list_dashboards 返回的看板 id。' },
      },
      required: ['id'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          theme: { type: 'string' },
          refreshIntervalSec: { type: 'integer' },
          timeRange: { type: 'string' },
          widgets: { type: 'array' },
          reportNames: { type: 'object' },
          updatedAt: { type: 'string' },
        },
        required: ['id', 'name', 'widgets'],
      },
      render: (_args, value) => renderStructured(value),
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      return service.getDashboardForAgent(input.id)
    },
  }

  const proposeDashboardTool = {
    name: PROPOSE_DASHBOARD_TOOL_NAME,
    description: '把一份看板方案提交到「数据库工作台 → 看板」页的「AI 推荐（待确认）」区域，用户可在页面里直接看到真实预览（每个组件运行对应报表的查询）并确认保存。参数：name、description（推荐理由）、theme、themePalette（可选）、refreshIntervalSec（可选）、timeRange（可选，1h / 6h / 24h / 7d / 30d，默认 24h）和 widgets（每项 { reportId, w, h, x?, y? }，reportId 必须引用已保存报表）。本工具只保存待确认推荐，不写入正式看板，也不代表用户已同意保存；推荐看板时对候选调用一次，再输出文字汇总。',
    parameters: {
      type: 'object',
      properties: { ...DASHBOARD_PARAMETER_PROPERTIES },
      required: ['name', 'widgets'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          theme: { type: 'string' },
          timeRange: { type: 'string' },
          widgetCount: { type: 'integer' },
        },
        required: ['id', 'name', 'theme', 'timeRange', 'widgetCount'],
      },
      render: (_args, value) => [textBlock(`已将看板推荐「${value.name}」（主题: ${value.theme}，组件: ${value.widgetCount} 个）提交到「数据库工作台 → 看板」的 AI 推荐（待确认）；用户可在看板页查看真实预览并确认保存。`)],
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const suggestion = await service.proposeDashboardSuggestion(dashboardFieldsFrom(input))
      return {
        id: suggestion.id,
        name: suggestion.name,
        theme: suggestion.theme,
        timeRange: suggestion.timeRange,
        widgetCount: Array.isArray(suggestion.widgets) ? suggestion.widgets.length : 0,
      }
    },
  }

  const saveDashboardTool = {
    name: 'db_save_dashboard',
    description: '把一份看板方案保存为「数据库工作台」中的正式看板。仅在用户明确确认要保存某份看板方案后调用；参数与 db_propose_dashboard 一致：name、description、theme、themePalette（可选）、refreshIntervalSec（可选）、timeRange（可选，1h / 6h / 24h / 7d / 30d，默认 24h）和 widgets（reportId 必须引用已保存报表；omit x/y 由服务端按网格自动排布）。未经用户确认不要调用。',
    parameters: {
      type: 'object',
      properties: { ...DASHBOARD_PARAMETER_PROPERTIES },
      required: ['name', 'widgets'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          theme: { type: 'string' },
          timeRange: { type: 'string' },
          widgetCount: { type: 'integer' },
        },
        required: ['id', 'name', 'theme', 'timeRange', 'widgetCount'],
      },
      render: (_args, value) => [textBlock(`已保存看板「${value.name}」（id: ${value.id}，主题: ${value.theme}，组件: ${value.widgetCount} 个）。它已出现在「数据库工作台 → 看板」中。`)],
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const saved = await service.saveDashboard(dashboardFieldsFrom(input))
      return {
        id: saved.id,
        name: saved.name,
        theme: saved.theme,
        timeRange: saved.timeRange,
        widgetCount: Array.isArray(saved.widgets) ? saved.widgets.length : 0,
      }
    },
  }

  return [
    listConnectionsTool, describeTool, queryTool, listReportsTool, getReportTool, saveReportTool, proposeReportTool,
    listDashboardsTool, getDashboardTool, proposeDashboardTool, saveDashboardTool,
  ]
}
