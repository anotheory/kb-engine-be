# Knowledge Management System - Terraform Infrastructure
# Main configuration file

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.1"
    }
  }
}

# Configure the AWS Provider
provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "KnowledgeManagementSystem"
      Environment = var.environment
      Owner       = "TurboFinance"
      ManagedBy   = "Terraform"
    }
  }
}

# Data sources
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
data "aws_availability_zones" "available" {
  state = "available"
}

# Random password for database
resource "random_password" "db_password" {
  length  = 32
  special = true
}

# Random password for OpenSearch
resource "random_password" "opensearch_password" {
  length  = 32
  special = true
}

# Random password for Redis (if auth enabled)
resource "random_password" "redis_password" {
  length  = 32
  special = false # Redis auth tokens don't support special characters
}

# Local values
locals {
  name_prefix = "kms-${var.environment}"
  
  # Thai language configuration
  thai_locale = "th_TH.UTF-8"
  
  # Common tags
  common_tags = {
    Project     = "KnowledgeManagementSystem"
    Environment = var.environment
    Owner       = "TurboFinance"
    ManagedBy   = "Terraform"
  }
}