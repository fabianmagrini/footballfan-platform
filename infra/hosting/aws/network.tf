locals {
  slots = toset(["blue", "green"])
  ports = { api = 3001, web = 3000 }
}
resource "aws_security_group" "edge" {
  description = "FootballFan staging edge isolation"
  name_prefix = "ff-staging-edge-"
  vpc_id      = var.vpc
  ingress {
    from_port       = 443
    description     = "Allow designated staging clients on port 443"
    to_port         = 443
    protocol        = "tcp"
    security_groups = [var.operator_sg]
  }
}
resource "aws_security_group" "app" {
  description = "FootballFan staging app isolation"
  name_prefix = "ff-staging-app-"
  vpc_id      = var.vpc
  ingress {
    from_port       = 3000
    description     = "Allow designated staging clients on port 3000"
    to_port         = 3001
    protocol        = "tcp"
    security_groups = [aws_security_group.edge.id]
  }

}
resource "aws_vpc_security_group_egress_rule" "https" {
  description       = "Restricted staging https destinations"
  security_group_id = aws_security_group.app.id
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  prefix_list_id    = var.https_destinations
}
resource "aws_vpc_security_group_egress_rule" "edge" {
  description                  = "Restricted staging edge destinations"
  security_group_id            = aws_security_group.edge.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3001
}
resource "aws_security_group" "db" {
  description = "FootballFan staging db isolation"
  name_prefix = "ff-staging-db-"
  vpc_id      = var.vpc
  ingress {
    from_port       = 5432
    description     = "Allow designated staging clients on port 5432"
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }
}
resource "aws_vpc_security_group_egress_rule" "postgres" {
  description                  = "Restricted staging postgres destinations"
  security_group_id            = aws_security_group.app.id
  referenced_security_group_id = aws_security_group.db.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}
resource "aws_db_subnet_group" "private" {
  name_prefix = "ff-staging-"
  subnet_ids  = var.subnets
}
resource "aws_db_instance" "staging" {
  identifier                          = "ff-staging"
  engine                              = "postgres"
  engine_version                      = "17"
  performance_insights_enabled        = true
  performance_insights_kms_key_id     = var.monitoring_key
  iam_database_authentication_enabled = true
  instance_class                      = "db.t4g.small"
  allocated_storage                   = 20
  storage_type                        = "gp3"
  storage_encrypted                   = true
  publicly_accessible                 = false
  db_subnet_group_name                = aws_db_subnet_group.private.name
  vpc_security_group_ids              = [aws_security_group.db.id]
  username                            = "ffadmin"
  db_name                             = "footballfan"
  manage_master_user_password         = true
  backup_retention_period             = 14
  copy_tags_to_snapshot               = true
  deletion_protection                 = true
  final_snapshot_identifier           = "ff-staging-final"
  lifecycle { prevent_destroy = true }
}
output "database_host" { value = aws_db_instance.staging.address }

resource "aws_security_group" "recovery" {
  description = "FootballFan staging recovery isolation"
  name_prefix = "ff-staging-recovery-"
  vpc_id      = var.vpc
  ingress {
    from_port       = 5432
    description     = "Allow designated staging clients on port 5432"
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [var.operator_sg]
  }
}
output "drill" {
  value = {
    account       = var.staging_account
    subnet        = aws_db_subnet_group.private.name
    securityGroup = aws_security_group.recovery.id
    source        = aws_db_instance.staging.arn
  }
}
