variable "github_environment_node_id" {
  description = "Reviewed GitHub environment node ID for this staging profile. Null omits federation."
  type        = string
  default     = null
  validation {
    condition     = var.github_environment_node_id == null ? true : can(regex("^[A-Za-z0-9_-]{8,128}$", var.github_environment_node_id))
    error_message = "Supply the exact GitHub environment node ID."
  }
}
variable "github_probe_enabled" {
  type     = bool
  default  = false
  nullable = false
  validation {
    condition     = !var.github_probe_enabled || var.github_environment_node_id != null
    error_message = "Activation requires an independently verified environment."
  }
}

locals {
  github             = jsondecode(file("${path.module}/github-claims.json"))
  github_environment = "gcp-staging-${var.profile}"
  github_subject     = "repo:${local.github.repository_owner}@${local.github.repository_owner_id}/footballfan-platform@${local.github.repository_id}:environment:${local.github_environment}"
  required_claims = merge(local.github, {
    environment         = local.github_environment
    environment_node_id = var.github_environment_node_id
    sub                 = local.github_subject
  })
  github_condition = join(" && ", concat(
    [for name, value in local.required_claims : "assertion.${name} == ${jsonencode(value)}"],
    ["string(assertion.ref_protected) == 'true'", "assertion.workflow_sha == assertion.sha"]
  ))
}

locals {
  federation_count = var.github_environment_node_id == null ? 0 : 1
  pool_path        = "projects/${google_project.isolated["hosting"].number}/locations/global/workloadIdentityPools/ff-github-probe"
  provider_path    = "${local.pool_path}/providers/github-actions"
}
resource "google_iam_workload_identity_pool" "github" {
  count                     = local.federation_count
  project                   = google_project.isolated["hosting"].project_id
  workload_identity_pool_id = "ff-github-probe"
  disabled                  = !var.github_probe_enabled
  depends_on                = [google_project_service.required]
}
resource "google_iam_workload_identity_pool_provider" "github" {
  count                              = local.federation_count
  project                            = google_project.isolated["hosting"].project_id
  workload_identity_pool_id          = google_iam_workload_identity_pool.github[0].workload_identity_pool_id
  workload_identity_pool_provider_id = "github-actions"
  disabled                           = !var.github_probe_enabled
  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository_id" = "assertion.repository_id"
  }
  attribute_condition = local.github_condition
  oidc {
    issuer_uri        = "https://token.actions.githubusercontent.com"
    allowed_audiences = ["https://iam.googleapis.com/${local.provider_path}"]
  }
}
resource "google_service_account" "probe" {
  count        = local.federation_count
  project      = google_project.isolated["hosting"].project_id
  account_id   = "ff-github-probe"
  display_name = "GitHub staging authentication probe"
  disabled     = !var.github_probe_enabled
  depends_on   = [google_project_service.required]
}
resource "google_service_account_iam_member" "probe" {
  count              = var.github_probe_enabled ? 1 : 0
  service_account_id = google_service_account.probe[0].name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${local.pool_path}/attribute.repository_id/${local.github.repository_id}"
  depends_on         = [google_iam_workload_identity_pool_provider.github]
}
output "github_probe" {
  value = local.federation_count == 0 ? null : {
    environment    = local.github_environment
    project_number = google_project.isolated["hosting"].number
    project_id     = local.projects.hosting
    provider       = local.provider_path
    enabled        = var.github_probe_enabled
  }
}
