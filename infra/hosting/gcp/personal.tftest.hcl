mock_provider "google" {}
variables {
  project                  = "ff-staging-personal-abcd1234"
  profile                  = "personal"
  active_slot              = "blue"
  db_secret_version        = "1"
  images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-personal-abcd1234/footballfan/${role}@sha256:${sha256(role)}" } }
  personal_budget_delivery = { project = "ff-staging-personal-abcd1234", role_email_received = true, channel_email_received = true, rules_restored = true }
  identity                 = { client_id = "fixture.apps.googleusercontent.com", identity_version = "2", secret_version = "3", google_version = "4", session_version = "1", community_version = "1", editor_version = "1" }
  rotation                 = { oldest_issued_at = timeadd(timestamp(), "-24h"), job_versions = {} }
  private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 54 }
  personal_maintenance     = true
}
run "personal_closed_launch" {
  command = plan
  assert {
    condition     = length(google_cloud_run_v2_service.slot) == 1 && google_cloud_run_v2_service.slot["blue"].ingress == "INGRESS_TRAFFIC_INTERNAL_ONLY" && google_cloud_run_v2_service.slot["blue"].template[0].vpc_access[0].egress == "ALL_TRAFFIC" && google_cloud_run_v2_service.slot["blue"].template[0].max_instance_request_concurrency == 20 && google_cloud_run_v2_service.slot["blue"].template[0].scaling[0].max_instance_count == 2 && google_cloud_run_v2_service.slot["blue"].template[0].scaling[0].min_instance_count == 0 && alltrue([for c in google_cloud_run_v2_service.slot["blue"].template[0].containers : one([for e in c.env : e.value if e.name == "FF_MAINTENANCE"]) == "true" && c.image == var.images.blue[c.name]])
    error_message = "Start one private held slot with pinned images."
  }
  assert {
    condition     = length(google_cloud_run_v2_job.batch) == 0 && length(google_cloud_scheduler_job.batch) == 0 && length(google_cloud_run_v2_worker_pool.ranking) == 0 && length(google_billing_budget.staging) == 0 && length(google_dns_managed_zone.staging) == 0 && length(google_compute_region_url_map.staging) == 0 && length(google_secret_manager_secret_iam_member.reader) == 7 && length(google_service_account.runtime) == 1
    error_message = "Do not activate jobs, duplicate billing, create staging DNS or grant worker access."
  }
  assert {
    condition     = local.connection_floor == 54 && google_sql_database_instance.staging.settings[0].backup_configuration[0].location == "australia-southeast1" && google_compute_subnetwork.application[0].private_ip_google_access && google_sql_database_instance.staging.deletion_protection && !google_sql_database_instance.staging.settings[0].ip_configuration[0].ipv4_enabled && google_sql_database_instance.staging.settings[0].ip_configuration[0].ssl_mode == "ENCRYPTED_ONLY" && google_sql_database_instance.staging.settings[0].backup_configuration[0].point_in_time_recovery_enabled && google_sql_database_instance.staging.settings[0].backup_configuration[0].backup_retention_settings[0].retained_backups == 14
    error_message = "Require protected, private PostgreSQL with the reviewed no-job floor."
  }
}
run "deny_foreign_registry" {
  command = plan
  variables {
    images = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-personal-deadbeef/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  expect_failures = [var.images]
}
run "deny_unpinned_runtime_secret" {
  command = plan
  variables { db_secret_version = "latest" }
  expect_failures = [var.db_secret_version]
}
run "deny_extra_worker_grants" {
  command = plan
  variables { rotation = { oldest_issued_at = timeadd(timestamp(), "-24h"), job_versions = { poll = "2" } } }
  expect_failures = [var.rotation]
}
run "deny_key_as_ca" {
  command = plan
  variables { private_sql = { ca_pem = "-----BEGIN CERTIFICATE-----\nPRIVATE KEY\n-----END CERTIFICATE-----", connection_limit = 54 } }
  expect_failures = [var.private_sql]
}
run "deny_misbound_budget" {
  command = plan
  variables { personal_budget_delivery = { project = "ff-staging-personal-deadbeef", role_email_received = true, channel_email_received = true, rules_restored = true } }
  expect_failures = [var.personal_budget_delivery]
}
