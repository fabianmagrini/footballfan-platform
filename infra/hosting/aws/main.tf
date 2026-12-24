terraform {
  required_version = ">= 1.9.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}
provider "aws" {
  region              = "ap-southeast-2"
  allowed_account_ids = [var.staging_account]
  default_tags { tags = { Environment = "staging", Project = "footballfan" } }
}
variable "staging_account" {
  type = string
  validation {
    condition     = can(regex("^[0-9]{12}$", var.staging_account))
    error_message = "Supply the dedicated staging account ID."
  }
}
variable "vpc" { type = string }
variable "subnets" {
  type = set(string)
  validation {
    condition     = length(var.subnets) >= 2
    error_message = "Supply private subnets across at least two zones."
  }
}
variable "operator_sg" { type = string }

variable "https_destinations" { type = string }
variable "monitoring_key" { type = string }
