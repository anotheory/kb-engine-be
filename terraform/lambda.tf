# Lambda Function Configuration

# CloudWatch Log Group for Lambda
resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${local.name_prefix}-api"
  retention_in_days = var.cloudwatch_log_retention_days

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-lambda-logs"
  })
}

# Lambda function
resource "aws_lambda_function" "api" {
  filename         = "../dist/lambda.zip"
  function_name    = "${local.name_prefix}-api"
  role            = aws_iam_role.lambda_execution.arn
  handler         = "index.handler"
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  runtime         = var.lambda_runtime
  timeout         = var.lambda_timeout
  memory_size     = var.lambda_memory_size

  # VPC Configuration
  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.lambda.id]
  }

  # Environment Variables
  environment {
    variables = {
      DB_HOST             = split(":", aws_db_instance.postgresql.endpoint)[0]
      DB_PORT             = tostring(aws_db_instance.postgresql.port)
      DB_NAME             = aws_db_instance.postgresql.db_name
      DB_SECRET_ARN       = aws_secretsmanager_secret.db_credentials.arn
      OPENSEARCH_ENDPOINT = "https://${aws_opensearch_domain.main.endpoint}"
      OPENSEARCH_USERNAME = "admin"
      OPENSEARCH_PASSWORD = random_password.opensearch_password.result
      REDIS_HOST          = aws_elasticache_replication_group.redis.primary_endpoint_address
      REDIS_PORT          = tostring(aws_elasticache_replication_group.redis.port)
      REDIS_PASSWORD      = random_password.redis_password.result
      S3_BUCKET_NAME      = aws_s3_bucket.documents.bucket
      SQS_QUEUE_URL       = aws_sqs_queue.processing.url
      SNS_TOPIC_ARN       = aws_sns_topic.notifications.arn
      NODE_ENV            = "production"
      THAI_LOCALE         = var.thai_locale
      API_VERSION         = "v1"
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda,
    aws_iam_role_policy_attachment.lambda_vpc_access,
    aws_iam_role_policy.lambda_custom,
  ]

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-api-lambda"
  })
}

# Create Lambda deployment package
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_dir  = "../dist/lambda"
  output_path = "../dist/lambda.zip"
}

# Lambda permission for API Gateway
resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowExecutionFromAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.main.execution_arn}/*/*"
}