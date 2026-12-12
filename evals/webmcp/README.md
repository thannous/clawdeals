# WebMCP browser qualification

Start the local playground with `NEXT_PUBLIC_WEBMCP_ENABLED=1 npm run dev`
and open `/dev/webmcp`. Use a synthetic key and [local fixtures](../../docs/sandbox-getting-started.md)
for write checks. Verify denial first, then approve and inspect the resulting request.

Record the browser, version and revision when checking native support.
Playwright injects the browser interface. The [reference planner](../../scripts/evaluate-webmcp-selection.mjs)
is deterministic. Neither establishes native tool selection by a model.
