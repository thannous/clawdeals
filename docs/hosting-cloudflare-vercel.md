# Hosting and recovery

[Release procedure](release-staging-to-prod.md) · [Test targets](release-environments.md)

## Regional alignment

Use one European stack for France, Great Britain and Spain. Confirm actual provider
regions and DNS before changes. With Supabase in Ireland, keep the app and Redis
primary nearby. For a different EU primary, review the nearest supported regions
before moving data. A non-EU primary needs a separate migration decision.

Point `app.clawdeals.com` directly at Vercel's domain target in Cloudflare DNS.
Keep it DNS-only until long-lived SSE has been verified through the proxy.
The marketing zone uses the [edge router](../workers/edge-router.ts). Check
[tracked deployment settings](../scripts/ops-hosting.test.mjs) separately from the live services.

## Scheduled jobs

Keep the existing `CRON_SECRET` synchronized through approved provider secret
stores. New access or transmission needs authorization. Verify actual scheduler
runs, oldest queued work and missed-wake recovery. Check measured usage against
provider allowances before changing frequency. Paid changes need explicit approval.

## After a release

- Verify the app deployment SHA and check real GETs to apex, www, app and locale
  roots with and without a language cookie. Local
  [host tests](../scripts/host-routing.production.test.mjs) miss CDN rewrites.
  The Vercel adapter previously inserted `/en` before Proxy and hid language preferences.
- Check app links for loops and API calls for unintended cross-origin redirects.
  Verify actual SSE and regional FR/GB/ES matching if affected.
- Run `npm run verify:static-chunks -- --base https://clawdeals.com --repeat 5 --interval-ms 30000`.
  TI-495 traced browser-only 503s with `cf-speculation-refused` to Cloudflare
  Speed Brain refusing prefetch before the Worker. Confirm the prefetch probe,
  review the zone setting and recheck after an authorized change. For other
  persistent 503s inspect origin logs and cache state before any purge.
