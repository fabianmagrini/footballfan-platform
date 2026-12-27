variable "rotation" {
  description = "Opt in to scoped runtime IAM for pre-existing secrets. Track the oldest active credential."
  type        = object({ oldest_issued_at = string, job_versions = map(string) })
  default     = null
  validation {
    condition     = var.rotation == null ? true : try(var.profile != null && timecmp(var.rotation.oldest_issued_at, plantimestamp()) <= 0 && timecmp(timeadd(var.rotation.oldest_issued_at, "2160h"), plantimestamp()) > 0 && toset(keys(var.rotation.job_versions)) == local.job_accounts && alltrue([for v in values(var.rotation.job_versions) : can(regex("^[1-9][0-9]*$", v))]), false)
    error_message = "Require a named profile, active secrets younger than 90 days and one numeric version per worker."
  }
}
locals {
  job_accounts = var.job_slot == null ? toset([]) : toset(["ranking", "delivery", "poll"])
  readers      = var.rotation == null ? {} : merge({ "ff-runtime-db" = "app" }, { for _, s in local.identity_secrets : s.name => "app" }, { for j in local.job_accounts : "ff-${j}-db" => j })
  accounts     = setunion(toset(values(local.readers)), toset(var.rotation != null && var.job_slot != null ? ["scheduler"] : []))
}
resource "google_service_account" "runtime" {
  for_each   = local.accounts
  account_id = "ff-${each.key}"
  project    = var.project
}
resource "google_secret_manager_secret_iam_member" "reader" {
  for_each  = local.readers
  project   = var.project
  secret_id = each.key
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime[each.value].email}"
}
resource "google_cloud_run_v2_job_iam_member" "scheduled" {
  for_each = var.rotation == null ? {} : local.jobs
  project  = var.project
  location = local.region
  name     = google_cloud_run_v2_job.batch[each.key].name
  role     = "roles/run.invoker"
  member   = "serviceAccount:${google_service_account.runtime["scheduler"].email}"
}
