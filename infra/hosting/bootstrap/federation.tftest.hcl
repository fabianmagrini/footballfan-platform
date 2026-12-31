mock_provider "google" {}
variables {
  profile              = "personal"
  suffix               = "demo42"
  parent               = "standalone"
  billing_account      = "ABCDEF-123456-ABCDEF"
  personal_alert_email = "alerts@example.invalid"
}
run "immutable_subject" {
  command = plan
  variables { github_environment_node_id = "EN_fixture123" }
  assert {
    condition     = local.github_subject == "repo:fabianmagrini@1428227/footballfan-platform@1508136789:environment:gcp-staging-personal" && local.required_claims.environment_node_id == "EN_fixture123" && local.github.actor_id == "1428227"
    error_message = "Pin the approved account and immutable subject."
  }
  assert {
    condition     = length(local.required_claims) == 14 && alltrue([for k, v in local.required_claims : strcontains(local.github_condition, "assertion.${k} == ${jsonencode(v)}")]) && endswith(local.github_condition, "string(assertion.ref_protected) == 'true' && assertion.workflow_sha == assertion.sha") && !strcontains(local.github_condition, "||")
    error_message = "Every required claim must constrain admission."
  }
}
run "missing_environment" {
  command = plan
  variables { github_probe_enabled = true }
  expect_failures = [var.github_probe_enabled]
}
run "invalid_environment" {
  command = plan
  variables { github_environment_node_id = "bad' || true" }
  expect_failures = [var.github_environment_node_id]
}

run "absent_by_default" {
  command = plan
  assert {
    condition     = output.github_probe == null && length(google_iam_workload_identity_pool.github) == 0 && length(google_iam_workload_identity_pool_provider.github) == 0 && length(google_service_account.probe) == 0 && length(google_service_account_iam_member.probe) == 0 && !contains(local.services.hosting, "sts")
    error_message = "Leave existing bootstrap plans unchanged by default."
  }
}
run "suspended" {
  command = plan
  variables {
    profile                    = "beta"
    github_environment_node_id = "EN_fixtureBeta"
  }
  assert {
    condition     = google_iam_workload_identity_pool.github[0].disabled && google_iam_workload_identity_pool_provider.github[0].disabled && google_service_account.probe[0].disabled && length(google_service_account_iam_member.probe) == 0 && local.required_claims.environment == "gcp-staging-beta"
    error_message = "Suspension must disable both sides and remove impersonation."
  }
}
run "probe_only" {
  command = plan
  variables {
    profile                    = "production"
    github_environment_node_id = "EN_fixtureProd"
    github_probe_enabled       = true
  }
  override_resource {
    target          = google_project.isolated["hosting"]
    override_during = plan
    values          = { number = "123456789012" }
  }
  override_resource {
    target          = google_service_account.probe[0]
    override_during = plan
    values          = { name = "projects/ff-staging-production-demo42/serviceAccounts/ff-github-probe@ff-staging-production-demo42.iam.gserviceaccount.com" }
  }
  assert {
    condition     = google_iam_workload_identity_pool.github[0].project == "ff-staging-production-demo42" && !google_iam_workload_identity_pool.github[0].disabled && !google_service_account.probe[0].disabled && google_service_account.probe[0].project == local.projects.hosting && contains(local.services.hosting, "sts") && contains(local.services.hosting, "iamcredentials")
    error_message = "Federation belongs only to the application staging project."
  }
  assert {
    condition     = length(google_iam_workload_identity_pool_provider.github) == 1 && alltrue([for p in google_iam_workload_identity_pool_provider.github : !p.disabled && p.project == local.projects.hosting && p.workload_identity_pool_id == "ff-github-probe" && p.workload_identity_pool_provider_id == "github-actions" && p.oidc[0].issuer_uri == "https://token.actions.githubusercontent.com" && one(p.oidc[0].allowed_audiences) == "https://iam.googleapis.com/projects/123456789012/locations/global/workloadIdentityPools/ff-github-probe/providers/github-actions" && p.attribute_condition == local.github_condition && p.attribute_mapping["google.subject"] == "assertion.sub" && p.attribute_mapping["attribute.repository_id"] == "assertion.repository_id"])
    error_message = "Require one exact issuer, audience, mapping and restricted provider condition."
  }
  assert {
    condition     = google_service_account_iam_member.probe[0].role == "roles/iam.workloadIdentityUser" && google_service_account_iam_member.probe[0].service_account_id == google_service_account.probe[0].name && google_service_account_iam_member.probe[0].member == "principalSet://iam.googleapis.com/projects/123456789012/locations/global/workloadIdentityPools/ff-github-probe/attribute.repository_id/1508136789"
    error_message = "Only allow this repository to impersonate the probe."
  }
}

run "reviewed_claims" {
  command = plan
  variables {
    github_environment_node_id = "EN_fixture123"
    github_probe_enabled       = true
  }
  assert {
    condition = google_iam_workload_identity_pool_provider.github[0].attribute_condition == join(" && ", [
      "assertion.actor_id == \"1428227\"",
      "assertion.environment == \"gcp-staging-personal\"",
      "assertion.environment_node_id == \"EN_fixture123\"",
      "assertion.event_name == \"workflow_dispatch\"",
      "assertion.ref == \"refs/heads/main\"",
      "assertion.ref_type == \"branch\"",
      "assertion.repository == \"fabianmagrini/footballfan-platform\"",
      "assertion.repository_id == \"1508136789\"",
      "assertion.repository_owner == \"fabianmagrini\"",
      "assertion.repository_owner_id == \"1428227\"",
      "assertion.run_attempt == \"1\"",
      "assertion.runner_environment == \"github-hosted\"",
      "assertion.sub == \"repo:fabianmagrini@1428227/footballfan-platform@1508136789:environment:gcp-staging-personal\"",
      "assertion.workflow_ref == \"fabianmagrini/footballfan-platform/.github/workflows/gcp-federation.yml@refs/heads/main\"",
      "string(assertion.ref_protected) == 'true'",
      "assertion.workflow_sha == assertion.sha"
    ])
    error_message = "Compare the complete planned CEL policy to the independently reviewed claim set."
  }
}
