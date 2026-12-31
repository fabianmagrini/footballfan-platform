variable "personal_alert_email" {
  description = "Independent monitored mailbox for Personal, supplied through protected inputs."
  type        = string
  default     = null
  sensitive   = true
  validation {
    condition     = var.profile != "personal" || can(regex("^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$", var.personal_alert_email))
    error_message = "Personal bootstrap requires a valid independent notification email."
  }
}

locals {
  personal_budget = jsondecode(file("${path.module}/personal-budget.json"))
}

resource "google_monitoring_notification_channel" "personal" {
  count        = var.profile == "personal" ? 1 : 0
  project      = google_project.isolated["hosting"].project_id
  display_name = "FootballFan Personal billing"
  type         = "email"
  enabled      = true
  labels       = { email_address = var.personal_alert_email }
  force_delete = false
  depends_on   = [google_project_service.required["hosting/monitoring"]]
  lifecycle { prevent_destroy = true }
}

resource "google_billing_budget" "personal" {
  count           = var.profile == "personal" ? 1 : 0
  billing_account = var.billing_account
  display_name    = "FootballFan Personal account-wide"
  depends_on      = [google_project_service.required["hosting/billingbudgets"]]
  lifecycle { prevent_destroy = true }

  # Deliberately omit project and service filters to cover the entire account.
  budget_filter {
    calendar_period = "MONTH"
    # Only subtract recurring credits. Trial and marketing credits are PROMOTION.
    credit_types_treatment = "INCLUDE_SPECIFIED_CREDITS"
    credit_types = [
      "COMMITTED_USAGE_DISCOUNT",
      "COMMITTED_USAGE_DISCOUNT_DOLLAR_BASE",
      "DISCOUNT",
      "FREE_TIER",
      "SUSTAINED_USAGE_DISCOUNT",
    ]
  }
  amount {
    specified_amount {
      currency_code = local.personal_budget.currency
      units         = tostring(local.personal_budget.target)
    }
  }
  dynamic "threshold_rules" {
    for_each = local.personal_budget.alerts
    content {
      threshold_percent = threshold_rules.value / local.personal_budget.target
      spend_basis       = "CURRENT_SPEND"
    }
  }
  threshold_rules {
    threshold_percent = 1
    spend_basis       = "FORECASTED_SPEND"
  }
  all_updates_rule {
    monitoring_notification_channels = [google_monitoring_notification_channel.personal[0].name]
    disable_default_iam_recipients   = false
  }
}
