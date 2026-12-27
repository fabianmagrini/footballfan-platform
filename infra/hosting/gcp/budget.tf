variable "billing" {
  description = "Reviewed project number, billing account, monthly alert budget in whole account currency units, and Monitoring email channel."
  type        = object({ account = string, project_number = string, state_number = optional(string), currency = string, monthly = number, channel = string })
  default     = null
  validation {
    condition     = var.billing == null ? true : (can(regex("^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}$", var.billing.account)) && can(regex("^[0-9]+$", var.billing.project_number)) && contains(["AUD", "USD"], var.billing.currency) && var.billing.monthly > 0 && floor(var.billing.monthly) == var.billing.monthly && can(regex("^projects/${var.project}/notificationChannels/[0-9]+$", var.billing.channel)))
    error_message = "Supply a positive budget and project-scoped channel."
  }
  validation {
    condition     = var.billing == null || var.profile == null ? true : var.billing.currency == "AUD" && var.billing.monthly == local.capacity.target && can(regex("^[1-9][0-9]{5,19}$", var.billing.state_number)) && var.billing.state_number != var.billing.project_number
    error_message = "Use the reviewed profile AUD target and distinct state project number."
  }
}
resource "google_billing_budget" "staging" {
  count           = var.billing == null ? 0 : 1
  display_name    = "Football Fan staging"
  billing_account = var.billing.account
  budget_filter {
    projects        = [for p in compact([var.billing.project_number, var.billing.state_number]) : "projects/${p}"]
    calendar_period = "MONTH"
  }
  amount {
    specified_amount {
      currency_code = var.billing.currency
      units         = tostring(var.billing.monthly)
    }
  }
  dynamic "threshold_rules" {
    for_each = var.profile == null ? [0.5, 0.9, 1] : distinct(concat([1], [for a in local.capacity.alerts : a / local.capacity.target]))
    content {
      threshold_percent = threshold_rules.value
      spend_basis       = "CURRENT_SPEND"
    }
  }
  dynamic "threshold_rules" {
    for_each = var.profile == null ? [] : [1]
    content {
      threshold_percent = 1
      spend_basis       = "FORECASTED_SPEND"
    }
  }
  all_updates_rule {
    monitoring_notification_channels = [var.billing.channel]
    disable_default_iam_recipients   = false
  }
}

variable "spend_hold" {
  type     = bool
  default  = false
  nullable = false
  validation {
    condition     = !var.spend_hold || var.profile != null
    error_message = "Emergency hold requires an explicit staging profile."
  }
}
