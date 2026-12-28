# Troubleshooting

Start with the exact commit, command and first failure. Redact cookies, connection URLs and identifiers. Use [configuration](CONFIGURATION.md) to distinguish missing settings from intentional access denial.

| Symptom                                        | Inspect                                                                   | Safe response                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Package manager mismatch or unresolved modules | Node version, packageManager and build output                             | Activate Corepack, install frozen dependencies and run `pnpm build`                   |
| Reader shows only fixtures                     | DATABASE_URL in the API process                                           | Restart with the intended local database after migration                              |
| Missing migration                              | [Registered versions](../architecture/DATABASE.md) and target             | Confirm backup and local target, then run `pnpm db:migrate`. Never edit applied SQL   |
| Integration tests skipped                      | TEST_DATABASE_URL                                                         | Select a disposable loopback database, then run `pnpm test:db`                        |
| Browser cannot start                           | Browser binaries, ports 3001 and 4173                                     | Follow [acceptance setup](../runbooks/ACCEPTANCE.md) and stop competing local servers |
| Login denied                                   | Exact origin, audience, expiry, membership and proof                      | Reauthenticate. For staff check recent MFA and exact grant. Never disable checks      |
| Published story missing                        | Current revision, approval, rights and aliases                            | Review privately, refresh reader version and check withdrawal before changing data    |
| Preflight exits 1                              | Clean Git status, compiled packages and inputs                            | Use a clean candidate checkout. Exit 2 means unresolved evidence, not a tool failure  |
| Spending hold or private TLS failure           | [Spending](../runbooks/SPENDING.md) and [SQL](../runbooks/PRIVATE-SQL.md) | Keep access closed. Escalate to the owner instead of bypassing certificate checks     |

For hosted incidents follow [operations](../runbooks/OPERATIONS.md).
