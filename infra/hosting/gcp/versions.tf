terraform {
  required_version = ">= 1.9.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.12"
    }
  }
}
provider "google" {
  project = var.project
  region  = "australia-southeast1"
}
variable "project" {
  type = string
  validation {
    condition     = can(regex("^ff-staging-[a-z0-9-]{1,18}[a-z0-9]$", var.project))
    error_message = "Require a dedicated ff-staging project."
  }
}
