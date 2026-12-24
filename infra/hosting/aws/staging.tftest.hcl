mock_provider "aws" {}
variables {
  monitoring_key     = "arn:aws:kms:ap-southeast-2:123456789012:key/00000000-0000-0000-0000-000000000000"
  https_destinations = "pl-12345678"
  certificate        = "arn:aws:acm:ap-southeast-2:123456789012:certificate/00000000-0000-0000-0000-000000000000"
  zone               = "Z1111111111111"
  execution_role     = "arn:aws:iam::123456789012:role/ff-staging-execution"
  registry_secret    = "arn:aws:secretsmanager:ap-southeast-2:123456789012:secret:ff-staging/ghcr-123456"
  database_secret    = "arn:aws:secretsmanager:ap-southeast-2:123456789012:secret:ff-staging/reader-123456"
  images = {
    blue = {
      api    = "ghcr.io/fabianmagrini/footballfan-platform/api@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
      web    = "ghcr.io/fabianmagrini/footballfan-platform/web@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
      worker = "ghcr.io/fabianmagrini/footballfan-platform/worker@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    }
    green = {
      api    = "ghcr.io/fabianmagrini/footballfan-platform/api@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
      web    = "ghcr.io/fabianmagrini/footballfan-platform/web@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
      worker = "ghcr.io/fabianmagrini/footballfan-platform/worker@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    }
  }
  staging_account = "123456789012"
  vpc             = "vpc-12345678"
  subnets         = ["subnet-12345678", "subnet-87654321"]
  operator_sg     = "sg-12345678"
}
run "private_database" {
  command = plan
  assert {
    condition     = !aws_db_instance.staging.publicly_accessible && aws_db_instance.staging.storage_encrypted && aws_db_instance.staging.deletion_protection && aws_db_instance.staging.backup_retention_period >= 7 && aws_db_instance.staging.manage_master_user_password
    error_message = "Unsafe staging database."
  }
}
run "one_subnet" {
  command = plan
  variables { subnets = ["subnet-12345678"] }
  expect_failures = [var.subnets]
}

run "inactive" {
  command = plan
  assert {
    condition     = alltrue([for slot, svc in aws_ecs_service.slot : svc.desired_count == 0 && aws_lb.slot[slot].internal && length(local.ports) == 2 && aws_lb_listener.tls[slot].protocol == "HTTPS" && aws_lb_target_group.app["${slot}-api"].port == 3001])
    error_message = "Bootstrap must be private and idle."
  }
}
run "blue" {
  command = plan
  variables { enabled_slots = ["blue"] }
  assert {
    condition     = aws_ecs_service.slot["blue"].desired_count == 1 && aws_ecs_service.slot["green"].desired_count == 0
    error_message = "Unexpected deployment."
  }
}
run "tag" {
  command = plan
  variables { images = { blue = { api = "api:latest" } } }
  expect_failures = [var.images]
}

run "no_idle_target" {
  command = plan
  variables {
    enabled_slots = ["blue"]
    active_slot   = "green"
  }
  expect_failures = [var.active_slot]
}
run "green_traffic" {
  command = plan
  variables {
    enabled_slots = ["blue", "green"]
    active_slot   = "green"
  }
  assert {
    condition     = aws_route53_record.active[0].name == "staging.footballfan.com.au" && alltrue([for svc in aws_ecs_service.slot : svc.desired_count == 1])
    error_message = "Keep rollback capacity."
  }
}
