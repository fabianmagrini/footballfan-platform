mock_provider "cloudflare" {}
variables {
  zone_id = "11111111111111111111111111111111"
}
run "bypass_dynamic" {
  command = plan
  assert {
    condition     = cloudflare_ruleset.reader.rules[1].action_parameters.cache == false && cloudflare_ruleset.reader.rules[0].action_parameters.cache && cloudflare_ruleset.reader.rules[1].expression == "${local.site} and not ${local.asset}" && strcontains(local.asset, "/assets/") && strcontains(local.asset, "authorization") && strcontains(local.asset, "http.cookie")
    error_message = "Only anonymous static assets may be cache eligible."
  }
}
run "reject_zone_name" {
  command = plan
  variables { zone_id = "example.org" }
  expect_failures = [var.zone_id]
}
