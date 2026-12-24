variable "execution_role" { type = string }
variable "registry_secret" { type = string }
variable "database_secret" { type = string }
variable "images" {
  type = map(map(string))
  validation {
    condition     = toset(keys(var.images)) == toset(["blue", "green"]) && alltrue([for slot in values(var.images) : toset(keys(slot)) == toset(["api", "web", "worker"]) && alltrue([for role, ref in slot : can(regex("^ghcr[.]io/fabianmagrini/footballfan-platform/${role}@sha256:[0-9a-f]{64}$", ref))])])
    error_message = "Require both slots with immutable web, API and worker references."
  }
}
variable "enabled_slots" {
  type    = set(string)
  default = []
  validation {
    condition     = length(setsubtract(var.enabled_slots, ["blue", "green"])) == 0
    error_message = "Only blue and green may be deployed."
  }
}
resource "aws_ecs_cluster" "staging" {
  name = "ff-staging"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}
resource "aws_cloudwatch_log_group" "app" {
  name              = "/footballfan/staging"
  retention_in_days = 14
  kms_key_id        = var.monitoring_key
}
locals {
  containers = { for slot, images in var.images : slot => { for role, image in images : role => {
    name                   = role
    image                  = image
    essential              = true
    user                   = "65532"
    readonlyRootFilesystem = true
    repositoryCredentials  = { credentialsParameter = var.registry_secret }
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.app.name
        awslogs-region        = "ap-southeast-2"
        awslogs-stream-prefix = slot
      }
    }
  } } }
}
resource "aws_ecs_task_definition" "app" {
  for_each                 = local.slots
  family                   = "ff-staging-${each.key}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "512"
  memory                   = "1024"
  execution_role_arn       = var.execution_role
  container_definitions = jsonencode([
    merge(local.containers[each.key].api, {
      portMappings = [{ containerPort = 3001 }]
      secrets      = [{ name = "DATABASE_URL", valueFrom = var.database_secret }]
      environment  = [{ name = "WEB_ORIGIN", value = "https://staging.footballfan.com.au" }]
    }),
    merge(local.containers[each.key].web, {
      portMappings = [{ containerPort = 3000 }]
      environment  = [{ name = "API_ORIGIN", value = "http://127.0.0.1:3001" }]
    })
  ])
}
resource "aws_ecs_task_definition" "worker" {
  for_each                 = local.slots
  family                   = "ff-staging-worker-${each.key}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"
  execution_role_arn       = var.execution_role
  container_definitions    = jsonencode([local.containers[each.key].worker])
}
resource "aws_ecs_service" "slot" {
  for_each              = local.slots
  name                  = "ff-staging-${each.key}"
  cluster               = aws_ecs_cluster.staging.id
  launch_type           = "FARGATE"
  task_definition       = aws_ecs_task_definition.app[each.key].arn
  desired_count         = contains(var.enabled_slots, each.key) ? 1 : 0
  wait_for_steady_state = true
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
  network_configuration {
    assign_public_ip = false
    subnets          = var.subnets
    security_groups  = [aws_security_group.app.id]
  }
  dynamic "load_balancer" {
    for_each = local.ports
    content {
      target_group_arn = aws_lb_target_group.app["${each.key}-${load_balancer.key}"].arn
      container_name   = load_balancer.key
      container_port   = load_balancer.value
    }
  }
  depends_on = [aws_lb_listener_rule.api, aws_db_instance.staging]
}
