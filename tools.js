/**
 * Agent-facing tool catalog: connection listing, schema description, read-only
 * query execution, and report saving. Tool definitions validate input shapes
 * and delegate to the same StudioService the browser RPC uses, so validation,
 * storage and secret handling have one implementation.
 */

import { REPORT_MUTABLE_FIELDS } from './lib/report-model.js'
import { CHART_TYPES } from './shared/chart-types.js'

function textBlock(text) {
  return { type: 'text', text }
}

function renderStructured(value) {
  const text = JSON.stringify(value, null, 2)
  if (text.length <= 24000) return [textBlock(text)]
  return [textBlock(`${text.slice(0, 24000)}\n… [输出过长而截断；请缩小 maxRows 或改用聚合查询]`)]
}

export function createTools(service) {
  const listConnectionsTool = {
    name: 'db_list_connections',
    description: '列出已在「数据库工作台」配置的时序数据库连接。返回 connectionId、名称、引擎（tdengine / influxdb3）、数据库名称和 TDengine 超级表名称，不返回密码或 Token。查询数据前先调用它取得 connectionId。',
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
    description: '查看时序库表结构。TDengine 连接返回已配置超级表的字段与类型；InfluxDB 3 连接不传 table 时列出 iox 用户表，传 table 时返回该表的字段与类型。写 SQL 前先用它确认字段名。',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '由 db_list_connections 返回的连接 id。' },
        table: { type: 'string', description: 'InfluxDB 3 的表名；TDengine 可省略（仅配置的超级表）。' },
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
    description: '对已配置的时序数据库执行一条只读 SQL 并返回列名、行数组、行数和耗时。一次仅允许 SELECT / WITH / SHOW / DESCRIBE 等只读语句，禁止写入和管理语句。TDengine 查询必须引用该连接配置的超级表；InfluxDB 3 使用 DataFusion SQL。请优先使用聚合、时间窗口和 LIMIT，默认只返回 100 行，最多 200 行。做图时让结果包含时间桶列和数值列；成功的查询可以用 db_save_report 保存为可拖拽的报表。',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '由 db_list_connections 返回的连接 id。' },
        sql: { type: 'string', description: '单条只读 SQL。先通过 db_describe 确认字段，且不要包含多条语句。' },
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
    description: '把一条已通过 db_query 验证的只读查询保存为「数据库工作台」中的报表，之后用户可在看板编辑模式里把它拖入看板。支持 line、area、bar、combo（首系列柱状、其余折线）、stackedBar、stackedArea、scatter、heatmap、histogram、dualCombo（首系列左轴柱状、其余右轴折线）、stat、gauge、tank、pie、donut、sparkline、alarmList、stateTimeline、table 图表类型。xField 通常是时间/分类列，yFields 是数值列名数组，均指 SQL 结果列名；省略时由界面自动推断。scatter 的 xField 与 yFields 都应选数值列；heatmap 用 xField 作列、seriesField 作行分类、yFields 首个数值列作颜色值；histogram 用 yFields 首个数值列和 histogramBins 分箱；alarmList 可用 severityField/messageField 映射级别和内容；stateTimeline 用 stateField 映射状态。gauge 和 tank 可用 gaugeMin/gaugeMax/gaugeWarn/gaugeDanger/unit 定义量程阈值和单位；pie/donut 用 xField 分类、yFields 首个数值列计算占比，sparkline 用 xField 和 yFields 首个数值列展示迷你趋势。仅在用户希望保存或做成图表/报表时调用。',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: '数据连接 id。' },
        name: { type: 'string', description: '用户可读的报表名称。' },
        description: { type: 'string', description: '可选：一句话说明报表展示什么。' },
        sql: { type: 'string', description: '已通过 db_query 验证的只读 SQL。' },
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

  return [listConnectionsTool, describeTool, queryTool, listReportsTool, getReportTool, saveReportTool]
}
