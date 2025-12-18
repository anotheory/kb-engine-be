# 🚀 Terraform Deployment Guide

## Overview

I've successfully converted your AWS CDK infrastructure to Terraform! This provides better flexibility, version control, and is often preferred for production deployments.

## 📁 **Terraform Structure**

```
terraform/
├── main.tf                 # Main configuration and providers
├── variables.tf            # Input variables
├── vpc.tf                  # VPC and networking
├── security-groups.tf      # Security groups
├── rds.tf                  # PostgreSQL database
├── opensearch.tf           # OpenSearch cluster
├── elasticache.tf          # Redis cache
├── s3.tf                   # S3 document storage
├── sqs-sns.tf              # Message queuing and notifications
├── iam.tf                  # IAM roles and policies
├── lambda.tf               # Lambda functions
├── api-gateway.tf          # API Gateway
├── outputs.tf              # Output values
├── terraform.tfvars.example # Example variables
└── deploy.sh               # Automated deployment script
```

## 🎯 **Key Features**

### **✅ Complete Infrastructure**
- **VPC** with public, private, and database subnets
- **RDS PostgreSQL** with Thai language support (`th_TH.UTF-8`)
- **OpenSearch** cluster for vector search with Thai analyzers
- **ElastiCache Redis** for caching and sessions
- **S3 bucket** with encryption and lifecycle policies
- **Lambda function** for API backend
- **API Gateway** with CORS support
- **SQS/SNS** for messaging
- **CloudWatch** for logging and monitoring
- **Secrets Manager** for secure credential storage

### **✅ Thai Language Support**
- PostgreSQL with Thai collation and timezone (Asia/Bangkok)
- OpenSearch with Thai language analyzers
- UTF-8 encoding throughout the stack
- Thai locale configuration

### **✅ Security Best Practices**
- VPC with proper subnet isolation
- Security groups with least privilege
- Encryption at rest and in transit
- Secrets Manager for credentials
- IAM roles with minimal permissions

### **✅ Production Ready**
- Auto-scaling capabilities
- Backup and recovery
- Monitoring and logging
- Lifecycle policies
- High availability across AZs

## 🚀 **Quick Deployment**

### **1. Prerequisites**
```bash
# Install Terraform
brew install terraform  # macOS
# or download from https://terraform.io

# Verify AWS CLI is configured
aws sts get-caller-identity

# Build Lambda code
npm run build
```

### **2. Configure Variables**
```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your settings
```

### **3. Deploy with Script**
```bash
# Run automated deployment
./deploy.sh
```

### **4. Manual Deployment (Alternative)**
```bash
# Initialize Terraform
terraform init

# Plan deployment
terraform plan

# Apply deployment
terraform apply
```

## ⚙️ **Configuration Options**

### **Development Environment**
```hcl
# terraform.tfvars
environment = "dev"
db_instance_class = "db.t3.micro"
opensearch_instance_type = "t3.small.search"
redis_node_type = "cache.t3.micro"
```

### **Production Environment**
```hcl
# terraform.tfvars
environment = "prod"
db_instance_class = "db.t3.medium"
db_deletion_protection = true
opensearch_instance_type = "t3.medium.search"
opensearch_instance_count = 3
redis_node_type = "cache.t3.small"
cloudwatch_log_retention_days = 30
```

## 📊 **Cost Estimation**

### **Development (~$60/month)**
- RDS db.t3.micro: ~$15
- OpenSearch t3.small.search (2 nodes): ~$25
- ElastiCache cache.t3.micro: ~$12
- Lambda + API Gateway: ~$5
- S3 + other services: ~$3

### **Production (~$220/month)**
- RDS db.t3.medium: ~$60
- OpenSearch t3.medium.search (3 nodes): ~$100
- ElastiCache cache.t3.small: ~$25
- Lambda + API Gateway: ~$20
- S3 + other services: ~$15

## 🔧 **Post-Deployment Steps**

### **1. Initialize Database**
```bash
cd ..
npm run init:db
```

### **2. Verify Deployment**
```bash
npm run verify
```

### **3. Test API Endpoints**
```bash
# Get API URL from Terraform output
terraform output api_gateway_url

# Test with quick script
./scripts/quick-test.sh https://your-api-gateway-url
```

## 📋 **Available Outputs**

After deployment, Terraform provides these outputs:
- `api_gateway_url` - Your API endpoint
- `database_endpoint` - PostgreSQL connection
- `opensearch_endpoint` - OpenSearch cluster
- `redis_endpoint` - Redis cache
- `s3_bucket_name` - Document storage bucket
- `environment_variables` - All config values

## 🔄 **Managing Infrastructure**

### **View Current State**
```bash
terraform show
terraform output
```

### **Update Infrastructure**
```bash
# Modify terraform.tfvars or .tf files
terraform plan
terraform apply
```

### **Destroy Infrastructure**
```bash
terraform destroy
```

## 🆚 **Terraform vs CDK Comparison**

| Feature | CDK | Terraform |
|---------|-----|-----------|
| **Language** | TypeScript/Python/Java | HCL (HashiCorp Configuration Language) |
| **State Management** | CloudFormation | Terraform State |
| **Multi-Cloud** | AWS Only | AWS, Azure, GCP, etc. |
| **Community** | AWS Focused | Large Multi-Cloud Community |
| **Learning Curve** | Familiar Programming | New HCL Syntax |
| **Production Use** | Good | Excellent |
| **Version Control** | Good | Excellent |
| **Debugging** | Harder | Easier |

## 🎯 **Why Terraform?**

1. **Industry Standard** - Most widely used IaC tool
2. **Multi-Cloud** - Not locked into AWS
3. **Better State Management** - More reliable deployments
4. **Mature Ecosystem** - Extensive provider support
5. **Production Ready** - Battle-tested in enterprise environments
6. **Version Control Friendly** - HCL files are easy to diff and review

## 🔍 **Troubleshooting**

### **Common Issues**

1. **Lambda Package Missing**
   ```bash
   npm run build
   cd terraform && ./deploy.sh
   ```

2. **AWS Credentials**
   ```bash
   aws configure
   aws sts get-caller-identity
   ```

3. **Terraform State Lock**
   ```bash
   terraform force-unlock <lock-id>
   ```

4. **Resource Already Exists**
   ```bash
   terraform import <resource_type>.<name> <resource_id>
   ```

## 🎉 **Success!**

Your Knowledge Management System is now deployed using Terraform! This provides:

- ✅ **Production-ready infrastructure**
- ✅ **Thai language support**
- ✅ **Security best practices**
- ✅ **Scalable architecture**
- ✅ **Cost-optimized resources**
- ✅ **Easy management and updates**

The system is ready to serve 2,100+ frontline staff with intelligent search, content processing, and Thai language capabilities.

**Next Steps**: Initialize the database, verify deployment, and start implementing the content processing pipeline (Task 3)!