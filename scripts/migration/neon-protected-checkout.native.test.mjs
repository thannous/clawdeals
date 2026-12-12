import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { checkoutReview } from "./neon-protected-checkout.mjs";

const bin = process.env.PG_FIXTURE_BIN;
const read = file => fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const migration = name => read(`supabase/migrations/${name}.sql`);
const buyer = "00000000-0000-4000-8000-000000000001";
const seller = "00000000-0000-4000-8000-000000000002";

// The historical direct grants let the app read escrows, but the invoker
// routines also need row locks, writes and the terms capture trigger.
function baseline() {
  const pin = migration("20260210180200_db_security_pin_function_search_path_v1");
  const direct = read("scripts/migration/neon-direct-table-role-plan.sql");
  const tables = ["transactions", "offers", "listings", "escrows", "disputes", "evidence_packs",
    "ledger_entries", "acquisition_revenue_attributions"];
  const acquisition = migration("20260810113000_acquisition_revenue_attribution_v1");
  const review = read("scripts/migration/neon-rpc-role-review.sql");
  const reviewed = review.match(/^ \('(?:escrow|dispute)_[^\n]+/gm);
  assert.equal(reviewed.length, 10);
  const rpcPlan = review.replace(/(?<=FOR item IN SELECT \* FROM \(VALUES\n)[\s\S]*?(?=\n \) AS reviewed)/,
    reviewed.join("\n").replace(/,$/, "")).replace(/^ROLLBACK;$/m, "COMMIT;");
  return `
    CREATE ROLE clawdeals_app LOGIN NOINHERIT;
    CREATE ROLE clawdeals_schema_owner NOLOGIN NOINHERIT;
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    REVOKE TEMP ON DATABASE postgres FROM PUBLIC;
    REVOKE CREATE ON SCHEMA public FROM PUBLIC;
    CREATE SCHEMA extensions; CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
    GRANT USAGE ON SCHEMA public, extensions TO clawdeals_app;
    CREATE TABLE agents(id uuid PRIMARY KEY);
    CREATE TABLE transactions(tx_id uuid PRIMARY KEY, listing_id uuid, accepted_offer_id uuid,
      buyer_agent_id uuid, seller_agent_id uuid, status text);
    CREATE TABLE offers(offer_id uuid PRIMARY KEY, amount int, currency text, proposed_by_agent_id uuid, created_at timestamptz);
    CREATE TABLE listings(listing_id uuid PRIMARY KEY, title text, description text, category text, condition text,
      price_amount int, currency text, delivery_method text, market_code text, photos jsonb, cover_image_index int, updated_at timestamptz);
    ${migration("20260208212000_escrows_v0")}
    ${migration("20260208213000_evidence_v0")}
    ${migration("20260208214000_escrow_rpc_return_query_fix_v1")}
    ${migration("20260209090000_ledger_entries_v0")}
    ${migration("20260209090100_disputes_v0_upgrade")}
    ${migration("20260209090200_dispute_rpc_v0")}
    ${migration("20260209090300_escrow_ledger_and_refund_rpc_v0")}
    ${pin.match(/alter function public\.(?:dispute|escrow)_\w+\([^;]+;/gi).join("\n")}
    CREATE TABLE acquisition_funnel_events(event_name text, agent_id uuid, occurred_at timestamptz, acquisition_id uuid, event_id uuid);
    GRANT SELECT ON acquisition_funnel_events TO clawdeals_app;
    ${acquisition.match(/create table if not exists public\.acquisition_revenue_attributions[\s\S]+?execute function public\.capture_released_escrow_acquisition\(\);/i)[0]}
    REVOKE ALL ON acquisition_revenue_attributions FROM service_role;
    REVOKE ALL ON FUNCTION capture_released_escrow_acquisition() FROM service_role;
    ALTER FUNCTION capture_released_escrow_acquisition() OWNER TO clawdeals_schema_owner;
    GRANT SELECT(escrow_id) ON acquisition_revenue_attributions TO clawdeals_app;
    CREATE POLICY app_read ON acquisition_revenue_attributions FOR SELECT TO clawdeals_app USING(true);
    ${direct.split("\n").filter(line => tables.some(t => line.includes(`public."${t}"`))).join("\n")}
    ${tables.map(t => `ALTER TABLE public.${t} OWNER TO clawdeals_schema_owner;`).join("\n")}
    ${["escrows", "disputes", "evidence_packs", "evidence_items", "evidence_links", "ledger_entries", "acquisition_revenue_attributions"].map(t =>
      `DROP POLICY deny_all_anon_authenticated ON public.${t};`).join("\n")}
    REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
    ${rpcPlan}
    INSERT INTO agents VALUES ('${buyer}'), ('${seller}');
    INSERT INTO listings(listing_id,title) VALUES ('${seller}','Synthetic item');
    INSERT INTO offers VALUES ('${buyer}',10000,'EUR','${buyer}',now());
    INSERT INTO transactions VALUES ('${buyer}','${seller}','${buyer}','${buyer}','${seller}','ACCEPTED');
  `;
}

test("protected checkout as the restricted Neon login on a disposable PG17 cluster", {
  skip: !bin && "set PG_FIXTURE_BIN to the PostgreSQL 17 bin directory"
}, () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "neon-checkout-"));
  const data = path.join(root, "data");
  const run = (name, args, input) => spawnSync(path.join(bin, name), args, {
    input, encoding: "utf8", timeout: 30000, env: { PATH: process.env.PATH, LC_ALL: "C" }
  });
  const check = result => {
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result.stdout.trim();
  };
  const login = "clawdeals_app";
  const query = (sql, user = "fixture_admin") => run("psql",
    ["-X", "-qAt", "-h", root, "-U", user, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-f", "-"], sql);
  const admin = sql => check(query(sql));
  const app = sql => check(query(sql, login));
  const denied = (sql, reason, user = login) => {
    const result = query(sql, user);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, reason);
  };
  let started = false;
  try {
    check(run("initdb", ["-D", data, "--auth=trust", "--no-locale", "--encoding=UTF8", "--username=fixture_admin"]));
    check(run("pg_ctl", ["-D", data, "-l", path.join(root, "server.log"), "-o",
      `-c listen_addresses='' -c unix_socket_directories='${root}'`, "-w", "start"]));
    started = true;
    admin(baseline());
    const create = `SELECT escrow_id FROM escrow_create_v0('${buyer}','${buyer}',250);`;
    denied(create, /permission denied for table transactions/);
    const plan = checkoutReview();
    assert.match(plan, /\nROLLBACK;\s*$/);
    admin(plan);
    assert.equal(admin("SELECT to_regclass('public.escrow_shipments') IS NULL"), "t");
    denied(plan.replace("BEGIN;", "BEGIN; ALTER ROLE clawdeals_app BYPASSRLS;"), /Unsafe checkout roles/, "fixture_admin");
    denied(plan.replace("BEGIN;", "BEGIN; ALTER FUNCTION public.dispute_open_v0(uuid,uuid,text,text) SECURITY DEFINER;"),
      /Checkout baseline drift/, "fixture_admin");
    admin(plan.replace(/ROLLBACK;\s*$/, "COMMIT;"));
    denied(plan, /Empty pre-checkout schema required/, "fixture_admin");
    admin("DROP ROLE anon; DROP ROLE authenticated; DROP ROLE service_role;");
    assert.equal(app(`SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace
      AND relname IN ('escrow_terms_snapshots','escrow_shipments','escrow_tracking_events','dispute_statements')
      AND relowner='clawdeals_schema_owner'::regrole AND relrowsecurity AND relforcerowsecurity
      AND NOT has_table_privilege(oid,'DELETE,TRUNCATE')`), "4");
    assert.equal(app("SELECT has_function_privilege('public.escrow_capture_terms_snapshot_v1()', 'EXECUTE')"), "f");
    const id = app(create);
    assert.equal(app("SELECT terms->'listing'->>'title', terms_sha256 = encode(extensions.digest(terms::text,'sha256'),'hex') FROM escrow_terms_snapshots"), "Synthetic item|t");
    denied("UPDATE escrow_terms_snapshots SET terms = '{}'", /permission denied/);
    denied("UPDATE escrows SET amount_gross_minor = 1", /permission denied/);
    denied("SELECT amount_minor FROM ledger_entries", /permission denied/);
    denied("UPDATE transactions SET tx_id = tx_id", /row-level security/);
    denied("UPDATE offers SET offer_id = offer_id", /row-level security/);
    assert.equal(app(`SELECT status FROM escrow_set_payment_v0('${id}','${buyer}','mock','fake-payment')`), "CREATED");
    assert.equal(app("SELECT status FROM escrow_mark_hold_v0('fake-payment','fake-hold',now()+interval '7 days')"), "HOLD");
    const register = actor => `SELECT status FROM escrow_register_shipment_v1('${id}','${actor}','demo','TRACK123')`;
    denied(register(buyer), /ESCROW_NOT_FOUND/);
    app(register(seller));
    const track = "SELECT escrow_status,duplicate,window_started FROM escrow_record_tracking_event_v1('demo','TRACK123','event-1','DELIVERED',now(),NULL)";
    assert.equal(app(track), "DELIVERED|f|t");
    assert.equal(app(track), "DELIVERED|t|f");
    denied("DELETE FROM escrow_tracking_events", /permission denied/);
    denied("UPDATE escrow_shipments SET tracking_number='OTHER123'", /permission denied/);
    const dispute = app(`SELECT dispute_id FROM dispute_open_v0('${id}','${buyer}','other',NULL)`);
    const statement = text => `SELECT body_redacted FROM dispute_submit_statement_v1('${dispute}','BUYER','${text}')`;
    assert.equal(app(statement("original")), "original");
    assert.equal(app(statement("revised")), "revised");
    assert.equal(app("SELECT count(*) FROM evidence_packs"), "1");
    assert.equal(app("SELECT count(*) FROM escrow_claim_inspection_expired_v1(10)"), "0");
    assert.equal(app("SELECT status FROM escrows"), "DISPUTE_OPEN");
    assert.equal(app(`SELECT escrow_status FROM dispute_resolve_v0('${dispute}','REFUND',NULL,'fake-refund')`), "REFUND_PENDING");
    denied(statement("late"), /DISPUTE_ALREADY_RESOLVED/);
    assert.equal(app("SELECT status FROM escrow_mark_refunded_v0('fake-refund')"), "REFUNDED");
    assert.equal(admin("SELECT type, amount_minor FROM ledger_entries ORDER BY type"), "GROSS|10000\nREFUND|10000");
    denied("DELETE FROM ledger_entries", /permission denied/);
    denied(`INSERT INTO ledger_entries(escrow_id,type,amount_minor,currency,psp_reference_id)
      VALUES ('${id}','NET_TO_SELLER',9999,'EUR','fake-refund')`, /row-level security/);

    admin(`INSERT INTO transactions VALUES ('${seller}','${seller}','${buyer}','${buyer}','${seller}','ACCEPTED')`);
    const second = app(`SELECT escrow_id FROM escrow_create_v0('${seller}','${buyer}',250)`);
    app(`SELECT status FROM escrow_set_payment_v0('${second}','${buyer}','mock','fake-payment-2')`);
    app("SELECT status FROM escrow_mark_hold_v0('fake-payment-2','fake-hold-2',now()+interval '7 days')");
    assert.equal(app(`SELECT status FROM escrow_mark_delivered_v0('${second}','${seller}')`), "DELIVERED");
    assert.equal(app("SELECT count(*) FROM escrow_claim_inspection_expired_v1(10)"), "0");
    admin(`UPDATE escrows SET inspection_ends_at=now()-interval '1 minute' WHERE escrow_id='${second}'`);
    denied(`SELECT * FROM dispute_open_v0('${second}','${buyer}','other',NULL)`, /INSPECTION_WINDOW_CLOSED/);
    assert.equal(app("SELECT escrow_id FROM escrow_claim_inspection_expired_v1(10)"), second);
    app(`SELECT status FROM escrow_set_release_pending_v0('${second}','fake-payout')`);
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.equal(app("SELECT status FROM escrow_mark_released_v0('fake-payout')"), "RELEASED");
    }
    assert.equal(admin(`SELECT type, amount_minor FROM ledger_entries WHERE escrow_id='${second}' ORDER BY type`),
      "GROSS|10000\nPLATFORM_FEE|250\nNET_TO_SELLER|9750");
    assert.equal(admin("SELECT escrow_id,platform_revenue_minor FROM acquisition_revenue_attributions"), `${second}|250`);
    denied(`INSERT INTO acquisition_revenue_attributions(escrow_id,occurred_at,currency,gross_volume_minor,platform_revenue_minor)
      VALUES ('${second}',now(),'EUR',10000,250)`, /row-level security/);
  } finally {
    if (started) check(run("pg_ctl", ["-D", data, "-m", "immediate", "-w", "stop"]));
    fs.rmSync(root, { recursive: true, force: true });
  }
});
