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
    condition     = length(google_cloud_run_v2_service.slot) == 2 && alltrue([for s in google_cloud_run_v2_service.slot : s.ingress == "INGRESS_TRAFFIC_INTERNAL_ONLY" && length(s.template[0].containers) == 2 && s.template[0].vpc_access[0].egress == "ALL_TRAFFIC"])
    error_message = "Private paired slots required."
  }
  assert {
    condition     = !google_sql_database_instance.staging.settings[0].ip_configuration[0].ipv4_enabled && google_sql_database_instance.staging.settings[0].backup_configuration[0].backup_retention_settings[0].retained_backups == 14 && google_sql_database_instance.staging.settings[0].backup_configuration[0].point_in_time_recovery_enabled && google_sql_database_instance.staging.deletion_protection
    error_message = "Unsafe DB exposure or recovery policy."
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
