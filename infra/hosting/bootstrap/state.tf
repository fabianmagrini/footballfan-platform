locals {
  roots = toset(["bootstrap", "hosting"])
}
resource "google_storage_bucket" "state" {
  for_each                    = local.roots
  project                     = google_project.isolated["state"].project_id
  name                        = "${local.projects.state}-${each.key}"
  location                    = "AUSTRALIA-SOUTHEAST1"
  storage_class               = "STANDARD"
  labels                      = merge(local.labels, { purpose = each.key })
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false
  deletion_policy             = "PREVENT"
  encryption { default_kms_key_name = google_kms_crypto_key.state[each.key].id }
  versioning { enabled = true }
  soft_delete_policy { retention_duration_seconds = 604800 }
  # Retain recent generations without pinning live state or lock objects.
  lifecycle_rule {
    action { type = "Delete" }
    condition {
      with_state                 = "ARCHIVED"
      days_since_noncurrent_time = 30
      num_newer_versions         = 5
    }
  }
  lifecycle { prevent_destroy = true }
  depends_on = [google_kms_crypto_key_iam_member.storage]
}

resource "google_service_account" "writer" {
  for_each     = local.roots
  project      = google_project.isolated["state"].project_id
  account_id   = "tf-${each.key}-state"
  display_name = "Terraform ${each.key} state writer"
  depends_on   = [google_project_service.required["state/iam"]]
}
resource "google_storage_bucket_iam_member" "writer" {
  for_each = local.roots
  bucket   = google_storage_bucket.state[each.key].name
  role     = "roles/storage.objectAdmin"
  member   = "serviceAccount:${google_service_account.writer[each.key].email}"
}
resource "google_project_iam_audit_config" "project" {
  for_each = local.projects
  project  = google_project.isolated[each.key].project_id
  service  = "allServices"
  audit_log_config { log_type = "ADMIN_READ" }
  audit_log_config { log_type = "DATA_READ" }
  audit_log_config { log_type = "DATA_WRITE" }
  depends_on = [google_project_service.required]
}

output "backends" {
  value = { for root, bucket in google_storage_bucket.state : root => {
    bucket                      = bucket.name
    prefix                      = "footballfan/staging/${var.profile}/${root}"
    impersonate_service_account = google_service_account.writer[root].email
  } }
}
