# Current status

AUTH-19 through AUTH-35 cover offline [Better Auth qualification](runbooks/BETTER-AUTH.md). AUTH-36 remains on hold. Revalidate PRE-03 Google consent and factors, PRE-04 invitation and denial, PRE-07 secret access, PRE-08 private pools, PRE-09 callback DNS, PRE-10 private delivery and PRE-13 evidence before any deployment.

**Deployment is on hold.** See [Personal readiness](adr/0033-personal-readiness.md) for the 54-connection planning minimum without jobs and the A$60 combined monthly budget with A$3.10 Google headroom in the base case. Local is the default. Personal is the first intended private GCP deployment. Production names a capacity profile for staging exercises. No live release, publisher activation or infrastructure approval follows from passing CI.

## Evidence baseline

The last reviewed application baseline is [merge 13000fb](https://github.com/fabianmagrini/footballfan-platform/commit/13000fbd2f5a5aea778da318028655df555badec) and its [successful main CI](https://github.com/fabianmagrini/footballfan-platform/actions/runs/52179603804). This is a dated-by-commit snapshot. Refresh the references after a material change and recheck the candidate separately.

| Area                            | Evidence at baseline                                          | Still open                                                         |
| ------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| Reader, editorial and community | CI with synthetic identities, PostgreSQL and browser journeys | Real invited users, assistive technology and staff approval        |
| Ingestion and proposals         | CI fixtures and offline evaluation                            | Publisher grants, real inputs and model review                     |
| Identity and mail               | Local exchanges, fake keys and simulated delivery             | Tenant MFA, residency, recovery and controlled delivery            |
| Hosting and recovery            | Mock plans and isolated restore tests                         | Private SQL failover, live IAM denial, DNS and costs               |
| Promotion                       | Automated evidence and approval checks                        | Candidate-specific receipts, owner approval and rollback rehearsal |

Implemented means a code path exists. Locally verified means it passed a named local check. CI verified means a specific workflow passed. Hosted verification needs evidence from the target service. Operational approval needs an accountable decision for that candidate. Live means users are actually receiving traffic. Never infer one stage from another.

## Next decision

Review [outstanding evidence](runbooks/PREFLIGHT.md) against [the backlog](BACKLOG.md). Resolve the Personal budget and identity costs before committing spend. Keep ingestion and automatic publication disabled.
