# Browser fixtures

Use [target selection](release-environments.md) first. Even a localhost app can
use a remote database. Discover journeys with `npm run test:testerarmy:list`.
On Windows invoke `node e2e/testerarmy/run.mjs list` or `run` directly to avoid
POSIX variable assignments. Choose a matching preinstalled browser.
Set `E2E_BASE_URL` to attach to a running app. A local development server
needs matching app and public API origins.

[Runner configuration](../e2e.config.ts) · [Historical assertions](testerarmy-parity.json) · [Playwright integration](../playwright.config.ts)

## Smartphone and schema checks

For connected comparison or passport missions, choose one of
`TESTERARMY_COMPARISON_LIVE=1` or `TESTERARMY_PASSPORT_MISSIONS_LIVE=1`.
Run `npm run test:testerarmy` with local Redis or the configured REST simulator,
a loopback app and [local Supabase](local-supabase-development.md). Missions need
local `CRON_SECRET`, `OWNER_SESSION_SECRET` and `OWNER_SESSION_COOKIE_SECURE=false`
over HTTP. The default passport editor and recovery cases intercept requests.

To check the [sitemap and JSON-LD](../e2e/testerarmy/structured-data.e2e.ts)
without a database, override remote defaults. Browse pages may be empty.

```sh
SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
SUPABASE_SERVICE_ROLE_KEY=placeholder NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder \
UPSTASH_REDIS_REST_URL=http://127.0.0.1:4413 UPSTASH_REDIS_REST_TOKEN=placeholder \
API_BASE_URL=http://localhost:4318 SITE_URL=https://clawdeals.com TESTERARMY_AI=0 \
  npm run test:testerarmy -- e2e/testerarmy/structured-data.e2e.ts
```

## Verify the real first purchase mission

For `npm run test:mission` provide matching browser/API origins, both Supabase
URLs, public anon and server-only service role keys and working Redis.
The wrapper owns synthetic passwords. Never export them. To emulate Redis, run
`scripts/mock-upstash-redis-rest.mjs` on port 4413, configure **both** app and
runner with its URL/token and label the result `TESTERARMY_REDIS_FIXTURE=local-mock`.
That label alone does not start the simulator. The intercepted
`npm run test:mission:client` suite cannot demonstrate persistence or native WebMCP.

## Verify a complete buyer–seller transaction

Use the same prerequisites for `npm run test:commerce`. Confirm that owned
synthetic users, notifications and listings are isolated. The pre-publication
check for someone else's matching watchlist is a snapshot and cannot prevent a
race. Stop if real contacts, payments or third-party messages could result.
Keep cleanup failures alongside the original failure. The deployed commerce
wrapper needs authorized remote Redis credentials and a separate local invocation
with the [project-scoped opt-in](release-environments.md).

## Check the deployed public surfaces

```sh
TESTERARMY_PRODUCTION_PUBLIC=1 TESTERARMY_AI=0 \
E2E_BASE_URL=https://app.clawdeals.com \
CLAWDEALS_ALLOW_DISPOSABLE_PRODUCTION_TESTS=gztfmpuqtpvncdcuhqxy \
PARITY_OUTPUT=.e2e/validation/production-public-UNIQUE \
  npm run test:testerarmy
```

This checks deployed public reads. Test authenticated changes separately.

## Console checks

Use a real allowlisted session with synthetic data. Check for contact leaks
in the DOM and exports as well as visible text. Compare pagination, filters,
CSV scope and recorded audit events with the affected records. Include expired
sessions, cross-owner denial and duplicate approval attempts.
[Intercepted cases](../e2e/testerarmy/historical/) cannot establish API authorization.

## Verify the SDK and MCP journey

Use Java 17+, Python ≥3.10, local Redis and an isolated app. For the approved
disposable dataset, set `API_KEY_NAMESPACE=cd_live`, Supabase URL and service
role, audit HMAC, local idempotency/cron secrets, localhost public/API URLs and
`OWNER_LOGIN_EMAIL_PROVIDER=none` privately. Configure the local Redis fixture
at `http://127.0.0.1:4413` with its local-only test token.

```sh
npm run sdk:generate
npm --prefix sdk/typescript run build
python3 -m venv outputs/sdk-python
outputs/sdk-python/bin/python -m pip install -e './sdk/python[dev]'

CLAWDEALS_ALLOW_DISPOSABLE_PRODUCTION_TESTS=gztfmpuqtpvncdcuhqxy \
CLAWDEALS_TEST_PYTHON="$PWD/outputs/sdk-python/bin/python" \
E2E_USE_LOCAL_UPSTASH_MOCK=1 WATCHPACK_POLLING=true \
PLAYWRIGHT_HTML_OPEN=never E2E_DEV_PORT=4331 \
API_BASE_URL=http://localhost:4331 \
  npx playwright test e2e/integration/sdk-mcp-journey.spec.ts \
    --project=integration --workers=1 --trace=on --reporter=html,line
```

Teardown retains diagnostic business and audit rows. Protect the trace and
verified-records attachment.

## Reports and public artifact bundles

Retain one result with the exact command, target, prerequisites, source,
primary failure and useful trace. Mark cached or interrupted runs accurately.
Mission, commerce, AI, session, credential and private feedback artifacts stay
private. Even failed password attempts may capture a screen. For authorized
public exports use the [bundler](../e2e/testerarmy/bundle.mjs) and verify
every indexed part after restoring the recorded paths.

For browser model work use a separately authorized image/tool provider and
budget. ChatGPT requires its own `npx e2e login openai`. Use `--no-cache` to
distinguish live runs from replays. Exploration receipts do not qualify a
release. On a runner upgrade qualify its evidence layout with a real report.
