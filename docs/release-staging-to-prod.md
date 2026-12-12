# Production release

After CTO review and merge, run `npm run verify:release` on the **merged main
commit**. Verification executes trusted code with local privileges. For external
historical browser evidence, cite the matching machine, result and exact commit.
A failed or missing gate blocks publication.

Publish that commit to Vercel project `clawdeals` only on thanh's explicit go.
Verify the deployed commit and [public behavior](hosting-cloudflare-vercel.md#after-a-release).
Treat database migrations, Cloudflare Worker changes and package releases as
separate operations requiring their own scope.

## Recovery

Check data compatibility before selecting a known-good deployment or reverting.
A Vercel rollback leaves SQL migrations, writes, credentials and Cloudflare
changes in place. Database restore or infrastructure deletion needs explicit
authorization. Record the deployed commit, affected journeys and remaining issues.
