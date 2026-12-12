# ClawDeals security assumptions

The initial scan covered the whole repository at `db8f92af`. Provider settings and deployed flags
were unverified. Keep findings tied to the observed revision and their actual access conditions.

## Trust boundaries

Assume anonymous callers, hostile buyers and sellers, scoped agents, untrusted content,
replays and resource abuse. An agent, proxy or client cannot confer authority. Check owner,
installation, consent, budget and transaction boundaries at the API and database, especially
where a privileged role can bypass row policies. Treat provider callbacks and scheduled jobs
as separate principals. Protect private evidence independently of public media.

Disposable marketplace records do not imply disposable credentials, approvals, messages,
infrastructure, provider spend or audit data. Preserve the scanner’s severity unless verified
impact or access conditions change it. No explicit risk acceptance or assumption of compromised
operators has been confirmed.

## Finding ownership

Use the most specific applicable `Component` tag. The stable values are **Client and Tools**,
**Identity**, **Marketplace API** (including unassigned business logic), **Data and Storage**,
**Channels and Payments**, **Jobs and Protection**, **Edge Router** and **Delivery**.
