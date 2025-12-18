# Terraform Outputs

# Database Outputs
output "database_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = aws_db_instance.postgresql.endpoint
}

output "database_port" {
  description = "RDS PostgreSQL port"
  value       = aws_db_instance.postgresql.port
}

output "database_name" {
  description = "RDS PostgreSQL database name"
  value       = aws_db_instance.postgresql.db_name
}

output "database_secret_arn" {
  description = "ARN of the database credentials secret"
  value       = aws_secretsmanager_secret.db_credentials.arn
  sensitive   = true
}

# OpenSearch Outputs
output "opensearch_endpoint" {
  description = "OpenSearch domain endpoint"
  value       = aws_opensearch_domain.main.endpoint
}

output "opensearch_dashboard_endpoint" {
  description = "OpenSearch dashboard endpoint"
  value       = aws_opensearch_domain.main.dashboard_endpoint
}

output "opensearch_arn" {
  description = "OpenSearch domain ARN"
  value       = aws_opensearch_domain.main.arn
}

# Redis Outputs
output "redis_endpoint" {
  description = "ElastiCache Redis endpoint"
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "redis_port" {
  description = "ElastiCache Redis port"
  value       = aws_elasticache_replication_group.redis.port
}

# S3 Outputs
output "s3_bucket_name" {
  description = "S3 bucket name for document storage"
  value       = aws_s3_bucket.documents.bucket
}

output "s3_bucket_arn" {
  description = "S3 bucket ARN"
  value       = aws_s3_bucket.documents.arn
}

# API Gateway Outputs
output "api_gateway_url" {
  description = "API Gateway URL"
  value       = aws_api_gateway_stage.main.invoke_url
}

output "api_gateway_id" {
  description = "API Gateway REST API ID"
  value       = aws_api_gateway_rest_api.main.id
}

# SQS/SNS Outputs
output "sqs_queue_url" {
  description = "SQS queue URL for processing"
  value       = aws_sqs_queue.processing.url
}

output "sqs_queue_arn" {
  description = "SQS queue ARN"
  value       = aws_sqs_queue.processing.arn
}

output "sns_topic_arn" {
  description = "SNS topic ARN for notifications"
  value       = aws_sns_topic.notifications.arn
}

# Lambda Outputs
output "lambda_function_name" {
  description = "Lambda function name"
  value       = aws_lambda_function.api.function_name
}

output "lambda_function_arn" {
  description = "Lambda function ARN"
  value       = aws_lambda_function.api.arn
}

# VPC Outputs
output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = aws_subnet.private[*].id
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = aws_subnet.public[*].id
}

output "database_subnet_ids" {
  description = "Database subnet IDs"
  value       = aws_subnet.database[*].id
}

# Security Group Outputs
output "lambda_security_group_id" {
  description = "Lambda security group ID"
  value       = aws_security_group.lambda.id
}

output "database_security_group_id" {
  description = "Database security group ID"
  value       = aws_security_group.database.id
}

# Environment Configuration Output
output "environment_variables" {
  description = "Environment variables for application configuration"
  value = {
    DB_HOST             = aws_db_instance.postgresql.endpoint
    DB_PORT             = tostring(aws_db_instance.postgresql.port)
    DB_NAME             = aws_db_instance.postgresql.db_name
    DB_SECRET_ARN       = aws_secretsmanager_secret.db_credentials.arn
    OPENSEARCH_ENDPOINT = "https://${aws_opensearch_domain.main.endpoint}"
    REDIS_HOST          = aws_elasticache_replication_group.redis.primary_endpoint_address
    REDIS_PORT          = tostring(aws_elasticache_replication_group.redis.port)
    S3_BUCKET_NAME      = aws_s3_bucket.documents.bucket
    SQS_QUEUE_URL       = aws_sqs_queue.processing.url
    SNS_TOPIC_ARN       = aws_sns_topic.notifications.arn
    API_GATEWAY_URL     = aws_api_gateway_stage.main.invoke_url
  }
  sensitive = true
}

# Quick Test Command
output "quick_test_command" {
  description = "Command to test the deployed API"
  value       = "./scripts/quick-test.sh ${aws_api_gateway_stage.main.invoke_url}"
}