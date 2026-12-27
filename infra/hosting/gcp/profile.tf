variable "profile" {
  type        = string
  default     = null
  description = "Capacity only. Null preserves the original staging configuration."
  validation {
    condition     = var.profile == null ? true : contains(["personal", "beta", "production"], var.profile)
    error_message = "Local and unknown profiles cannot target GCP."
  }
}
locals {
  profiles    = jsondecode(file("${path.module}/profiles.json"))
  capacity    = try(local.profiles[var.profile], null)
  paired      = try(local.capacity.slots == 2, true)
  runtime_env = var.profile == null ? {} : { FF_SPEND_HOLD = tostring(var.spend_hold), FF_PROFILE = var.profile, FF_TRACE_RATIO = tostring(local.capacity.trace) }
}
moved {
  from = google_compute_region_url_map.staging
  to   = google_compute_region_url_map.staging[0]
}

resource "google_logging_project_bucket_config" "application" {
  count          = var.profile == null ? 0 : 1
  project        = var.project
  location       = "global"
  bucket_id      = "_Default"
  retention_days = local.capacity.retention
}

variable "expires_at" {
  type    = string
  default = null
  validation {
    condition     = var.profile == "beta" ? try(timecmp(var.expires_at, plantimestamp()) > 0 && timecmp(var.expires_at, timeadd(plantimestamp(), "168h")) <= 0, false) : var.expires_at == null
    error_message = "Temporary beta staging needs a future RFC3339 expiry within seven days."
  }
}
