// Every internal cron endpoint must be reachable from a scheduler; this worker is
// the only always-on one. Trigger expressions must match wrangler.jsonc `triggers.crons`.
// The daily full trustscore sweep stays on Vercel cron (vercel.json, 03:00 UTC).
export const OFFER_EXPIRATION_CRON = "0 */6 * * *";

export const CRON_JOBS: Record<string, readonly string[]> = {
  // Sweep expired offers every six hours; acceptance checks expires_at in SQL.
  [OFFER_EXPIRATION_CRON]: [
    "/api/internal/cron/offers-expiration"
  ],
  // Hourly fallback; database events wake consumers and recover pending work.
  "2 * * * *": [
    "/api/internal/cron/watchlist-match-queue",
    "/api/internal/cron/watchlist-backfill-queue",
    "/api/internal/cron/notifications-dispatch",
    "/api/internal/cron/trustscore-recalc-queue"
  ],
  // Hourly lifecycle + monitoring.
  "17 * * * *": [
    "/api/internal/cron/deals-lifecycle",
    "/api/internal/cron/transactions-auto-close",
    "/api/internal/cron/escrow-inspection-release",
    "/api/internal/cron/risk-rules",
    "/api/internal/cron/observability-alerts"
  ],
  // Daily digest + retention, before the 03:00 UTC Vercel trustscore sweep.
  "10 2 * * *": [
    "/api/internal/cron/watchlist-digest",
    "/api/internal/cron/audit-retention",
    "/api/internal/cron/reports-retention",
    "/api/internal/cron/idempotency-retention",
    "/api/internal/cron/partition-maintenance"
  ]
};

/** All Neon database-backed maintenance shares one hourly wake window. */
export function neonCronPaths(cron: string, scheduledTime: number): readonly string[] {
  if (cron !== "2 * * * *") return [];
  const date = new Date(scheduledTime);
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid scheduler timestamp");
  const paths = [...CRON_JOBS[cron], ...CRON_JOBS["17 * * * *"]];
  if (date.getUTCHours() % 6 === 0) paths.push(...CRON_JOBS[OFFER_EXPIRATION_CRON]);
  if (date.getUTCHours() === 2) paths.push(...CRON_JOBS["10 2 * * *"]);
  return paths;
}
