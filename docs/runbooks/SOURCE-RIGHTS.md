# PRE-11 · Initial source rights register

The controlling inventory is apps/worker/src/rights.ts. Its only registered fixture is fixture-fa at example.org, for synthetic local development. Football Australia, A-Leagues, Premier League, Lega Serie A and FIFA are proposed coverage candidates only. Editorial operations owns review of each candidate. No feed endpoints, publisher permissions, storage periods or legal approvals were supplied. No external use is authorized, including links, polling, headlines, summaries, images, republication and AI processing. No publisher was contacted.

## Admission and withdrawal

1. Keep the worker disabled. For each candidate obtain an accountable reviewer and restricted evidence of rights. Review the endpoint, method, territory, attribution, cadence, approved uses, terms version, retention and expiry. Record the evidence outside Git. Exclude confidential or credential-bearing URLs.
2. Use the operations sourceGrant contract with the exact database source ID, domain, policy version, terms reference, approved uses, UTC expiry, retention days and revocation test. Add the feed, method, owner and review date in a separately approved change to the approvals list. Update the inventory and replace the empty-register assertion with reviewed fixtures. Database approval and a matching register entry are both required. Never infer permission from a public URL.
3. Capture and reconcile the enabled registry using the [operations procedure](OPERATIONS.md). Confirm retention, source sign-off and independent authorization before separately enabling polling. Recheck before expiry. Keep publication manual.
4. On withdrawal disable the database source first, pause polling, remove the grant, check outstanding deliveries and remove affected reader content. Review stored data and backups against the agreement. Verify cache invalidation and retain evidence. Expiry blocks new fetches but does not purge stored material.

Run pnpm check and pnpm test:ingestion with disposable PostgreSQL. Tests exercise missing, duplicate, expired, over-scoped and mismatched grants and synthetic policy races. The operator entrypoint refuses an empty register. No test contacts a publisher.
