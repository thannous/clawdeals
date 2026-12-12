# Supabase → Neon and Vercel Blob

**Cutover pending.** The 5 December 2026 window elapsed. On 12 December
the configured Supabase hostname did not resolve from the Windows checkout.
Reconfirm the source project, reachable endpoint, isolated target and a new
approved window. Supabase remains authoritative. The
[test-data policy](release-environments.md) does not authorize an export,
change of provider, credentials, subscription or production configuration.

## Readiness

1. Bind the release commit, exact source and target identities to an approved
   plan. Review the [historical findings](neon-schema-composition.md), actual
   [provider selectors](../src/server/config/backends.ts) and current source DDL.
   Verify the latest geo rules, escrow schema and permissions. Existing
   [rehearsal tooling](migration-transfer-safety.md) cannot authorize or execute
   a final transfer.
2. Rehearse on an isolated target with disabled external runners. Stop
   in-flight jobs before activation. Build with `CLAWDEALS_REHEARSAL_MODE=true`
   and Neon database and Auth selectors, including browser Auth. Check the
   actual bundle. Rebuild whenever the public selectors change. The
   [rehearsal guard](../src/server/config/rehearsal.test.ts) permits reads
   and some audit writes. Restrict database credentials and egress separately.
   Keep imported queues disconnected from cron, Redis, messages, payments and
   uploads. Use synthetic fixtures for effects.
3. Prove parity of keys, counts, constraints, sequences, permissions, triggers
   and real service queries. Copy public listing images and private evidence to
   separate Blob stores with dedicated tokens. Verify every locator and hash,
   MIME and size, access denials, expiry and interrupted-upload cleanup.
   Changing storage selectors leaves existing locators untouched.
4. Confirm the [reader-first rollout](idempotency-response-encryption.md)
   before Auth writes. Verify Neon Auth branch URL, JWKS endpoint, issuer,
   audience and cookie secret with the provider. Use the application's own
   OAuth credentials, SMTP, verified email and trusted production origins with
   localhost disabled. Test login, Google, signup, reset, logout, revocation and
   suspension only within the approved account and messaging scope.
5. The November inventory recorded two linked active owners using Google,
   one also using a password. Confirm current access. No automatic reset or
   email-based merge. Before freezing Auth, verify same-origin dual-proof
   linking (`CLAWDEALS_NEON_ACCOUNT_LINKING`), sign-back-in for each holder
   and preservation of Supabase links. An expired first-party session needs
   approved recovery through the old login. Never copy cookies to preview.
6. Verify successful and failed wakes, missed-wake recovery, quiet hours,
   concurrent leases and multiple full batches using isolated data. Confirm
   deployed Vercel deadline and post-response behavior, auth and origin.
   The owner accepted hourly recovery on 5 November. Check actual Worker
   execution, oldest backlog, `queue.neon_wake_unavailable`, suspension,
   compute usage and quota. A production Worker is unsuitable for preview.
   Keep the old database cron off Neon. Validate an independently recoverable
   encrypted backup, restore timing and rollback retaining all new writes.

## Cutover and rollback

- Require [release approval](release-staging-to-prod.md) and fresh evidence
  for every gate. Record prior deployment and configuration. Missing or
  uncertain evidence blocks the switch.
- With separate authorization, freeze writes and drain transactions.
  `CLAWDEALS_MIGRATION_FREEZE=true` has no expiry. It blocks Auth too.
  Verify older deployment URLs, direct clients, privileged RPCs, webhooks,
  queues and external schedulers independently. Check activity and row counts
  throughout the freeze. An alias switch or revoked table DML cannot prove
  quiescence. Repeat the [credential preflight](idempotency-response-encryption.md#before-transfer).
- Take the final encrypted export and repeat archive, authorization, delta,
  media and domain checks before enabling effects. Publish the verified build
  and change selectors in the approved order. Keep server and browser Auth
  aligned. Check live journeys and recovery, then reopen only the verified
  authoritative side. Observe new writes and backlog.
- On failure stop affected writers. Preserve both sides and inspect uncertain
  transaction outcomes before retry. Use a rehearsed reverse delta or retain
  the new authoritative database. Switching back blindly loses new writes.
  Roll back both Auth selectors together, keeping old identity links and object
  readers. A Vercel rollback cannot recover data or service configuration.
  Preserve Supabase, sandbox resources and restorable backups until separately
  approved decommissioning.
