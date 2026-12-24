/**
 * Browser-safe engine capabilities shared by connection validation and UI.
 * Runtime query/describe/test implementations live in lib/adapters.js.
 */
export const ENGINE_SPECS = Object.freeze({
  tdengine: Object.freeze({
    kind: 'tdengine',
    label: 'TDengine',
    // Database-level connection: super tables are picked per query/advisor run.
    requiresSuperTable: false,
    optionalSuperTable: true,
    requiresUsername: true,
    secretField: 'password',
    trimSecret: false,
    endpointPath: /\/rest\/sql(?:\/[^/]*)?$/i,
  }),
  influxdb3: Object.freeze({
    kind: 'influxdb3',
    label: 'InfluxDB 3',
    requiresSuperTable: false,
    optionalSuperTable: false,
    requiresUsername: false,
    secretField: 'token',
    trimSecret: true,
    endpointPath: /\/api\/v3\/query_sql$/i,
  }),
})

export const ENGINE_KINDS = Object.freeze(Object.keys(ENGINE_SPECS))

export function engineSpec(kind) {
  return ENGINE_SPECS[kind] || null
}
