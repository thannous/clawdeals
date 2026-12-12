# Choosing a test target

Check the **backend**, even for localhost. The hosted staging project and
`sandbox.clawdeals.com` were retired in September 2026. Choose
[local Supabase](local-supabase-development.md) for [sandbox fixtures](sandbox-getting-started.md).

While the owner confirms this ClawDeals production project has only disposable
fictitious data, relevant tests may create, modify and delete test records there.
Revisit this before real data or users arrive. Real payments, messages to others,
bulk cleanup, migration exports, permissions and infrastructure changes require
separate scope.

For compatible local Playwright, TesterArmy and smoke fixtures, set
`CLAWDEALS_ALLOW_DISPOSABLE_PRODUCTION_TESTS=gztfmpuqtpvncdcuhqxy` only on
the selected command. Never set it on Vercel or relabel production as sandbox.
[Target guard](../scripts/lib/assert-non-prod-target.mjs) · [Smoke prerequisites](../scripts/smoke-api.mjs)

`E2E_BASE_URL` and `API_BASE_URL` take the app origin. The REST client parameter
`CLAWDEALS_API_BASE` includes `/api`. Check the actual server and public
Supabase URLs and credential scope privately. Keep service keys server-side
and leave `AUTH_ALLOW_LEGACY_IDENTITY_HEADERS` unset on hosted deployments.

[Browser fixtures](testerarmy-e2e.md) · [Release decisions](release-staging-to-prod.md)
