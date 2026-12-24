variable "certificate" { type = string }
variable "zone" { type = string }
locals {
  targets = { for pair in setproduct(local.slots, keys(local.ports)) : "${pair[0]}-${pair[1]}" => { slot = pair[0], role = pair[1] } }
}
resource "aws_lb" "slot" {
  for_each                   = local.slots
  internal                   = true
  load_balancer_type         = "application"
  security_groups            = [aws_security_group.edge.id]
  subnets                    = var.subnets
  drop_invalid_header_fields = true
}
resource "aws_lb_target_group" "app" {
  for_each             = local.targets
  vpc_id               = var.vpc
  target_type          = "ip"
  protocol             = "HTTP"
  port                 = local.ports[each.value.role]
  deregistration_delay = 30
  health_check {
    path    = each.value.role == "api" ? "/api/v1/ready" : "/robots.txt"
    matcher = "200"
  }
}
resource "aws_lb_listener" "tls" {
  for_each          = local.slots
  load_balancer_arn = aws_lb.slot[each.key].arn
  port              = 443
  protocol          = "HTTPS"
  certificate_arn   = var.certificate
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app["${each.key}-web"].arn
  }
}
resource "aws_lb_listener_rule" "api" {
  for_each     = local.slots
  listener_arn = aws_lb_listener.tls[each.key].arn
  priority     = 10
  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app["${each.key}-api"].arn
  }
  condition {
    path_pattern { values = ["/api", "/api/*"] }
  }
}
resource "aws_route53_record" "preview" {
  for_each = local.slots
  zone_id  = var.zone
  name     = "${each.key}.staging.footballfan.com.au"
  type     = "A"
  alias {
    name                   = aws_lb.slot[each.key].dns_name
    zone_id                = aws_lb.slot[each.key].zone_id
    evaluate_target_health = true
  }
}
