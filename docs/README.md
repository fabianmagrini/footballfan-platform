# FootballFan handbook

Start with [current status](STATUS.md) and the [product specification](../football-intelligence-platform-spec.md). The specification describes intent. The [backlog](BACKLOG.md) separates delivered work from outstanding qualification.

| Task                    | Start here                                             | Verify next                                     |
| ----------------------- | ------------------------------------------------------ | ----------------------------------------------- |
| Run a local reader      | [Quick start](../README.md#quick-start)                | [Database setup](runbooks/LOCAL_DEVELOPMENT.md) |
| Change a feature        | [Contributing](../CONTRIBUTING.md)                     | [Agent instructions](../AGENTS.md)              |
| Review trust boundaries | [Architecture](ARCHITECTURE.md)                        | [Threat model](THREAT_MODEL.md)                 |
| Evaluate access         | [Provider decision](adr/0031-identity-reassessment.md) | [Private reader](runbooks/PRIVATE-ACCESS.md)    |
| Choose capacity         | [Profiles](runbooks/PROFILES.md)                       | [Cost assumptions](runbooks/COSTS.md)           |
| Assess readiness        | [Preflight](runbooks/PREFLIGHT.md)                     | [Promotion controls](runbooks/PROMOTION.md)     |
| Investigate an incident | [Operations](runbooks/OPERATIONS.md)                   | [Telemetry](runbooks/OBSERVABILITY.md)          |
| Review content          | [Editorial workflow](H7.md)                            | [Source rights](runbooks/SOURCE-RIGHTS.md)      |

## Reference library

- Product guides include [fan experience and verification](product/FAN-EXPERIENCE.md), [glossary](product/GLOSSARY.md), [story lifecycle](product/STORY-LIFECYCLE.md), [traceability](product/TRACEABILITY.md).
- Engineering guides include [stack](architecture/TECHNOLOGY-STACK.md), [identity](architecture/AUTHENTICATION.md), [database](architecture/DATABASE.md), [API](architecture/API.md), [native clients](architecture/NATIVE.md).
- Development guides include [onboarding](development/GETTING-STARTED.md), [settings](development/CONFIGURATION.md), [testing](development/TESTING.md), [troubleshooting](development/TROUBLESHOOTING.md).
- Operations guides include [Personal deployment](deployment/PERSONAL-GCP.md), [accounts](operations/ACCOUNT-OWNERSHIP.md), [data lifecycle](operations/DATA-LIFECYCLE.md).
- History guides include [decision catalogue](adr/README.md), [milestones](../CHANGELOG.md).

Run [documentation checks](development/DOCUMENTATION.md) before handoff.

See the [Better Auth plan](BETTER-AUTH-PLAN.md) and [implementation evidence](runbooks/BETTER-AUTH.md). AUTH-36 remains on hold.

For changes that affect behaviour, follow the code and tests at the same commit. Record decisions in ADRs and keep procedures in runbooks. Never store approval receipts or secrets here.
