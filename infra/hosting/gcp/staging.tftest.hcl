mock_provider "google" {}
variables {
  project           = "ff-staging-example"
  active_slot       = "blue"
  db_secret_version = "2"
  images            = { for slot in ["blue", "green"] : slot => { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256("${slot}-${role}")}" } }
}
run "database_diagnostics" {
  command = plan
  assert {
    condition = alltrue([for name, value in {
      log_temp_files     = "0"
      log_connections    = "on"
      log_lock_waits     = "on"
      log_disconnections = "on"
      log_checkpoints    = "on"
    } : anytrue([for flag in google_sql_database_instance.staging.settings[0].database_flags : flag.name == name && flag.value == value])])
    error_message = "Cloud SQL must log connections, disconnections, lock waits, checkpoints and all temporary files."
  }
}
run "staging" {
  command = plan
  assert {
    condition     = length(google_logging_project_bucket_config.application) == 0
    error_message = "Unexpected staging logging scope, location or retention."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : one([for e in s.template[0].containers[1].env : e.value if e.name == "WEB_ORIGIN"]) == "https://staging.footballfan.com.au"])
    error_message = "Wrong browser origin for staging."
  }
  assert {
    condition     = length(google_cloud_run_v2_service.slot) == 2 && alltrue([for s in google_cloud_run_v2_service.slot : s.ingress == "INGRESS_TRAFFIC_INTERNAL_ONLY" && length(s.template[0].containers) == 2 && s.template[0].vpc_access[0].egress == "ALL_TRAFFIC"])
    error_message = "Private paired slots required."
  }
  assert {
    condition     = !google_sql_database_instance.staging.settings[0].ip_configuration[0].ipv4_enabled && google_sql_database_instance.staging.settings[0].backup_configuration[0].backup_retention_settings[0].retained_backups == 14 && google_sql_database_instance.staging.settings[0].backup_configuration[0].point_in_time_recovery_enabled && google_sql_database_instance.staging.deletion_protection
    error_message = "Unsafe DB exposure or recovery policy."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : s.template[0].containers[1].startup_probe[0].http_get[0].path == "/api/v1/ready" && s.template[0].containers[1].startup_probe[0].http_get[0].port == 3001])
    error_message = "Unexpected API startup probe for staging."
  }
}
run "deny_target" {
  command = plan
  variables { active_slot = "production" }
  expect_failures = [var.active_slot]
}
run "deny_tags" {
  command = plan
  variables { images = { for slot in ["blue", "green"] : slot => { web = "latest", api = "latest", worker = "latest" } } }
  expect_failures = [var.images]
}

run "no_workers_by_default" {
  command = plan
  assert {
    condition     = length(google_cloud_run_v2_job.batch) == 0 && length(google_cloud_run_v2_worker_pool.ranking) == 0
    error_message = "Jobs must opt in."
  }
}
run "paused_jobs" {
  command = plan
  variables { job_slot = "green" }
  assert {
    condition     = length(google_cloud_scheduler_job.batch) == 2 && alltrue([for j in google_cloud_scheduler_job.batch : j.paused]) && google_cloud_run_v2_worker_pool.ranking[0].scaling[0].manual_instance_count == 0
    error_message = "Never start workers during preparation."
  }
}

run "monthly_budget" {
  command = plan
  variables {
    billing = { account = "AAAAAA-BBBBBB-CCCCCC", project_number = "123456789012", currency = "AUD", monthly = 400, channel = "projects/ff-staging-example/notificationChannels/1234" }
  }
  assert {
    condition     = length(google_billing_budget.staging[0].threshold_rules) == 3 && google_billing_budget.staging[0].budget_filter[0].calendar_period == "MONTH"
    error_message = "Monthly thresholds missing."
  }
}
run "invalid_budget" {
  command = plan
  variables {
    billing = { account = "AAAAAA-BBBBBB-CCCCCC", project_number = "123456789012", currency = "AUD", monthly = 0, channel = "projects/ff-staging-example/notificationChannels/1234" }
  }
  expect_failures = [var.billing]
}

run "personal" {
  command = plan
  assert {
    condition = length(google_logging_project_bucket_config.application) == 1 && alltrue([
      for bucket in google_logging_project_bucket_config.application :
      bucket.project == var.project && bucket.location == "australia-southeast1" && bucket.bucket_id == "_Default" && bucket.retention_days == 14
    ])
    error_message = "Unexpected personal logging scope, location or retention."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : one([for e in s.template[0].containers[1].env : e.value if e.name == "WEB_ORIGIN"]) == "https://personal.footballfan.com.au"])
    error_message = "Wrong browser origin for personal."
  }
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  assert {
    condition     = length(google_cloud_run_v2_service.slot) == 1 && google_cloud_run_v2_service.slot["blue"].template[0].scaling[0].min_instance_count == 0 && google_cloud_run_v2_service.slot["blue"].template[0].scaling[0].max_instance_count == 2 && length(google_compute_region_url_map.staging) == 0 && length(google_compute_region_backend_service.slot) == 0 && google_sql_database_instance.staging.settings[0].tier == "db-f1-micro" && google_sql_database_instance.staging.settings[0].availability_type == "ZONAL" && google_sql_database_instance.staging.settings[0].disk_size == 10
    error_message = "Unexpected personal capacity or load balancer."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : s.template[0].containers[1].startup_probe[0].http_get[0].path == "/api/v1/health" && s.template[0].containers[1].startup_probe[0].http_get[0].port == 3001])
    error_message = "Unexpected API startup probe for personal."
  }
}
run "no_local" {
  command = plan
  variables { profile = "local" }
  expect_failures = [var.profile]
}

run "personal_jobs" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    job_slot                 = "blue"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  assert {
    condition     = length(google_cloud_run_v2_worker_pool.ranking) == 0 && length(google_cloud_run_v2_job.batch) == 3 && google_cloud_scheduler_job.batch["ranking"].schedule == "10-59/30 * * * *" && google_cloud_scheduler_job.batch["delivery"].schedule == "4-59/15 * * * *" && google_cloud_scheduler_job.batch["poll"].schedule == "0-59/30 * * * *" && alltrue([for j in google_cloud_run_v2_job.batch : j.template[0].template[0].containers[0].resources[0].limits["memory"] == "512Mi" && j.template[0].template[0].containers[0].resources[0].limits["cpu"] == "1"]) && alltrue([for j in google_cloud_scheduler_job.batch : j.paused]) && google_cloud_run_v2_job.batch["delivery"].template[0].template[0].timeout == "120s"
    error_message = "Personal jobs must be staggered, finite and paused."
  }
  assert {
    condition     = local.capacity.deliveryBatch >= 90 && local.offsets.delivery + ceil(local.capacity.timeout / 60) <= 15 && local.periods.poll % local.periods.delivery == 0 && local.offsets.poll == 0 && local.offsets.delivery > ceil(local.capacity.timeout / 60) && local.offsets.ranking - local.offsets.delivery > ceil(local.capacity.timeout / 60) && local.offsets.delivery + local.periods.delivery - local.offsets.ranking > ceil(local.capacity.timeout / 60)
    error_message = "Keep the first 90 of 100 observations within 15 minutes and reserve separate job windows."
  }
}

run "personal_budget_owned_by_bootstrap" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  assert {
    condition     = google_logging_project_bucket_config.application[0].retention_days == 14 && local.runtime_env.FF_TRACE_RATIO == "0.01"
    error_message = "Check profile log retention and sampling."
  }
  assert {
    condition     = length(google_billing_budget.staging) == 0
    error_message = "Personal hosting must not duplicate bootstrap billing."
  }
}

run "reject_duplicate_personal_budget" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    billing                  = { account = "AAAAAA-BBBBBB-CCCCCC", project_number = "123456789012", currency = "AUD", state_number = "123456789013", monthly = 40, channel = "projects/ff-staging-example/notificationChannels/1234" }
  }
  expect_failures = [var.billing]
}

run "beta" {
  command = plan
  assert {
    condition = length(google_logging_project_bucket_config.application) == 1 && alltrue([
      for bucket in google_logging_project_bucket_config.application :
      bucket.project == var.project && bucket.location == "australia-southeast1" && bucket.bucket_id == "_Default" && bucket.retention_days == 30
    ])
    error_message = "Unexpected beta logging scope, location or retention."
  }
  variables {
    profile    = "beta"
    expires_at = timeadd(timestamp(), "24h")
    job_slot   = "blue"
    images     = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  assert {
    condition     = google_sql_database_instance.staging.settings[0].tier == "db-g1-small" && google_cloud_run_v2_service.slot["blue"].template[0].scaling[0].max_instance_count == 5 && length(google_cloud_run_v2_job.batch) == 3 && google_cloud_scheduler_job.batch["delivery"].schedule == "* * * * *"
    error_message = "Beta temporary capacity mismatch."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : s.template[0].containers[1].startup_probe[0].http_get[0].path == "/api/v1/ready" && s.template[0].containers[1].startup_probe[0].http_get[0].port == 3001])
    error_message = "Unexpected API startup probe for beta."
  }
}
run "expired" {
  command = plan
  variables {
    profile    = "beta"
    expires_at = "2020-01-01T00:00:00Z"
    images     = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  expect_failures = [var.expires_at]
}

run "production_rehearsal" {
  command = plan
  assert {
    condition = length(google_logging_project_bucket_config.application) == 1 && alltrue([
      for bucket in google_logging_project_bucket_config.application :
      bucket.project == var.project && bucket.location == "australia-southeast1" && bucket.bucket_id == "_Default" && bucket.retention_days == 90
    ])
    error_message = "Unexpected production_rehearsal logging scope, location or retention."
  }
  variables {
    profile     = "production"
    job_slot    = "green"
    active_slot = "green"
  }
  assert {
    condition     = google_sql_database_instance.staging.settings[0].availability_type == "REGIONAL" && google_sql_database_instance.staging.settings[0].backup_configuration[0].point_in_time_recovery_enabled && google_sql_database_instance.staging.settings[0].disk_size == 50 && length(google_compute_region_url_map.staging) == 1 && length(google_cloud_run_v2_service.slot) == 2 && alltrue([for svc in google_cloud_run_v2_service.slot : svc.template[0].scaling[0].min_instance_count == 1 && svc.deletion_protection])
    error_message = "Require recovery and two warm protected slots."
  }
  assert {
    condition     = length(google_cloud_run_v2_job.batch) == 2 && length(google_cloud_run_v2_worker_pool.ranking) == 1 && google_cloud_run_v2_worker_pool.ranking[0].scaling[0].manual_instance_count == 0
    error_message = "One parked continuous ranking pool with no duplicate ranking job."
  }
  assert {
    condition     = alltrue([for s in google_cloud_run_v2_service.slot : s.template[0].containers[1].startup_probe[0].http_get[0].path == "/api/v1/ready" && s.template[0].containers[1].startup_probe[0].http_get[0].port == 3001])
    error_message = "Unexpected API startup probe for production_rehearsal."
  }
}

run "wrong_budget" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    billing                  = { account = "AAAAAA-BBBBBB-CCCCCC", project_number = "123456789012", currency = "AUD", monthly = 100, channel = "projects/ff-staging-example/notificationChannels/1234" }
  }
  expect_failures = [var.billing]
}
run "beta_missing_expiry" {
  command = plan
  variables {
    profile = "beta"
    images  = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
  }
  expect_failures = [var.expires_at]
}

run "provider_opt_in" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    identity                 = { client_id = "fixture.apps.googleusercontent.com", identity_version = "2", secret_version = "3", google_version = "4", session_version = "1", community_version = "1", editor_version = "1" }
  }
  assert {
    condition     = alltrue([for c in google_cloud_run_v2_service.slot["blue"].template[0].containers : c.name == "api" ? length([for e in c.env : e if contains(keys(merge(local.identity_env, local.identity_secrets)), e.name)]) == 7 : length([for e in c.env : e if contains(keys(merge(local.identity_env, local.identity_secrets)), e.name)]) == 0])
    error_message = "Only the API receives managed identity settings."
  }
}
run "reject_insecure_provider" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    identity                 = { client_id = "fixture.apps.googleusercontent.com", identity_version = "2", secret_version = "3", google_version = "latest", session_version = "1", community_version = "1", editor_version = "1" }
  }
  expect_failures = [var.identity]
}

run "personal_launch_secret_inventory" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    rotation                 = { oldest_issued_at = timeadd(timestamp(), "-24h"), job_versions = {} }
    identity                 = { client_id = "fixture.apps.googleusercontent.com", identity_version = "2", secret_version = "3", google_version = "4", session_version = "1", community_version = "1", editor_version = "1" }
  }
  assert {
    condition     = toset(keys(google_secret_manager_secret_iam_member.reader)) == toset(["ff-runtime-db", "ff-session-db", "ff-community-db", "ff-editor-db", "ff-google-secret", "ff-identity-db", "ff-identity-secret"]) && alltrue([for role in values(local.readers) : role == "app"])
    error_message = "Personal launch expects seven application secrets and no job credentials."
  }
}

run "scoped_rotation" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    job_slot                 = "blue"
    rotation                 = { oldest_issued_at = timeadd(timestamp(), "-24h"), job_versions = { poll = "4", delivery = "6", ranking = "8" } }
    identity                 = { client_id = "fixture.apps.googleusercontent.com", identity_version = "2", secret_version = "3", google_version = "4", session_version = "1", community_version = "1", editor_version = "1" }
  }
  assert {
    condition     = length(google_service_account.runtime) == 5 && length(google_cloud_run_v2_job_iam_member.scheduled) == 3 && length(google_secret_manager_secret_iam_member.reader) == 10 && alltrue([for name, role in local.readers : role == "app" ? contains(["ff-runtime-db", "ff-session-db", "ff-community-db", "ff-editor-db", "ff-google-secret", "ff-identity-db", "ff-identity-secret"], name) : name == "ff-${role}-db"]) && alltrue([for b in google_secret_manager_secret_iam_member.reader : b.role == "roles/secretmanager.secretAccessor"])
    error_message = "Limit readers by secret and scheduler by job."
  }
}
run "expired_rotation" {
  command = plan
  variables {
    profile  = "production"
    rotation = { oldest_issued_at = "2020-01-01T00:00:00Z", job_versions = {} }
  }
  expect_failures = [var.rotation]
}

run "private_postgres" {
  command = plan
  variables {
    profile     = "production"
    private_sql = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 600 }
  }
  assert {
    condition     = local.connection_floor == 582 && google_compute_subnetwork.application[0].private_ip_google_access && !google_compute_network.private[0].auto_create_subnetworks && google_sql_database_instance.staging.settings[0].ip_configuration[0].server_ca_mode == "GOOGLE_MANAGED_CAS_CA" && google_sql_database_instance.staging.settings[0].ip_configuration[0].allocated_ip_range == "ff-private-services" && anytrue([for f in google_sql_database_instance.staging.settings[0].database_flags : f.name == "max_connections" && f.value == "600"])
    error_message = "Require private services access, shared CA and bounded connections."
  }
}
run "insufficient_connections" {
  command = plan
  variables {
    profile     = "production"
    private_sql = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 40 }
  }
  expect_failures = [var.private_sql]
}

run "private_https" {
  command = plan
  variables {
    profile       = "production"
    private_sql   = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 600 }
    private_https = { vip = "10.82.0.20", certificate = "ff-staging-v2" }
  }
  assert {
    condition     = google_dns_managed_zone.staging[0].visibility == "private" && length(google_dns_record_set.staging) == 3 && alltrue([for r in google_dns_record_set.staging : r.ttl == 60 && one(r.rrdatas) == "10.82.0.20"]) && google_compute_region_ssl_policy.staging[0].min_tls_version == "TLS_1_2" && google_compute_forwarding_rule.staging[0].load_balancing_scheme == "INTERNAL_MANAGED" && google_compute_forwarding_rule.staging[0].port_range == "443"
    error_message = "Serve staging only on approved private HTTPS."
  }
}
run "deny_external_dns" {
  command = plan
  variables {
    profile       = "production"
    private_sql   = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 600 }
    private_https = { vip = "8.8.8.8", certificate = "ff-staging-v2" }
  }
  expect_failures = [var.private_https]
}

run "emergency_hold" {
  command = plan
  variables {
    profile    = "production"
    job_slot   = "blue"
    spend_hold = true
    billing    = { account = "AAAAAA-BBBBBB-CCCCCC", project_number = "123456789012", state_number = "123456789013", currency = "AUD", monthly = 500, channel = "projects/ff-staging-example/notificationChannels/1234" }
  }
  assert {
    condition     = google_billing_budget.staging[0].budget_filter[0].credit_types_treatment == "INCLUDE_ALL_CREDITS" && length(google_billing_budget.staging[0].budget_filter[0].projects) == 2 && anytrue([for t in google_billing_budget.staging[0].threshold_rules : t.spend_basis == "FORECASTED_SPEND" && t.threshold_percent == 1]) && local.runtime_env.FF_SPEND_HOLD == "true" && alltrue([for s in google_cloud_run_v2_service.slot : s.template[0].scaling[0].min_instance_count == 0]) && alltrue([for j in google_cloud_scheduler_job.batch : j.paused]) && google_cloud_run_v2_worker_pool.ranking[0].scaling[0].manual_instance_count == 0 && google_sql_database_instance.staging.deletion_protection
    error_message = "Hold must cover both slots, preserve data and stop scheduled workers."
  }
}

run "block_missing" {
  command = plan
  variables {
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_budget_delivery = null
  }
  expect_failures = [var.personal_budget_delivery]
}

run "block_wrong_project" {
  command = plan
  variables {
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_budget_delivery = { project = "ff-staging-other", role_email_received = true, channel_email_received = true, rules_restored = true }
  }
  expect_failures = [var.personal_budget_delivery]
}

run "block_role_email_received" {
  command = plan
  variables {
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = false, channel_email_received = true, rules_restored = true }
  }
  expect_failures = [var.personal_budget_delivery]
}

run "block_channel_email_received" {
  command = plan
  variables {
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = false, rules_restored = true }
  }
  expect_failures = [var.personal_budget_delivery]
}

run "block_rules_restored" {
  command = plan
  variables {
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = false }
  }
  expect_failures = [var.personal_budget_delivery]
}

run "personal_sql_36" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 36 }
  }
  expect_failures = [var.private_sql]
}

run "personal_sql_48" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 48 }
  }
  expect_failures = [var.private_sql]
}

run "personal_sql_53" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 53 }
  }
  expect_failures = [var.private_sql]
}

run "personal_sql_54" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 54 }
  }
  assert {
    condition     = local.connection_floor == 54 && anytrue([for f in google_sql_database_instance.staging.settings[0].database_flags : f.name == "max_connections" && f.value == "54"])
    error_message = "Personal SQL floor and instance flag must agree."
  }
}

run "personal_sql_59" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    job_slot                 = "blue"
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 59 }
  }
  expect_failures = [var.private_sql]
}

run "personal_sql_60" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    job_slot                 = "blue"
    private_sql              = { ca_pem = "-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----", connection_limit = 60 }
  }
  assert {
    condition     = local.connection_floor == 60 && anytrue([for f in google_sql_database_instance.staging.settings[0].database_flags : f.name == "max_connections" && f.value == "60"])
    error_message = "Personal SQL floor and instance flag must agree."
  }
}


run "personal_maintenance" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_maintenance     = true
  }
  assert {
    condition     = alltrue([for c in google_cloud_run_v2_service.slot["blue"].template[0].containers : one([for e in c.env : e.value if e.name == "FF_MAINTENANCE"]) == "true"])
    error_message = "Hold both containers."
  }
}
run "maintenance_rejects_jobs" {
  command = plan
  variables {
    personal_budget_delivery = { project = "ff-staging-example", role_email_received = true, channel_email_received = true, rules_restored = true }
    profile                  = "personal"
    images                   = { blue = { for role in ["web", "api", "worker"] : role => "australia-southeast1-docker.pkg.dev/ff-staging-example/footballfan/${role}@sha256:${sha256(role)}" } }
    personal_maintenance     = true
    job_slot                 = "blue"
  }
  expect_failures = [var.personal_maintenance]
}
run "maintenance_rejects_legacy" {
  command = plan
  variables { personal_maintenance = true }
  expect_failures = [var.personal_maintenance]
}
