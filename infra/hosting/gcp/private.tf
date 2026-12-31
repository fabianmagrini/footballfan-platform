variable "private_sql" {
  type    = object({ ca_pem = string, connection_limit = number })
  default = null
  validation {
    condition     = var.private_sql == null ? true : try(var.profile != null && startswith(var.private_sql.ca_pem, "-----BEGIN CERTIFICATE-----") && endswith(trimspace(var.private_sql.ca_pem), "-----END CERTIFICATE-----") && !strcontains(var.private_sql.ca_pem, "PRIVATE KEY") && floor(var.private_sql.connection_limit) == var.private_sql.connection_limit && var.private_sql.connection_limit >= local.connection_floor && var.private_sql.connection_limit <= 600, false)
    error_message = "Provide public CA certificates and a reviewed connection budget for the selected capacity."
  }
}
locals {
  private_count = var.private_sql == null ? 0 : 1
  # Allow old and new revisions to coexist, plus all jobs and maintenance.
  legacy_floor = var.profile == null ? 0 : 2 * local.capacity.slots * local.capacity.max * (3 * local.capacity.pool + 2) + 3 * local.capacity.pool + 10
  # Personal budgets two app revisions, two two-session monitor revisions,
  # maintenance, server reserves, recovery clients and spare slots separately.
  personal_api_slots = var.profile == "personal" ? 2 * local.capacity.slots * local.capacity.max * (3 * local.capacity.pool + 2) : 0
  personal_job_slots = var.profile == "personal" && var.job_slot != null ? 3 * local.capacity.pool : 0
  connection_floor   = var.profile == "personal" ? local.personal_api_slots + local.personal_job_slots + 4 + 10 + 3 + 3 + 2 : local.legacy_floor
  db_env = var.private_sql == null ? {} : {
    FF_SQL_CA   = var.private_sql.ca_pem
    FF_SQL_IP   = google_sql_database_instance.staging.private_ip_address
    FF_SQL_NAME = trimsuffix(one([for d in google_sql_database_instance.staging.dns_names : d.name if d.connection_type == "PRIVATE_SERVICES_ACCESS" && d.dns_scope == "INSTANCE"]), ".")
  }
}
resource "google_compute_network" "private" {
  count                   = local.private_count
  name                    = "ff-staging"
  auto_create_subnetworks = false
  lifecycle { prevent_destroy = true }
}
resource "google_compute_subnetwork" "application" {
  count                    = local.private_count
  network                  = google_compute_network.private[0].id
  name                     = "ff-staging"
  region                   = local.region
  ip_cidr_range            = "10.82.0.0/24"
  private_ip_google_access = true
  log_config {
    aggregation_interval = "INTERVAL_5_SEC"
    flow_sampling        = 0.5
    metadata             = "EXCLUDE_ALL_METADATA"
  }
}
resource "google_compute_global_address" "sql" {
  count         = local.private_count
  name          = "ff-private-services"
  address_type  = "INTERNAL"
  purpose       = "VPC_PEERING"
  network       = google_compute_network.private[0].id
  address       = "10.83.0.0"
  prefix_length = 20
}
resource "google_service_networking_connection" "sql" {
  count                   = local.private_count
  network                 = google_compute_network.private[0].id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.sql[0].name]
  lifecycle { prevent_destroy = true }
}
