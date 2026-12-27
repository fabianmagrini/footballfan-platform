# 0028 · Limit GitHub federation to an authentication probe

The staging bootstrap owns an optional dedicated pool in the application project. Keep the state project outside the trust relationship. Authenticate only the repository owner's first manual run on protected main, using a GitHub-hosted runner, the exact workflow at the triggering commit and a profile-specific protected environment. Require its reviewed node ID even when the name matches. A recreated environment needs another review.

The repository uses GitHub's immutable subject format. Pin numeric owner, repository and actor IDs as well as the current names. Refuse legacy subjects, forks, pull requests, reruns, tag builds, other workflows and different profiles. A transfer, rename or issuer customization needs a policy change. Restrict the audience to the individual provider. Google validates the signed token, issuer, audience and time. Terraform renders additional equality checks as a single CEL conjunction.

See [GitHub OIDC claims](https://docs.github.com/en/actions/reference/security/oidc) and [Google deployment pipeline federation](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines).

Absent configuration leaves federation out of the plan. Setting an environment node ID stages a disabled pool, provider and service account. A separate approval is required to enable the probe and its repository-scoped workloadIdentityUser binding. Reserve this pool for this single provider because the binding is scoped to the pool. The service account has no project roles, state access or keys in this design. The workflow only exercises short-lived token issuance. Future deployment permissions need independent identities and review.
