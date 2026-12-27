variable "profile" {
  type     = string
  nullable = false
  validation {
    condition     = contains(["personal", "beta", "production"], var.profile)
    error_message = "Select a hosted staging capacity profile."
  }
}
variable "suffix" {
  type     = string
  nullable = false
  validation {
    condition     = can(regex("^[a-z0-9]{6,8}$", var.suffix))
    error_message = "Use a unique six to eight character lowercase alphanumeric project suffix."
  }
}
variable "billing_account" {
  type      = string
  sensitive = true
  nullable  = false
  validation {
    condition     = can(regex("^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}$", var.billing_account))
    error_message = "Supply the reviewed billing account identifier."
  }
}
variable "parent" {
  type     = string
  nullable = false
  validation {
    condition     = can(regex("^(standalone|(organizations|folders)/[1-9][0-9]*)$", var.parent))
    error_message = "Explicitly choose standalone, organizations/NUMBER or folders/NUMBER."
  }
}
locals {
  key      = "${var.profile}-${var.suffix}"
  projects = { hosting = "ff-staging-${local.key}", state = "ff-state-${local.key}" }
  labels   = { application = "footballfan", environment = "staging", profile = var.profile }
  services = {
    state   = ["storage", "cloudkms", "iam", "iamcredentials", "cloudresourcemanager"]
    hosting = concat(["artifactregistry", "billingbudgets", "cloudresourcemanager", "cloudscheduler", "compute", "iam", "logging", "monitoring", "run", "secretmanager", "servicenetworking", "sqladmin"], var.github_environment_node_id == null ? [] : ["iamcredentials", "sts"])
  }
}
resource "google_project" "isolated" {
  for_each            = local.projects
  project_id          = each.value
  name                = each.value
  org_id              = startswith(var.parent, "organizations/") ? split("/", var.parent)[1] : null
  folder_id           = startswith(var.parent, "folders/") ? split("/", var.parent)[1] : null
  billing_account     = var.billing_account
  auto_create_network = false
  deletion_policy     = "PREVENT"
  labels              = merge(local.labels, { purpose = each.key })
  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = terraform.workspace == "default"
      error_message = "Use a dedicated staging backend and the default workspace."
    }
  }
}
resource "google_project_service" "required" {
  for_each                   = merge([for purpose, services in local.services : { for service in services : "${purpose}/${service}" => purpose }]...)
  project                    = google_project.isolated[each.value].project_id
  service                    = "${split("/", each.key)[1]}.googleapis.com"
  disable_on_destroy         = false
  disable_dependent_services = false
}
output "hosting_project" { value = google_project.isolated["hosting"].project_id }
output "hosting_project_number" { value = google_project.isolated["hosting"].number }

output "state_project_number" { value = google_project.isolated["state"].number }
