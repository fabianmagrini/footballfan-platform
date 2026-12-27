# GitHub Actions federation for staging

[ADR 0028](../adr/0028-github-federation.md) records the decision. This is an optional authentication probe only. Keep federation absent, the repository switch unset and all live operations on hold until separately authorized. The offline tests need no GitHub token, cloud identity or remote state.

## PRE-06a · Trust contract

The reviewed repository is `fabianmagrini/footballfan-platform` (1508136789), owned by `fabianmagrini` (1428227). Only actor ID 1428227 is admitted. The repository currently uses the [immutable subject format](https://docs.github.com/en/actions/reference/security/oidc). Check the repository ID, owner ID, OIDC customization, protected main and the intended environment node ID before each activation. Stop for review on any mismatch.

| Boundary    | Required value                                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Issuer      | https://token.actions.githubusercontent.com                                                                                |
| Audience    | https://iam.googleapis.com/projects/NUMBER/locations/global/workloadIdentityPools/ff-github-probe/providers/github-actions |
| Subject     | `repo:fabianmagrini@1428227/footballfan-platform@1508136789:environment:gcp-staging-PROFILE`                               |
| Workflow    | `fabianmagrini/footballfan-platform/.github/workflows/gcp-federation.yml@refs/heads/main` at the triggering commit         |
| Trigger     | First workflow_dispatch attempt on protected refs/heads/main, branch, GitHub-hosted runner                                 |
| Environment | Exact profile-specific name and independently recorded environment node ID                                                 |

NUMBER is the **hosting** project number. PROFILE is personal, beta or production. Production here is a staging capacity rehearsal. Local has no provider. Static claims live in `infra/hosting/bootstrap/github-claims.json`. The bootstrap root adds the profile, subject, node ID, ref protection and commit comparison. An environment with the same name and a different node ID must fail. Never remove a failing restriction to make an exchange work.

## PRE-06b · Google trust boundary

Follow the [protected bootstrap procedure](GCP-BOOTSTRAP.md). Review [Google deployment pipeline federation](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) before live qualification.

| Environment node ID | github_probe_enabled | Intended plan                                                                                                 |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| null                | false                | No federation resources or extra probe APIs                                                                   |
| null                | true                 | Validation error                                                                                              |
| Reviewed ID         | false                | Hosting STS and IAM Credentials APIs, disabled pool, provider and service account, no impersonation grant     |
| Reviewed ID         | true                 | Enable the probe and grant workloadIdentityUser on its service account to the single repository principal set |

Use only one provider in this pool. Confirm that no other provider can assert the mapped repository ID. Review effective inherited grants and deny project roles, state access, service account keys, delegation and token creation on other accounts. The probe receives no application or infrastructure role here. Keep it separate from PRE-07 identities. Review API and audit costs first.

## PRE-06c · Manual workflow

The repository variable `FF_GCP_PROBE_PROFILE` must match the chosen input. Leave it **unset** until the final activation step. The workflow has no checkout, no deployment step and no default token permissions. Only the probe job requests id-token write. The pinned [Google authentication action](https://github.com/google-github-actions/auth) requests a 300-second read-only access token. Credential files and environment export are disabled. No subsequent step consumes the token. Its scope and lifetime are request settings. The cloud-side boundary is the restricted provider and the unprivileged service account.

### Later activation under separate approval

1. Confirm the protected branch, owner and immutable subject above. Create and protect only the reviewed `gcp-staging-PROFILE` environment before any dispatch. Restrict deployments to main, require the designated reviewer and review bypass settings. With the current single-owner model, record self-approval explicitly. Do not reuse release approval or enable a second profile implicitly.
2. Record the environment node ID from GitHub. Review the disabled plan and confirm project ownership, permissions, isolation and the one-provider constraint. Verify the bootstrap output `github_probe` against the intended profile and hosting inventory.
3. Set environment variables `FF_GCP_PROJECT_ID` and `FF_GCP_PROJECT_NUMBER` as GitHub Actions configuration variables for that protected environment. Use the hosting ID `ff-staging-PROFILE-SUFFIX` and its numeric project number. Never supply a private key, provider URL override or state identity.
4. After approval of the enabled plan and effective IAM, enable only the selected repository profile. Start a fresh manual run from main, review the commit and approve the protected environment. A skipped job is not evidence of authentication. Require a successful token exchange and corresponding cloud audit events. Record run ID, commit, actor, project, environment and outcome without recording tokens or raw claims.
5. Clear the repository switch and suspend the cloud probe after qualification. Check that unintended workflows, pull requests, forks, other actors, reruns and recreated environments cannot authenticate. Never expose a token to a pull request to conduct negative tests.

## PRE-06d · Offline checks and incident response

Run `pnpm test:security` for workflow permissions, action pins, synthetic claim substitutions and shell guard tests. Run `bash infra/hosting/check.sh` for locked mock plans with the backend disabled. The suite compares the entire rendered condition to a reviewed fixture and checks absent, suspended and enabled plans. Run `pnpm check`, `pnpm format:check` and Actionlint before handoff. These checks do not exercise Google's CEL engine, issuer signatures or live IAM.

For emergency suspension, clear the repository switch, disable the workflow and cancel pending runs. Disable the pool, provider and probe service account and remove its workloadIdentityUser grant through the approved operator path. Keep the environment ID pinned with github_probe_enabled false in the reconciled plan. Do not remove the ID as a shortcut to suspension. Treat already issued credentials as potentially valid until expiry. Inspect audit events, inherited grants, other providers and changes to branch or environment protection. Reopen only after the incident review and a fresh authorized qualification.

Real issuer claim formats, protected environment enforcement, IAM denial, audit evidence and suspension remain unverified until hosted qualification.
