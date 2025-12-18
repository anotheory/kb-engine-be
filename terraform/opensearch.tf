# OpenSearch Service for Vector Search with Thai Language Support

# OpenSearch Service-Linked Role
resource "aws_iam_service_linked_role" "opensearch" {
  aws_service_name = "es.amazonaws.com"
  description      = "Service-linked role for OpenSearch Service"
}

# OpenSearch Domain
resource "aws_opensearch_domain" "main" {
  domain_name    = "${local.name_prefix}-opensearch"
  engine_version = "OpenSearch_2.5"

  # Cluster configuration
  cluster_config {
    instance_type            = var.opensearch_instance_type
    instance_count           = var.opensearch_instance_count
    dedicated_master_enabled = false
    zone_awareness_enabled   = var.opensearch_instance_count > 1

    dynamic "zone_awareness_config" {
      for_each = var.opensearch_instance_count > 1 ? [1] : []
      content {
        availability_zone_count = var.availability_zones_count
      }
    }
  }

  # EBS configuration
  ebs_options {
    ebs_enabled = true
    volume_type = "gp3"
    volume_size = var.opensearch_ebs_volume_size
  }

  # VPC configuration
  vpc_options {
    security_group_ids = [aws_security_group.opensearch.id]
    subnet_ids         = slice(aws_subnet.private[*].id, 0, var.opensearch_instance_count)
  }

  # Encryption
  encrypt_at_rest {
    enabled = true
  }

  node_to_node_encryption {
    enabled = true
  }

  domain_endpoint_options {
    enforce_https       = true
    tls_security_policy = "Policy-Min-TLS-1-2-2019-07"
  }

  # Advanced security options
  advanced_security_options {
    enabled                        = true
    anonymous_auth_enabled         = false
    internal_user_database_enabled = true

    master_user_options {
      master_user_name     = "admin"
      master_user_password = random_password.opensearch_password.result
    }
  }

  # Log publishing options
  log_publishing_options {
    cloudwatch_log_group_arn = aws_cloudwatch_log_group.opensearch_index_slow.arn
    log_type                 = "INDEX_SLOW_LOGS"
    enabled                  = true
  }

  log_publishing_options {
    cloudwatch_log_group_arn = aws_cloudwatch_log_group.opensearch_search_slow.arn
    log_type                 = "SEARCH_SLOW_LOGS"
    enabled                  = true
  }

  log_publishing_options {
    cloudwatch_log_group_arn = aws_cloudwatch_log_group.opensearch_es_application.arn
    log_type                 = "ES_APPLICATION_LOGS"
    enabled                  = true
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-opensearch"
  })

  depends_on = [
    aws_iam_service_linked_role.opensearch,
    aws_cloudwatch_log_group.opensearch_index_slow,
    aws_cloudwatch_log_group.opensearch_search_slow,
    aws_cloudwatch_log_group.opensearch_es_application,
  ]
}

# CloudWatch Log Groups for OpenSearch
resource "aws_cloudwatch_log_group" "opensearch_index_slow" {
  name              = "/aws/opensearch/domains/${local.name_prefix}-opensearch/index-slow"
  retention_in_days = var.cloudwatch_log_retention_days

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-opensearch-index-slow-logs"
  })
}

resource "aws_cloudwatch_log_group" "opensearch_search_slow" {
  name              = "/aws/opensearch/domains/${local.name_prefix}-opensearch/search-slow"
  retention_in_days = var.cloudwatch_log_retention_days

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-opensearch-search-slow-logs"
  })
}

resource "aws_cloudwatch_log_group" "opensearch_es_application" {
  name              = "/aws/opensearch/domains/${local.name_prefix}-opensearch/es-application"
  retention_in_days = var.cloudwatch_log_retention_days

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-opensearch-application-logs"
  })
}

# CloudWatch Log Resource Policies for OpenSearch
resource "aws_cloudwatch_log_resource_policy" "opensearch_es_application" {
  policy_name = "${local.name_prefix}-opensearch-es-application-policy"

  policy_document = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "es.amazonaws.com"
        }
        Action = [
          "logs:PutLogEvents",
          "logs:CreateLogGroup",
          "logs:CreateLogStream"
        ]
        Resource = "${aws_cloudwatch_log_group.opensearch_es_application.arn}:*"
      }
    ]
  })
}

resource "aws_cloudwatch_log_resource_policy" "opensearch_index_slow" {
  policy_name = "${local.name_prefix}-opensearch-index-slow-policy"

  policy_document = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "es.amazonaws.com"
        }
        Action = [
          "logs:PutLogEvents",
          "logs:CreateLogGroup",
          "logs:CreateLogStream"
        ]
        Resource = "${aws_cloudwatch_log_group.opensearch_index_slow.arn}:*"
      }
    ]
  })
}

resource "aws_cloudwatch_log_resource_policy" "opensearch_search_slow" {
  policy_name = "${local.name_prefix}-opensearch-search-slow-policy"

  policy_document = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "es.amazonaws.com"
        }
        Action = [
          "logs:PutLogEvents",
          "logs:CreateLogGroup",
          "logs:CreateLogStream"
        ]
        Resource = "${aws_cloudwatch_log_group.opensearch_search_slow.arn}:*"
      }
    ]
  })
}

# OpenSearch Domain Policy
resource "aws_opensearch_domain_policy" "main" {
  domain_name = aws_opensearch_domain.main.domain_name

  access_policies = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          AWS = aws_iam_role.lambda_execution.arn
        }
        Action   = "es:*"
        Resource = "${aws_opensearch_domain.main.arn}/*"
      }
    ]
  })
}