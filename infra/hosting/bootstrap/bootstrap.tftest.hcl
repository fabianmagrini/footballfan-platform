mock_provider "google" {}
variables {
  profile         = "personal"
  suffix          = "demo42"
  parent          = "standalone"
  billing_account = "ABCDEF-123456-ABCDEF"
}
run "isolated_projects" {
  command = plan
  assert {
    condition     = output.hosting_project == "ff-staging-personal-demo42" && google_project.isolated["state"].project_id == "ff-state-personal-demo42" && alltrue([for p in google_project.isolated : !p.auto_create_network && p.deletion_policy == "PREVENT" && p.org_id == null && p.folder_id == null && p.labels.environment == "staging" && p.billing_account == var.billing_account])
    error_message = "Keep staging and state separate, private and protected."
  }
  assert {
    condition     = length(google_project_service.required) == 17 && google_project_service.required["state/iamcredentials"].project == local.projects.state && google_project_service.required["state/storage"].project == local.projects.state && google_project_service.required["hosting/run"].project == local.projects.hosting && alltrue([for s in google_project_service.required : !s.disable_on_destroy && !s.disable_dependent_services])
    error_message = "Check the service inventory and project boundaries."
  }
}
run "folder_beta" {
  command = plan
  variables {
    profile = "beta"
    parent  = "folders/123456"
  }
  assert {
    condition     = alltrue([for p in google_project.isolated : p.folder_id == "123456" && p.org_id == null && p.labels.profile == "beta"])
    error_message = "Use the selected folder only."
  }
}
run "paired_staging" {
  command = plan
  variables {
    profile = "production"
    parent  = "organizations/123456"
    suffix  = "example1"
  }
  assert {
    condition     = output.hosting_project == "ff-staging-production-example1" && google_project.isolated["hosting"].org_id == "123456"
    error_message = "Even paired capacity stays in staging."
  }
}
run "reject_profile_0" {
  command = plan
  variables { profile = "local" }
  expect_failures = [var.profile]
}
run "reject_profile_1" {
  command = plan
  variables { profile = "prod" }
  expect_failures = [var.profile]
}
run "reject_parent_2" {
  command = plan
  variables { parent = "folders/0" }
  expect_failures = [var.parent]
}
run "reject_suffix_3" {
  command = plan
  variables { suffix = "../prod" }
  expect_failures = [var.suffix]
}
run "reject_billing_account_4" {
  command = plan
  variables { billing_account = "unknown" }
  expect_failures = [var.billing_account]
}

run "protected_state" {
  override_resource {
    target          = google_service_account.writer["hosting"]
    override_during = plan
    values          = { email = "hosting@example.invalid" }
  }
  override_resource {
    target          = google_service_account.writer["bootstrap"]
    override_during = plan
    values          = { email = "bootstrap@example.invalid" }
  }
  command = plan
  assert {
    condition     = output.backends.hosting.prefix == "footballfan/staging/personal/hosting" && output.backends.bootstrap.prefix == "footballfan/staging/personal/bootstrap" && output.backends.hosting.impersonate_service_account == "hosting@example.invalid"
    error_message = "Keep backend configuration aligned with the offline renderer."
  }
  assert {
    condition = length(google_storage_bucket.state) == 2 && alltrue([for root, b in google_storage_bucket.state :
    b.name == "ff-state-personal-demo42-${root}" && b.project == local.projects.state && b.location == "AUSTRALIA-SOUTHEAST1" && b.uniform_bucket_level_access && b.public_access_prevention == "enforced" && b.versioning[0].enabled && b.soft_delete_policy[0].retention_duration_seconds == 604800 && !b.force_destroy && b.deletion_policy == "PREVENT" && length(b.retention_policy) == 0])
    error_message = "Private, versioned, recoverable state is required for both roots."
  }
  assert {
    condition     = alltrue([for b in google_storage_bucket.state : length(b.lifecycle_rule) == 1 && alltrue([for r in b.lifecycle_rule : one(r.action).type == "Delete" && one(r.condition).with_state == "ARCHIVED" && one(r.condition).days_since_noncurrent_time == 30 && one(r.condition).num_newer_versions == 5])])
    error_message = "Never expire live state or locks."
  }
  assert {
    condition     = alltrue([for k, w in google_storage_bucket_iam_member.writer : w.member == "serviceAccount:${k}@example.invalid" && w.role == "roles/storage.objectAdmin" && w.bucket == google_storage_bucket.state[k].name && google_service_account.writer[k].account_id == "tf-${k}-state" && google_service_account.writer[k].project == local.projects.state])
    error_message = "Use separate bucket-scoped identities."
  }
  assert {
    condition     = alltrue([for k, audit in google_project_iam_audit_config.project : audit.project == local.projects[k] && audit.service == "allServices" && toset([for a in audit.audit_log_config : a.log_type]) == toset(["ADMIN_READ", "DATA_READ", "DATA_WRITE"])])
    error_message = "Audit state reads and writes."
  }
}

run "key_isolation" {
  command = plan
  override_resource {
    target          = google_kms_crypto_key.state["bootstrap"]
    override_during = plan
    values          = { id = "projects/ff-state-personal-demo42/locations/australia-southeast1/keyRings/terraform-state/cryptoKeys/tf-bootstrap" }
  }
  override_resource {
    target          = google_kms_crypto_key.state["hosting"]
    override_during = plan
    values          = { id = "projects/ff-state-personal-demo42/locations/australia-southeast1/keyRings/terraform-state/cryptoKeys/tf-hosting" }
  }
  assert {
    condition = google_kms_key_ring.state.location == "australia-southeast1" && alltrue([for k, b in google_storage_bucket.state :
    b.encryption[0].default_kms_key_name == google_kms_crypto_key.state[k].id && google_kms_crypto_key.state[k].rotation_period == "7776000s" && google_kms_crypto_key_iam_member.storage[k].crypto_key_id == google_kms_crypto_key.state[k].id && google_kms_crypto_key_iam_member.storage[k].role == "roles/cloudkms.cryptoKeyEncrypterDecrypter"])
    error_message = "Each Sydney bucket must use its own rotating key."
  }
}
