import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Keep the source DDL, triggers and RPC bodies byte-for-byte (LF) and retire
// their provider ACLs in the same transaction, before dropping fixture roles.
export function checkoutReview() {
  const file = new URL("../../supabase/migrations/20261119010000_protected_checkout_v1.sql", import.meta.url);
  const source = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  if (createHash("sha256").update(source).digest("hex") !== "7c43a8012dec480b60a82f95744796bc6ee7915536983dd70a7fc27db0c87430") {
    throw new Error("Protected checkout migration changed. Review the schema and permissions again.");
  }
  const plan = readFileSync(new URL("./neon-protected-checkout-role-plan.sql", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const parts = plan.split("-- INSERT REVIEWED CHECKOUT MIGRATION HERE");
  if (parts.length !== 2 || !/\nROLLBACK;\s*$/.test(plan)) throw new Error("Invalid checkout review template");
  return parts.join(source);
}
