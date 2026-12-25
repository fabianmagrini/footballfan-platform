# 0020 • Separate release authorization from execution

Accepted for RC-12.

Operational records contain private evidence. Keep validation on a trusted operator machine and send only a direction and plan fingerprint to GitHub. Bind the decision to protected main, signed candidate rehearsal, independent environment review and a short observation window. Reserve each authorization via exclusive creation in a shared ledger.

This keeps deployment credentials out of review jobs and permits rollback when forward CI is broken. It relies on trusted operators, ledger integrity and independent live inventory verification. A future deployment integration must atomically consume receipts and check live state before switching traffic.

RC-13 amends the independent review requirement for sole maintainer operation. See the [owner exception](../runbooks/PROMOTION.md). A compromised maintainer account can now approve its own changes.
