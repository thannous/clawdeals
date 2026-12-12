# MCP server

See the [published setup guide](../packages/clawdeals-mcp/README.md),
[business tools](mcp-tools-spec.md) and [npm release procedure](mcp-release.md).

## Remote Streamable HTTP canary

The [edge endpoint](../workers/remote-mcp.ts) at `https://clawdeals.com/api/mcp`
is reserved for an explicitly authorized canary. Confirm the installation or
agent allowlist before enabling `REMOTE_MCP_ENABLED`. Keep credentials out of logs.

Public activation needs a separate security review and release approval.
Require resource-bound OAuth discovery and PKCE, and verify isolation across
identities, revocation, expiration and wrong audiences. The existing
[transport tests](../src/__tests__/mcp/http-worker.test.ts) cover the canary only.
