variable "job_slot" {
  type    = string
  default = null
  validation {
    condition     = var.job_slot == null ? true : contains(local.slots, var.job_slot)
    error_message = "Jobs require a reviewed slot."
  }
}
locals {
  jobs = merge(var.job_slot == null ? {} : {
    poll     = { role = "worker", script = "dist/ingest.js" }
    delivery = { role = "api", script = "dist/db/dispatch.js" }
  }, var.job_slot != null && try(local.capacity.rank > 0, false) ? { ranking = { role = "api", script = "dist/community/rank-once.js" } } : {})
  offsets = var.profile == "personal" ? { poll = 0, delivery = 4, ranking = 10 } : { poll = 2, delivery = 0, ranking = 1 }
  periods = { for name, job in local.jobs : name => try(local.capacity[name == "ranking" ? "rank" : name], 1) }
}
resource "google_cloud_run_v2_job" "batch" {
  depends_on = [google_secret_manager_secret_iam_member.reader]
  for_each   = local.jobs
  location   = local.region
  name       = "ff-${each.key}"
  template {
    task_count = 1
    template {
      service_account = "ff-${each.key}@${var.project}.iam.gserviceaccount.com"
      max_retries     = 0
      timeout         = "${try(local.capacity.timeout, 240)}s"
      vpc_access {
        egress = "ALL_TRAFFIC"
        network_interfaces {
          network    = local.network
          subnetwork = local.subnet
        }
      }
      containers {
        dynamic "resources" {
          for_each = var.profile == null ? [] : [1]
          content {
            limits = { cpu = "1", memory = "512Mi" }
          }
        }
        dynamic "env" {
          for_each = merge(local.runtime_env, local.db_env)
          content {
            name  = env.key
            value = env.value
          }
        }
        image = var.images[var.job_slot][each.value.role]
        args  = [each.value.script]
        env {
          name = "DATABASE_URL"
          value_source {
            secret_key_ref {
              secret  = "ff-${each.key}-db"
              version = try(var.rotation.job_versions[each.key], var.db_secret_version)
            }
          }
        }
        env {
          name  = "INGESTION_ENABLED"
          value = "false"
        }
      }
    }
  }
}
resource "google_cloud_scheduler_job" "batch" {
  for_each  = local.jobs
  name      = "ff-${each.key}"
  region    = local.region
  schedule  = local.periods[each.key] == 1 ? "* * * * *" : "${local.offsets[each.key]}-59/${local.periods[each.key]} * * * *"
  time_zone = "Etc/UTC"
  paused    = true
  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/projects/${var.project}/locations/${local.region}/jobs/${google_cloud_run_v2_job.batch[each.key].name}:run"
    oauth_token { service_account_email = "ff-scheduler@${var.project}.iam.gserviceaccount.com" }
  }
}
resource "google_cloud_run_v2_worker_pool" "ranking" {
  depends_on = [google_secret_manager_secret_iam_member.reader]
  count      = var.job_slot == null || try(local.capacity.rank > 0, false) ? 0 : 1
  location   = local.region
  name       = "ff-ranking"
  scaling {
    scaling_mode          = "MANUAL"
    manual_instance_count = 0
  }
  template {
    service_account = "ff-ranking@${var.project}.iam.gserviceaccount.com"
    vpc_access {
      egress = "ALL_TRAFFIC"
      network_interfaces {
        network    = local.network
        subnetwork = local.subnet
      }
    }
    containers {
      dynamic "resources" {
        for_each = var.profile == null ? [] : [1]
        content {
          limits = { cpu = "1", memory = "512Mi" }
        }
      }
      dynamic "env" {
        for_each = merge(local.runtime_env, local.db_env)
        content {
          name  = env.key
          value = env.value
        }
      }
      image = var.images[var.job_slot].api
      args  = ["dist/community/rank-worker.js"]
      env {
        name = "COMMUNITY_DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = "ff-ranking-db"
            version = try(var.rotation.job_versions["ranking"], var.db_secret_version)
          }
        }
      }
    }
  }
}
