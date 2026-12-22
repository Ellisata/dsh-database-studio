# Security Policy

## Reporting a vulnerability

Please report security vulnerabilities privately through GitHub Security Advisories:

<https://github.com/Ellisata/dsh-database-studio/security/advisories/new>

Do **not** open a public issue for a vulnerability. You can expect an initial
response within a few days; please include the affected version, reproduction
steps, and the impact you believe it has.

## Scope

In scope:

- Credential or secret leakage: a database password/token or thing-model API
  key appearing in the SQLite state database, browser responses, RPC payloads,
  AI tool results, error messages, or logs instead of staying in the DSH
  credential store.
- Bypassing or weakening the read-only SQL guard: executing writes, multiple
  statements, `SELECT INTO`, or write statements inside `WITH` through
  `db_query`, report previews, saved reports, or dashboard widgets.
- Reading or mutating another connection's or thing-model source's credential
  through the pending-intent journal or reconciliation flow.
- Thing-model fetches escaping the configured base URL (for example redirects
  or `/`-prefixed paths jumping to another domain), JSONata scripts accessing
  the network, the file system, or the API key, or scripts running past the
  1.5-second worker timeout.
- Reading or writing files outside the intended data directory through
  `dataDir` handling or legacy migration.

Out of scope:

- The SQL guard is application-layer defense, not a database permission
  boundary. What a query can read is ultimately decided by the privileges of
  the configured database account; grant it least-privilege read-only access.
- Secrets or query data traveling over plain `http://` links chosen by the
  user (the form warns about this and asks for confirmation).
- Exposing the DSH Web host to untrusted networks; the plugin relies on DSH
  host authentication for its Connection RPC channel and does not implement an
  independent authentication layer.
- Vulnerabilities in DSH itself or in connected database servers — report those
  to their maintainers.

## Supported versions

Only the latest published release receives fixes.
