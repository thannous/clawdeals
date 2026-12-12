# Alert triage

Inspect [alert thresholds](../../src/server/observability/alerts.ts) and actual
[scheduled invocations](../hosting-cloudflare-vercel.md#scheduled-jobs).
A skipped or low-volume window cannot establish health. Check traffic quality,
including synthetic development traffic, before estimating user impact.

## Diagnose and recover

1. Confirm the affected deployment/configuration, window, volume and user impact.
   Check the scheduled invocation itself and retained logs.
2. For write failures or 5xx, group audit events by route and inspect Supabase,
   Redis, idempotency and relevant upstream dependencies. Separate policy denials
   from server errors before changing anything.
3. For 429, identify the route and caller in private operational records. Check
   client retry/backoff and capacity. Do not raise limits to hide a runaway client.
4. For queue alerts check consumer execution, oldest item age and pending
   approvals in the authorized console. Preserve queued work.
5. Mitigate within the approved scope, checking database compatibility before
   an app rollback. Verify the affected journey and subsequent queue/alert
   readings. Record cause, interval, source/deployment and useful evidence.

## Engineering targets

Establish a representative baseline before using these goals as release criteria.

| Journey | Target and measurement |
| --- | --- |
| Deal creation | ≥99% success, successful-request p95 ≤1,000 ms over 30 days. |
| Listing / offer creation | ≥99% success, successful-request p95 ≤1,200 ms over 30 days. |
| Human approval resolution | p95 ≤4 hours. ≥95% of resolved approvals within 4 hours over 30 days. Also inspect pending age. |
| SSE, observational | Over 7 days, Redis errors and dropped payloads each <0.1% of publish attempts. Gaps <1% of connections. Requires retained, queryable logs. |

API latency uses `audit_logs.request.duration_ms` for status 200–399. Exclude
missing durations. Approval timing uses `created_at` and `resolved_at`.
For SSE inspect `sse.redis_error`, `sse.payload_dropped`, `sse.gap`
and connection/replay logs. The cron does not calculate all these targets.
No-data or missing telemetry must remain explicit.
