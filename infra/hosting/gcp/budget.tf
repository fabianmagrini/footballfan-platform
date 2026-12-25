variable "billing" {
  description = "Reviewed project number, billing account, monthly alert budget in whole account currency units, and Monitoring email channel."
  type        = object({ account = string, project_number = string, currency = string, monthly = number, channel = string })
  default     = null
  validation {
    condition     = var.billing == null ? true : (can(regex("^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}$", var.billing.account)) && can(regex("^[0-9]+$", var.billing.project_number)) && contains(["AUD", "USD"], var.billing.currency) && var.billing.monthly > 0 && floor(var.billing.monthly) == var.billing.monthly && can(regex("^projects/${var.project}/notificationChannels/[0-9]+$", var.billing.channel)))
    error_message = "Supply a positive budget and project-scoped channel."
  }
  validation {
    condition     = var.billing == null || var.profile == null ? true : var.billing.currency == "AUD" && var.billing.monthly == local.capacity.target
    error_message = "Use the reviewed profile AUD target."
  }
}
resource "google_billing_budget" "staging" {
  count           = var.billing == null ? 0 : 1
  display_name    = "Football Fan staging"
  billing_account = var.billing.account
  budget_filter {
    projects        = ["projects/${var.billing.project_number}"]
    calendar_period = "MONTH"
  }
  amount {
    specified_amount {
      currency_code = var.billing.currency
      units         = tostring(var.billing.monthly)
    }
  }
  dynamic "threshold_rules" {
    for_each = var.profile == null ? [0.5, 0.9, 1] : [for a in local.capacity.alerts : a / local.capacity.target]
    content {
      threshold_percent = threshold_rules.value
      spend_basis       = "CURRENT_SPEND"
    }
  }
  all_updates_rule {
    monitoring_notification_channels = [var.billing.channel]
    disable_default_iam_recipients   = false
  }
}
