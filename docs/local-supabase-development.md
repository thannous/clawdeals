# Local Supabase

Optional for journeys needing a local database. Use the native stack from a
non-root account on Linux (amd64/arm64, glibc ≥2.35) or Apple silicon macOS 14+.
Use Supabase CLI ≥2.121.0 for native pg_cron, tar and network access to the
service archives on first launch. On Windows use a supported Linux environment.

```sh
supabase start --runtime native
supabase status --env --override-name API_URL=SUPABASE_URL,SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY,ANON_KEY=NEXT_PUBLIC_SUPABASE_ANON_KEY
```

Read that output privately. The native CLI assigns ports per root and branch.
Use the mapped values in ignored `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`
to the same local `SUPABASE_URL`. Keep the service role server-side. For a real
cookie session test use the production-mode integration server with
`AUTH_ALLOW_LEGACY_IDENTITY_HEADERS=0`. Use `E2E_USE_LOCAL_UPSTASH_MOCK=1` for
a compatible local Redis fixture.

`supabase stop` preserves data. `supabase db reset` recreates this branch's database,
and `supabase stack destroy --yes` removes its local stack. **`npm run check:db-grants`
resets and destroys even a running stack for this checkout.** Use a disposable
local stack with no work in progress.

On cold-start timeouts adjust `[db].health_timeout`. For Watchpack `EMFILE`,
retry with `WATCHPACK_POLLING=true`. See [sandbox fixtures](sandbox-getting-started.md)
and [other test targets](release-environments.md).
