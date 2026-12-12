# Protected checkout review

For an order under `/my/orders`, use the corresponding case in
`/console/disputes`. Review the saved terms, both statements and private
evidence before choosing a refund or release. A delivery scan establishes
arrival only. The terms hash covers JSON, so a referenced photo may disappear.
Older orders can lack a snapshot.

## Local verification

Use [local Supabase](local-supabase-development.md) with the
[checkout migration](../supabase/migrations/20261119010000_protected_checkout_v1.sql).
The [integration journey](../e2e/integration/protected-checkout.spec.ts)
demonstrates mock carrier signing with a dedicated `TRACKING_WEBHOOK_SECRET`,
inspection deadlines and payout disputes. It requires no live payment or carrier.
The [browser journey](../e2e/testerarmy/protected-checkout.e2e.ts) intercepts API calls.

```sh
E2E_USE_LOCAL_UPSTASH_MOCK=1 npm run test:integration:protected-checkout
npm run test:testerarmy -- e2e/testerarmy/protected-checkout.e2e.ts
```

Before enabling a real payment provider, verify that a retried payout uses
the original key and settlement is confirmed independently of the request.
