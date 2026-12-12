# Local sandbox fixtures

Start an [isolated local stack](local-supabase-development.md) and supply its
credentials with an isolated Redis fixture. Run `npm run dev:sandbox`. Use
`WEBMCP_JUDGE_AGENT_ID` only on an isolated judge host. The remote judge
bootstrap targeted retired staging.

[WebMCP integration tests](../e2e/integration/sandbox-ebike-fixtures.spec.ts)
show how to create a sandbox agent and seed its fixtures.
`POST /api/v1/sandbox/reset` deletes and reseeds that agent's data.
Keep this suite on synthetic local services even when testing a production
build. The [disposable production opt-in](release-environments.md) never grants
access to sandbox resets.
