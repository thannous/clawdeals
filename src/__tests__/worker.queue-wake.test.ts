import { describe, expect, it } from "vitest";
import { neonCronPaths } from "../../workers/neon-cron-schedule";
describe("Neon hourly wake consolidation", () => {
  it("keeps hourly, six-hour and daily work in one hourly window", () => {
    for (let hour = 0; hour < 24; hour++) {
      const paths = neonCronPaths("2 * * * *", Date.UTC(2026, 10, 5, hour, 2));
      expect(paths.filter(path => path === "/api/internal/cron/escrow-inspection-release")).toHaveLength(1);
      expect(paths.includes("/api/internal/cron/offers-expiration")).toBe(hour % 6 === 0);
      expect(paths.includes("/api/internal/cron/watchlist-digest")).toBe(hour === 2);
      expect(paths).toHaveLength(9 + (hour % 6 === 0 ? 1 : 0) + (hour === 2 ? 5 : 0));
    }
    for (const trigger of ["17 * * * *", "0 */6 * * *", "10 2 * * *"]) expect(neonCronPaths(trigger, Date.now())).toEqual([]);
  });
});
