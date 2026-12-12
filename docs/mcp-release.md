# Publish clawdeals-mcp

Get thanh’s approval for the specific npm release. Confirm the
[package version](../packages/clawdeals-mcp/package.json) is unused and the
release commit has merged into `main`.

Check both external controls before dispatching the [workflow](../.github/workflows/mcp-release.yml).

- Restrict the GitHub `release` environment to `main`. A different branch can
  supply its own workflow file and bypass a job condition.
- Bind the npm trusted publisher to `thannous/clawdeals`, `mcp-release.yml`,
  environment `release`, and the publish action. Keep long-lived write tokens out.

Run the workflow manually on `main` with the package version as input.
Check the run and confirm the result with `npm view clawdeals-mcp version`.
On authentication failure, check the exact publisher fields and OIDC permissions.
Check repository visibility before enabling provenance. Prefer a new patch
release over deleting an existing version.
