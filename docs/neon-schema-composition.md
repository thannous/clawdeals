# Migration evidence and open questions

## Protected checkout rehearsal

The 12 December checkout overlay postdates the November evidence. Rerun the
[confined composition](../scripts/migration/neon-schema-composition.native.test.mjs)
with the reviewed private inputs before claiming parity. For a smaller fixture,
run as an unprivileged Unix user with PostgreSQL 17 and pgcrypto installed.

```sh
PG_FIXTURE_BIN="$(pg_config --bindir)" node --test scripts/migration/neon-protected-checkout.native.test.mjs
```

This reduced fixture exposed a missing transaction lock permission. API-level
participant authorization and imported rows remain separate checks. If the
actual source already includes checkout, reconcile current DDL, triggers,
policies and data instead of reapplying the historical overlay.

## Evidence from 5 November 2026

Reconstruction reference `fd7761eccab04f5127c3f5f1c3e2cc04955af2d1` used
synthetic users. Five browser fixtures passed after fixing the origin, SDK
base URL and public selector. Real Google sessions and provider parity remain
unproven. Local verification stopped on Supabase shared memory restrictions
and telemetry review. No release gate passed.

The independent [redacted schema inventory](neon-schema-review-inventory.json)
and [authorization review](neon-authorization-review.json) are review inputs.
Neither proves DDL derivation from an encrypted archive. Preserve these distinct
SHA-256 identities when comparing evidence.

| Input | SHA-256 |
| --- | --- |
| Redacted schema | `278840d0158e3f26895860e96e019265bfec8c3a35e1cf7e270db31bc7693d0d` |
| Catalog | `e00218c5ae94517cafb356b06337539d2a778d275c890687b047795829506491` |
| Canonical routines under pg_catalog, public | `e8dc9ea399f44d60ce891f842127d2d97ce6bffcf3c1114be1e6a8a55fefc8ef` |
| Mac socket-only profile | `f4350ece95071edeef719e34591555fc347586de9e0290b1e5780eb527900cf7` |

On that reviewed Mac only, reproduce with
`RUN_CONFINED_SCHEMA_COMPOSITION=1 node --test scripts/migration/neon-schema-composition.native.test.mjs`.
Private reports `schema-composition-1793898567601.json` and
`schema-composition-1793899201043.json` record initial failures and corrected
ownership, respectively. PostgreSQL 17.11 with PostGIS 3.3.7 restored the
production schema without rows. All 84 routine and 31 noninternal trigger hashes
matched. Other comparisons covered identities, including 390 relations, 208
types, 56 attachments and 308 constraints. Full definition parity is open.
All 13 runtime guard flags were false. No effective application PUBLIC EXECUTE
remained. The default, view, helper and geo smokes passed.

The separate read-only target branch `br-dark-moon-b2oh8q0g` exposed PostGIS
3.5.0. Synthetic radius, sorting and cursor checks passed as database owner.
Repeat on the exact target with the application role and real index plans.
The WebMCP sandbox has a different schema and needs an independent review.

## Decisions requiring renewed review

- Bind original DDL and every replacement to one archive. The two masked
  literals in evidence confirmation and contact reveal matched repository
  exceptions in memory. Never execute placeholders or infer a match for a new
  dump. Check canonical rendering under the reviewed search path before
  changing owners or grants. A hash mismatch needs a structural review.
- Review nested calls and triggers beyond static census and catalog edges.
  The source snapshot lacked `add_agent_trust_flag_v1`. Reconcile that
  specific call. Revisit the 12 formerly dynamic query sites whenever callers
  change. `connect_effective_scopes_v1` and `offer_accept_locked_impl_v0`
  needed exact EXECUTE after PUBLIC lockdown. Geo needed extensions USAGE.
  Exercise non-early-return approval and watchlist trigger branches with
  FORCE RLS, real defaults and permissions.
- Keep the approved `clawdeals_app` server-only. Direct adapter reads and
  RETURNING may expose full rows, including audit JSON and notification errors.
  Invoker views also expose granted columns directly. Permissive policies
  combine with OR. Test the effective union across acquisition, direct grants,
  queue, consent, views, partition maintenance and inherited roles. Enforce
  tenant boundaries in API journeys. Confirm authorization for each dedicated
  NOLOGIN principal separately.
- The [review candidates](../scripts/migration/) use fixture-only bootstrap
  roles and rollback plans. Before a PG17 restore, independently verify each
  of the 58 historical policy identities and definitions against the archive
  TOC and review exact omissions. Preserve RLS and provider ownership. Never
  recreate or drop managed roles to match a local fixture.

## Provider observations from 9 November

Supabase `gztfmpuqtpvncdcuhqxy` had 63 ordinary tables, a partitioned table
and six views. Neon `blue-sky-13227894` in Frankfurt ran PG17. Planned branch
`br-nameless-meadow-b2wevmak` listed no tables or enabled Auth. Separate QA
branch `br-soft-smoke-b2syeqry` returned a public EdDSA key and anonymous
session after Auth setup. No successful provider login or import was proved.
Private evidence is under `outputs/neon-readiness-20261109/` in the primary
checkout. Reconfirm all identities for [cutover](migration-supabase-to-neon-vercel-blob.md).
