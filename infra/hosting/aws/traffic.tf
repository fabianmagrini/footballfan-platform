variable "active_slot" {
  type    = string
  default = null
  validation {
    condition     = var.active_slot == null ? true : contains(var.enabled_slots, var.active_slot)
    error_message = "Traffic requires an enabled staging slot."
  }
}
resource "aws_route53_record" "active" {
  count   = var.active_slot == null ? 0 : 1
  zone_id = var.zone
  name    = "staging.footballfan.com.au"
  type    = "A"
  alias {
    name                   = aws_lb.slot[var.active_slot].dns_name
    zone_id                = aws_lb.slot[var.active_slot].zone_id
    evaluate_target_health = true
  }
  depends_on = [aws_ecs_service.slot]
  lifecycle { prevent_destroy = true }
}

output "targets" { value = { for slot, lb in aws_lb.slot : slot => lb.dns_name } }
