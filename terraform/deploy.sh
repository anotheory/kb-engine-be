#!/bin/bash

# Terraform Deployment Script for Knowledge Management System
# This script automates the deployment process

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check if Terraform is installed
    if ! command -v terraform &> /dev/null; then
        print_error "Terraform is not installed. Please install Terraform first."
        exit 1
    fi
    
    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        print_error "AWS CLI is not installed. Please install AWS CLI first."
        exit 1
    fi
    
    # Check if AWS credentials are configured
    if ! aws sts get-caller-identity &> /dev/null; then
        print_error "AWS credentials are not configured. Please run 'aws configure' first."
        exit 1
    fi
    
    # Check if Lambda code exists
    if [ ! -f "../dist/lambda/index.js" ]; then
        print_error "Lambda code not found. Please run 'npm run build' first."
        exit 1
    fi
    
    print_success "All prerequisites met!"
}

# Function to initialize Terraform
init_terraform() {
    print_status "Initializing Terraform..."
    terraform init
    print_success "Terraform initialized!"
}

# Function to validate Terraform configuration
validate_terraform() {
    print_status "Validating Terraform configuration..."
    terraform validate
    print_success "Terraform configuration is valid!"
}

# Function to plan deployment
plan_deployment() {
    print_status "Planning deployment..."
    terraform plan -out=tfplan
    print_success "Deployment plan created!"
}

# Function to apply deployment
apply_deployment() {
    print_status "Applying deployment..."
    terraform apply tfplan
    print_success "Deployment completed!"
}

# Function to show outputs
show_outputs() {
    print_status "Deployment outputs:"
    terraform output
}

# Function to create Lambda deployment package
create_lambda_package() {
    print_status "Creating Lambda deployment package..."
    
    # Create the zip file
    cd ../dist
    zip -r lambda.zip lambda/
    cd ../terraform
    
    print_success "Lambda package created!"
}

# Function to update environment file
update_env_file() {
    print_status "Updating environment configuration..."
    
    # Get outputs from Terraform
    DB_HOST=$(terraform output -raw database_endpoint)
    DB_PORT=$(terraform output -raw database_port)
    OPENSEARCH_ENDPOINT=$(terraform output -raw opensearch_endpoint)
    REDIS_HOST=$(terraform output -raw redis_endpoint)
    REDIS_PORT=$(terraform output -raw redis_port)
    S3_BUCKET_NAME=$(terraform output -raw s3_bucket_name)
    SQS_QUEUE_URL=$(terraform output -raw sqs_queue_url)
    SNS_TOPIC_ARN=$(terraform output -raw sns_topic_arn)
    API_GATEWAY_URL=$(terraform output -raw api_gateway_url)
    
    # Update .env file
    cat > ../.env << EOF
# AWS Configuration (Updated by Terraform)
AWS_REGION=ap-southeast-1

# Database Configuration
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_NAME=knowledge_management
DB_USER=kms_user
DB_SSL=true

# Redis Configuration
REDIS_HOST=${REDIS_HOST}
REDIS_PORT=${REDIS_PORT}

# OpenSearch Configuration
OPENSEARCH_ENDPOINT=https://${OPENSEARCH_ENDPOINT}
OPENSEARCH_USERNAME=admin

# S3 Configuration
S3_BUCKET_NAME=${S3_BUCKET_NAME}
S3_REGION=ap-southeast-1

# SQS/SNS Configuration
SQS_QUEUE_URL=${SQS_QUEUE_URL}
SNS_TOPIC_ARN=${SNS_TOPIC_ARN}

# Application Configuration
NODE_ENV=production
PORT=3000
API_VERSION=v1

# Thai Language Support
LOCALE=th_TH.UTF-8
LANGUAGE=th
LC_ALL=th_TH.UTF-8

# Bedrock Configuration
BEDROCK_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
BEDROCK_EMBEDDING_MODEL_ID=amazon.titan-embed-text-v1

# Textract Configuration
TEXTRACT_REGION=ap-southeast-1

# Logging
LOG_LEVEL=info
CLOUDWATCH_LOG_GROUP=/aws/lambda/kms-dev-api

# API Gateway URL
API_GATEWAY_URL=${API_GATEWAY_URL}
EOF
    
    print_success "Environment file updated!"
}

# Main deployment function
main() {
    print_status "Starting Knowledge Management System deployment..."
    
    # Check if terraform.tfvars exists
    if [ ! -f "terraform.tfvars" ]; then
        print_warning "terraform.tfvars not found. Creating from example..."
        cp terraform.tfvars.example terraform.tfvars
        print_warning "Please edit terraform.tfvars with your configuration and run this script again."
        exit 1
    fi
    
    check_prerequisites
    create_lambda_package
    init_terraform
    validate_terraform
    plan_deployment
    
    # Ask for confirmation before applying
    echo
    print_warning "This will create AWS resources that may incur costs."
    read -p "Do you want to proceed with the deployment? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        apply_deployment
        update_env_file
        show_outputs
        
        echo
        print_success "🎉 Knowledge Management System deployed successfully!"
        print_status "API Gateway URL: $(terraform output -raw api_gateway_url)"
        print_status "Test your deployment with: $(terraform output -raw quick_test_command)"
        
        echo
        print_status "Next steps:"
        echo "1. Run database initialization: cd .. && npm run init:db"
        echo "2. Verify deployment: cd .. && npm run verify"
        echo "3. Test API endpoints: $(terraform output -raw quick_test_command)"
    else
        print_status "Deployment cancelled."
        exit 0
    fi
}

# Run main function
main "$@"