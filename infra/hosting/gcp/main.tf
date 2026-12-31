locals {
  region   = "australia-southeast1"
  network  = "projects/${var.project}/global/networks/ff-staging"
  subnet   = "projects/${var.project}/regions/${local.region}/subnetworks/ff-staging"
  slots    = local.paired ? toset(["blue", "green"]) : toset(["blue"])
  registry = "${local.region}-docker.pkg.dev/${var.project}/footballfan"
}
variable "images" {
  type = map(object({ web = string, api = string, worker = string }))
  validation {
    condition     = toset(keys(var.images)) == local.slots && (!local.paired || try(var.images["blue"] != var.images["green"], false)) && alltrue(flatten([for slot in values(var.images) : [for role, image in slot : can(regex("^${replace(local.registry, ".", "[.]")}/${role}@sha256:[0-9a-f]{64}$", image))]]))
    error_message = "Supply the expected verified Sydney Artifact Registry digest sets."
  }
}
variable "active_slot" {
  type = string
  validation {
    condition     = contains(local.slots, var.active_slot)
    error_message = "Choose blue or green."
  }
}
variable "db_secret_version" {
  type = string
  validation {
    condition     = can(regex("^[1-9][0-9]*$", var.db_secret_version))
    error_message = "Pin the restricted database URL secret version."
  }
}
resource "google_sql_database_instance" "staging" {
  depends_on          = [google_service_networking_connection.sql, google_compute_subnetwork.application]
  name                = "ff-staging"
  region              = local.region
  database_version    = "POSTGRES_17"
  deletion_protection = true
  settings {
    edition                     = "ENTERPRISE"
    tier                        = try(local.capacity.tier, "db-custom-2-7680")
    availability_type           = try(local.capacity.ha, true) ? "REGIONAL" : "ZONAL"
    disk_size                   = try(local.capacity.storage, 20)
    disk_autoresize             = var.profile == null ? true : false
    deletion_protection_enabled = true
    database_flags {
      name  = "log_temp_files"
      value = "0"
    }
    database_flags {
      name  = "log_connections"
      value = "on"
    }
    database_flags {
      name  = "log_lock_waits"
      value = "on"
    }
    database_flags {
      name  = "log_disconnections"
      value = "on"
    }
    database_flags {
      name  = "log_checkpoints"
      value = "on"
    }
    dynamic "database_flags" {
      for_each = var.private_sql == null ? [] : [var.private_sql.connection_limit]
      content {
        name  = "max_connections"
        value = tostring(database_flags.value)
      }
    }
    ip_configuration {
      server_ca_mode     = var.private_sql == null ? null : "GOOGLE_MANAGED_CAS_CA"
      allocated_ip_range = var.private_sql == null ? null : google_compute_global_address.sql[0].name
      ipv4_enabled       = false
      private_network    = local.network
      ssl_mode           = "ENCRYPTED_ONLY"
    }
    backup_configuration {
      location                       = var.profile == "personal" ? local.region : null
      enabled                        = true
      point_in_time_recovery_enabled = true
      transaction_log_retention_days = 7
      backup_retention_settings {
        retained_backups = try(local.capacity.backupDays, 14)
        retention_unit   = "COUNT"
      }
    }
  }
  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = terraform.workspace == "default"
      error_message = "Use a dedicated staging backend and the default workspace."
    }
  }
}
resource "google_cloud_run_v2_service" "slot" {
  depends_on          = [google_secret_manager_secret_iam_member.reader]
  labels              = var.profile == "beta" ? { expires = formatdate("YYYYMMDDhhmm", var.expires_at) } : {}
  for_each            = local.slots
  name                = "ff-${each.key}"
  location            = local.region
  ingress             = "INGRESS_TRAFFIC_INTERNAL_ONLY"
  deletion_protection = true
  template {
    service_account                  = "ff-app@${var.project}.iam.gserviceaccount.com"
    max_instance_request_concurrency = try(local.capacity.concurrency, null)
    scaling {
      min_instance_count = var.spend_hold ? 0 : try(local.capacity.min, 0)
      max_instance_count = try(local.capacity.max, 3)
    }
    vpc_access {
      egress = "ALL_TRAFFIC"
      network_interfaces {
        network    = local.network
        subnetwork = local.subnet
      }
    }
    containers {
      dynamic "env" {
        for_each = local.runtime_env
        content {
          name  = env.key
          value = env.value
        }
      }
      name  = "web"
      image = var.images[each.key].web
      dynamic "resources" {
        for_each = var.profile == null ? [] : [1]
        content {
          limits   = { cpu = tostring(local.capacity.cpu), memory = "${local.capacity.webMiB}Mi" }
          cpu_idle = true
        }
      }
      depends_on = ["api"]
      ports { container_port = 3000 }
      env {
        name  = "FF_STAGING_SLOT"
        value = each.key
      }
      env {
        name  = "FF_LOCAL_API"
        value = "true"
      }
      env {
        name  = "API_ORIGIN"
        value = "http://127.0.0.1:3001"
      }
    }
    containers {
      dynamic "env" {
        for_each = merge(local.runtime_env, local.identity_env, local.db_env)
        content {
          name  = env.key
          value = env.value
        }
      }
      name  = "api"
      image = var.images[each.key].api
      dynamic "env" {
        for_each = local.identity_secrets
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = env.value.name
              version = env.value.version
            }
          }
        }
      }
      dynamic "resources" {
        for_each = var.profile == null ? [] : [1]
        content {
          limits   = { cpu = tostring(local.capacity.cpu), memory = "${local.capacity.apiMiB}Mi" }
          cpu_idle = true
        }
      }
      env {
        name  = "WEB_ORIGIN"
        value = var.profile == "personal" ? "https://personal.footballfan.com.au" : "https://staging.footballfan.com.au"
      }
      env {
        name  = "FF_RANKING_MODE"
        value = "external"
      }
      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = "ff-runtime-db"
            version = var.db_secret_version
          }
        }
      }
      startup_probe {
        period_seconds    = 5
        failure_threshold = 12
        timeout_seconds   = 3
        http_get {
          port = 3001
          path = var.profile == "personal" ? "/api/v1/health" : "/api/v1/ready"
        }
      }
    }
  }
}
resource "google_compute_region_network_endpoint_group" "slot" {
  for_each              = local.paired ? local.slots : toset([])
  name                  = "ff-${each.key}"
  region                = local.region
  network_endpoint_type = "SERVERLESS"
  cloud_run { service = google_cloud_run_v2_service.slot[each.key].name }
}
resource "google_compute_region_backend_service" "slot" {
  for_each              = local.paired ? local.slots : toset([])
  name                  = "ff-${each.key}"
  region                = local.region
  protocol              = "HTTP"
  load_balancing_scheme = "INTERNAL_MANAGED"
  backend { group = google_compute_region_network_endpoint_group.slot[each.key].id }
}
resource "google_compute_region_url_map" "staging" {
  count           = local.paired ? 1 : 0
  name            = "ff-staging"
  region          = local.region
  default_service = google_compute_region_backend_service.slot[var.active_slot].self_link
  dynamic "host_rule" {
    for_each = local.slots
    content {
      hosts        = ["${host_rule.key}.staging.footballfan.com.au"]
      path_matcher = host_rule.key
    }
  }
  dynamic "path_matcher" {
    for_each = local.slots
    content {
      name            = path_matcher.key
      default_service = google_compute_region_backend_service.slot[path_matcher.key].self_link
    }
  }
  lifecycle { prevent_destroy = true }
}
