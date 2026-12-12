# Queue recovery

The [dispatch checks](../scripts/verify-queue-event-dispatch.mjs) and
[scheduling checks](../scripts/verify-notification-schedule.mjs) simulate
transport locally. A crash between delivery and acknowledgment can still cause
a duplicate. Reconcile delivery with the provider before retrying.

## Activation and rollback

For an approved Supabase rollout, apply the
[dispatch migration](../supabase/migrations/20260928210921_queue_event_dispatch.sql)
and [schedule migration](../supabase/migrations/20260928220905_notification_eligibility_schedule.sql)
before deploying consumers. Set a dedicated Vercel `QUEUE_DISPATCH_SECRET`
of at least 32 characters, separate from cron credentials. Deploy the handlers,
then use the service-role `configure_queue_dispatch_v1` RPC to match Vault to
Vercel. Rotate in the same order. Preserve pending rows during the switch.

To revert, restore the fifteen-minute Cloudflare fallback and disable the Vault
entry `clawdeals_queue_dispatch_secret` through the privileged administration
channel. Once wakes stop, restore compatible application code before considering
a schema rollback.

## Hosted checks

- Inspect jobs, counts, `private.queue_dispatch_state.last_request_id` and
  `net._http_response` status. Keep request headers, payloads and Vault data
  out of logs.
- Verify live grants independently. The [best-effort revocation](../supabase/migrations/20260928211927_restrict_queue_transport_access.sql)
  previously left inherited grants on managed objects. Keep `net` out of the
  Data API allowlist and verify client roles have no direct login or transport
  access via views or definer functions. Reinstalling the extension can destroy
  its queue and response history.
- Use a verified sending domain for `EMAIL_FROM`. A malformed sender previously
  caused Resend HTTP 422. Configuration changes require a new deployment.
  If unchanged source trips the Vercel ignore step, clear **Use project's Ignore
  Build Step** for that authorized redeployment only. Verify the canonical
  deployment, queue result and receipt on the approved test account.
