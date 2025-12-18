# SQS and SNS for Message Queuing and Notifications

# SQS Dead Letter Queue
resource "aws_sqs_queue" "processing_dlq" {
  name = "${local.name_prefix}-processing-dlq"

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-processing-dlq"
  })
}

# SQS Processing Queue
resource "aws_sqs_queue" "processing" {
  name                      = "${local.name_prefix}-processing-queue"
  visibility_timeout_seconds = 900 # 15 minutes

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.processing_dlq.arn
    maxReceiveCount     = 3
  })

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-processing-queue"
  })
}

# SQS Queue Policy for S3 notifications
resource "aws_sqs_queue_policy" "processing" {
  queue_url = aws_sqs_queue.processing.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "s3.amazonaws.com"
        }
        Action   = "sqs:SendMessage"
        Resource = aws_sqs_queue.processing.arn
        Condition = {
          ArnEquals = {
            "aws:SourceArn" = aws_s3_bucket.documents.arn
          }
        }
      }
    ]
  })
}

# SNS Topic for Notifications
resource "aws_sns_topic" "notifications" {
  name = "${local.name_prefix}-notifications"

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-notifications"
  })
}

# SNS Topic Policy
resource "aws_sns_topic_policy" "notifications" {
  arn = aws_sns_topic.notifications.arn

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          AWS = aws_iam_role.lambda_execution.arn
        }
        Action = [
          "sns:Publish",
          "sns:Subscribe"
        ]
        Resource = aws_sns_topic.notifications.arn
      }
    ]
  })
}