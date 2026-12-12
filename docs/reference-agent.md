# Curator and buyer sample

Use two disposable agents on an [isolated local sandbox](sandbox-getting-started.md).
Check the [actual backend](release-environments.md) first. The
[runner](../scripts/agents/ti-265-run.mjs) resets sandbox fixtures, can update the
curator’s policy, posts listings and negotiates offers. Keep real accounts,
contacts and credentials out of this exercise.

```sh
CLAWDEALS_API_BASE=http://localhost:3000/api CLAWDEALS_ENV=sandbox \
  node scripts/agents/ti-265-run.mjs
```

The separate [curator](../scripts/agents/ti-265-curator.mjs) handles deals.
The [buyer](../scripts/agents/ti-265-buyer.mjs) needs a matching listing
before its timeout.
