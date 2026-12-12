# Isolated transfer rehearsal

[Cutover plan](migration-supabase-to-neon-vercel-blob.md) · [Executable transfer contract](../scripts/migration/transfer-contract.mjs)

Use only an authorized source, isolated target and verified restore login.
Keep [ordinary exporters](../src/__tests__/scripts/migration-export-guards.test.ts)
on non-production data. A plan hash binds an operation without conferring
permission. Final transfer remains blocked.

## Custody

Pass secrets only via `--secrets-stdin`. Use a random passphrase of at least
32 bytes held by the orchestrator throughout the rehearsal. Use verified CA
roots. Protect swap and crash dumps. Rehearsal files under `migration-artifacts/`
depend on the in-memory key and cannot serve as durable backups.
Auth, objects, secrets and schedules need independent recovery plans.

## Execution

Use [bound-transfer](../scripts/migration/bound-transfer.mjs) for
`rehearsal-plan`, `rehearsal-export`, `rehearsal-import-plan` and
`rehearsal-import` in order. Review each dry run before approving its digest.
Use a fresh private destination each time. Verify complete runtime roles,
provider-owned schema fingerprints, disabled writers, isolation and fresh
branch/user evidence against the actual target. The restricted executor
intentionally rejects full application dumps. Keep unsupported DDL blocked.

The [ordered PostgreSQL fixture](../scripts/migration/restore-section-order.native.test.mjs)
demonstrates why pre-data, COPY, post-data and reviewed permissions belong
in that order inside one transaction under a restricted login. Render and
review sections before execution. Close privileges before commit. Preinstalled
triggers can mutate imported rows and enqueue real work. Defaults, generated
columns, checks, type functions and indexes can still execute without triggers.
Inspect dependencies and external effects separately. A rollback cannot undo
network or file effects or all sequence advances.

After interruption or an unresolved execution marker, preserve artifacts and
inspect actual transaction state before any new authorization or retry.
An exit error alone cannot establish rollback.
