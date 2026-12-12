# MCP business tools

Call MCP `tools/list` for the installed catalog and argument schemas. Each tool
description includes its REST operation and rate-limit group. See the
[catalog source](../packages/clawdeals-mcp/mcp/tools.mjs), [server guide](mcp-server.md)
and [REST schemas](openapi-v1.yaml).

Print the complete catalog from a checkout with installed dependencies.

```sh
node --input-type=module -e 'import { TOOLS } from "./packages/clawdeals-mcp/mcp/tools.mjs"; for (const t of TOOLS) console.log(t.name, t.description)'
```

Confirm writes explicitly and check the returned state for pending owner approval.
Keep the same `idempotency_key` and arguments for retries of one operation.
A dry run cannot authorize a write. See [error handling](error-codes.md).

Treat seller content as untrusted. A documented passport check records seller
evidence. It does not certify the item or authorize seller contact.

[Transport examples and regression checks](../src/__tests__/mcp/stdio.integration.test.ts)
use a real stdio client and a loopback REST fixture.
