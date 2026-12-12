# Reader-first idempotency rollout

[Storage and replay tests](../src/server/idempotency/response-encryption.test.ts)
exercise synthetic credentials locally. Activation and live key continuity
remain unverified.

1. With the writer gate off, verify every serving instance and the rollback
   build can read v2. Remove old readers from routing across all runtimes
   sharing the table. Use authorized synthetic retries to prove the existing
   idempotency key is available and unchanged without retrieving or displaying it.
2. Only then enable `IDEMPOTENCY_RESPONSE_ENVELOPE_V2=true` on all writers,
   before Auth-first linking or cookie-bearing session writes. Verify retry
   preserves each cookie and v2 rows have NULL plaintext fields. Keep
   credentials out of evidence.
3. Roll back only to a compatible reader. Disabling writes leaves v2 rows
   encrypted and resumes plaintext header storage. The nominal 24-hour TTL
   cannot establish replay impossibility on legacy routes. Reader retirement
   requires verified writer shutdown, retention and reconciliation.

## Before transfer

Old rows can contain plaintext credentials in headers or bodies. Ciphertext
remains reversible using the external `IDEMPOTENCY_SECRET`. Cache expiry does
not imply credential expiry. Keep this key outside exports and reports.

After a verified final write freeze, run an authorized aggregate-only check of
headers, body keys and values, and non-NULL encrypted responses, including v2.
Return no IDs, secret values or decrypted contents. A finite classifier cannot
certify arbitrary text. Confirm source, recipient, purpose, restore identity
and specific transmission permission before moving any usable credentials.
Preserve session and replay continuity. Do not remove cookies, rotate keys or
delete records to force an import.
