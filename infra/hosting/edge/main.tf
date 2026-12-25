variable "zone_id" {
  type = string
  validation {
    condition     = can(regex("^[a-f0-9]{32}$", var.zone_id))
    error_message = "Use the reviewed Football Fan zone ID."
  }
}
locals {
  site = "(http.host eq \"footballfan.com.au\")"
  # Only anonymous versioned JS and CSS under the generated asset directory.
  asset = "(http.request.method in {\"GET\" \"HEAD\"} and starts_with(http.request.uri.path, \"/assets/\") and (ends_with(http.request.uri.path, \".js\") or ends_with(http.request.uri.path, \".css\")) and http.cookie eq \"\" and not any(http.request.headers.names[*] eq \"authorization\") and http.request.uri.query eq \"\")"
}
resource "cloudflare_ruleset" "reader" {
  zone_id = var.zone_id
  name    = "Football Fan cache policy"
  kind    = "zone"
  phase   = "http_request_cache_settings"
  rules = [
    { ref = "reader_assets", expression = "${local.site} and ${local.asset}", action = "set_cache_settings", action_parameters = { cache = true }, enabled = true },
    { ref = "reader_dynamic", expression = "${local.site} and not ${local.asset}", action = "set_cache_settings", action_parameters = { cache = false }, enabled = true }
  ]
  lifecycle { prevent_destroy = true }
}
