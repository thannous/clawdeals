import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { parseConfigFileTextToJson } from "typescript";
import { reportLayout } from "../e2e/testerarmy/manifest.mjs";
import { CRON_JOBS, neonCronPaths } from "../workers/neon-cron-schedule.ts";

// Local browser journeys can't exercise provider configuration or see jobs
// silently lost when a route, trigger or one of the two schedulers changes.
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const { packages } = JSON.parse(read("package-lock.json"));
const vercel = JSON.parse(read("vercel.json"));
const { config: worker, error } = parseConfigFileTextToJson("wrangler.jsonc", read("wrangler.jsonc"));
assert.equal(error, undefined);

test("publishing stays manual, with the locale-aware app in Dublin", () => {
  assert.equal(vercel.git.deploymentEnabled, false);
  assert.deepEqual(vercel.regions, ["dub1"]);
  assert.equal(vercel.build.env.NEXT_ENABLE_ADAPTER, "0");
  assert.equal(vercel.build.env.NEXT_EXPERIMENTAL_DEFER_DEFAULT_LOCALE_REWRITE, "1");
  for (const vars of [vercel.env, vercel.build.env, worker.vars]) {
    for (const key of ["AUTH_ALLOW_LEGACY_IDENTITY_HEADERS", "CRON_SECRET"]) {
      assert.ok(!Object.hasOwn(vars ?? {}, key), `Remove ${key} from tracked hosting configuration`);
    }
  }
});

test("the public Worker proxies to the app without recursing or exposing MCP", () => {
  assert.equal(worker.main, "workers/edge-router.ts");
  assert.equal(worker.vars.REMOTE_MCP_ENABLED, "false");
  assert.equal(worker.vars.MARKETING_HOST, "clawdeals.com");
  for (const origin of [worker.vars.APP_ORIGIN, worker.vars.MARKETING_ORIGIN]) {
    assert.equal(origin, "https://app.clawdeals.com");
  }
  assert.deepEqual(worker.routes.map(({ pattern }) => pattern).sort(), ["clawdeals.com", "www.clawdeals.com/*"]);
});

test("each cron route has exactly one scheduler, including after a Neon cutover", () => {
  assert.deepEqual([...worker.triggers.crons].sort(), Object.keys(CRON_JOBS).sort());
  assert.deepEqual(vercel.crons, [{ path: "/api/internal/cron/trustscore-recalc", schedule: "0 3 * * *" }]);
  const routes = readdirSync(new URL("../src/pages/api/internal/cron/", import.meta.url), { recursive: true })
    .filter((name) => /\.[jt]sx?$/.test(name))
    .map((name) => `/api/internal/cron/${name.replaceAll("\\", "/").replace(/\.[jt]sx?$/, "")}`)
    .sort();
  const jobs = Object.values(CRON_JOBS).flat();
  assert.deepEqual([...jobs, ...vercel.crons.map(({ path }) => path)].sort(), routes);

  // The Neon profile bundles jobs at minute 2. Compare multiplicities over
  // a UTC day to catch both missing calls and doubled queue recovery.
  for (let hour = 0; hour < 24; hour++) {
    const expected = [...CRON_JOBS["2 * * * *"], ...CRON_JOBS["17 * * * *"]];
    if (hour % 6 === 0) expected.push(...CRON_JOBS["0 */6 * * *"]);
    if (hour === 2) expected.push(...CRON_JOBS["10 2 * * *"]);
    const actual = neonCronPaths("2 * * * *", Date.UTC(2026, 0, 1, hour, 2));
    assert.deepEqual([...actual].sort(), expected.sort(), `Neon wake at ${hour}:02 UTC`);
  }
});

test("Node declarations match the pinned runtime major", () => {
  const major = read(".nvmrc").trim().split(".")[0];
  const types = packages["node_modules/@types/node"];
  assert.equal(types.version.split(".")[0], major);
});

test("TesterArmy and Playwright share a browser build and the runner can export evidence", () => {
  const core = packages["node_modules/playwright-core"].version;
  for (const path of ["@e2e-dev/web", "playwright"]) {
    assert.equal(packages[`node_modules/${path}`].dependencies["playwright-core"], core, path);
  }
  assert.equal(packages["node_modules/@playwright/test"].dependencies.playwright, packages["node_modules/playwright"].version);
  reportLayout({ name: "e2e", version: packages["node_modules/e2e"].version });
});
