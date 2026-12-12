import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { defaultNotificationSettings, NOTIFICATION_EVENT_TYPES } from "../../shared/notification-settings";

// Preference saves can succeed while the SQL scheduler silently suspends an
// event type. Exercise the effective functions without enabling external wakes.
describe("notification preferences and PostgreSQL queue eligibility", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec("create schema private");
    const migrations = new URL("../../../supabase/migrations/", import.meta.url);
    for (const file of readdirSync(migrations).filter((entry) => entry.endsWith(".sql")).sort()) {
      const sql = readFileSync(new URL(file, migrations), "utf8");
      const changes = sql.matchAll(/^\s*(?:create(?:\s+or\s+replace)?|drop)\s+function\s+(?:if\s+exists\s+)?private\.notification_(?:schedule_preferences|event_enabled)_v1\s*\(/gim);
      for (const change of changes) {
        const definition = sql.slice(change.index).match(/^(?:\s*drop[^;]*;|[\s\S]*?\bas\s+(\$\w*\$)[\s\S]*?\1[^;]*;)/i);
        if (!definition) throw new Error("Cannot load notification scheduler from " + file);
        await db.exec(definition[0]);
      }
    }
  }, 30_000);

  afterAll(async () => { await db?.close(); });

  it("uses the same defaults and never persists channel identities or messages in a schedule", async () => {
    const { rows } = await db.query("select private.notification_schedule_preferences_v1($1::jsonb) as prefs", [
      JSON.stringify({ channel_identity_id: "private", email: "private@example.test", payload: "private" })
    ]);
    expect(rows).toEqual([{
      prefs: { ...defaultNotificationSettings(), last_daily_digest_at: null, last_hourly_digest_at: null }
    }]);
  });

  it.each(NOTIFICATION_EVENT_TYPES)("only schedules %s when selected", async (event) => {
    const { rows } = await db.query(
      "select private.notification_event_enabled_v1(private.notification_schedule_preferences_v1($1::jsonb), $2) as selected, " +
      "private.notification_event_enabled_v1(private.notification_schedule_preferences_v1($3::jsonb), $2) as disabled",
      [JSON.stringify({ event_types: [event] }), event, JSON.stringify({ event_types: [] })]
    );
    expect(rows[0]).toEqual({ selected: true, disabled: false });
  });

  it("keeps an unknown event suspended even when a preference row requests it", async () => {
    const { rows } = await db.query(
      "select private.notification_event_enabled_v1(private.notification_schedule_preferences_v1($1::jsonb), $2) as enabled",
      [JSON.stringify({ event_types: ["unknown_event"] }), "unknown_event"]
    );
    expect(rows).toEqual([{ enabled: false }]);
  });
});
