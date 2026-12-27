variable "private_https" {
  description = "Opt in only with an approved internal endpoint. Paired slots require a regional certificate name."
  type        = object({ vip = string, certificate = optional(string) })
  default     = null
  validation {
    condition     = var.private_https == null ? true : try(var.profile != null && var.private_sql != null && cidrhost("${var.private_https.vip}/24", 0) == "10.82.0.0" && tonumber(split(".", var.private_https.vip)[3]) >= 2 && tonumber(split(".", var.private_https.vip)[3]) < 254 && (local.paired ? can(regex("^ff-staging-[a-z0-9-]{1,40}$", var.private_https.certificate)) : var.private_https.certificate == null), false)
    error_message = "Require a managed private VPC, staging address and correct certificate mode."
  }
}
locals {
  dns_count     = var.private_https == null ? 0 : 1
  proxy_count   = local.paired ? local.dns_count : 0
  staging_hosts = local.paired ? toset(["staging", "blue.staging", "green.staging"]) : toset(["staging"])
}
resource "google_project_service" "dns" {
  count              = local.dns_count
  project            = var.project
  service            = "dns.googleapis.com"
  disable_on_destroy = false
}
resource "google_dns_managed_zone" "staging" {
  count      = local.dns_count
  name       = "ff-private-staging"
  dns_name   = "staging.footballfan.com.au."
  visibility = "private"
  private_visibility_config {
    networks { network_url = google_compute_network.private[0].id }
  }
  depends_on = [google_project_service.dns]
  lifecycle { prevent_destroy = true }
}
resource "google_dns_record_set" "staging" {
  for_each     = var.private_https == null ? toset([]) : local.staging_hosts
  name         = "${each.key}.footballfan.com.au."
  managed_zone = google_dns_managed_zone.staging[0].name
  type         = "A"
  ttl          = 60
  rrdatas      = [var.private_https.vip]
}
resource "google_compute_region_ssl_policy" "staging" {
  count           = local.proxy_count
  name            = "ff-staging"
  region          = local.region
  profile         = "MODERN"
  min_tls_version = "TLS_1_2"
}
resource "google_compute_region_target_https_proxy" "staging" {
  count            = local.proxy_count
  name             = "ff-staging"
  region           = local.region
  url_map          = google_compute_region_url_map.staging[0].id
  ssl_policy       = google_compute_region_ssl_policy.staging[0].id
  ssl_certificates = ["projects/${var.project}/regions/${local.region}/sslCertificates/${var.private_https.certificate}"]
}
resource "google_compute_forwarding_rule" "staging" {
  count                 = local.proxy_count
  name                  = "ff-staging-https"
  region                = local.region
  load_balancing_scheme = "INTERNAL_MANAGED"
  network               = google_compute_network.private[0].id
  subnetwork            = google_compute_subnetwork.application[0].id
  ip_address            = var.private_https.vip
  port_range            = "443"
  target                = google_compute_region_target_https_proxy.staging[0].id
  depends_on            = [google_compute_subnetwork.proxy]
}
resource "google_compute_subnetwork" "proxy" {
  count         = local.proxy_count
  name          = "ff-staging-proxy"
  region        = local.region
  network       = google_compute_network.private[0].id
  ip_cidr_range = "10.84.0.0/23"
  purpose       = "REGIONAL_MANAGED_PROXY"
  role          = "ACTIVE"
}
