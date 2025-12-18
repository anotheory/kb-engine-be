# Knowledge Management System Design Document

## Overview

The Knowledge Management System (KMS) is a comprehensive platform designed to serve Turbo Finance's 2,100+ frontline staff with intelligent search, organized browsing, and change awareness capabilities. The system addresses three core needs: advanced searchability beyond exact matches, intuitive content browsing with categorization, and comprehensive change tracking for compliance and awareness.

The architecture leverages modern AI technologies including semantic search with vector embeddings, automated content processing pipelines, and intelligent categorization systems to transform how staff access and utilize organizational knowledge.

### Content Characteristics

Based on the provided dataset and existing content repository, the system must handle:

- **Language**: Primarily Thai language content requiring Thai NLP capabilities
- **Dataset Structure**: Pre-curated Knowledge Base containing:
  - **Policies**: Text files and PDF documents with organizational policies and procedures
  - **Visual Content**: Image files and infographic media containing procedural and policy information
- **File Formats**: PDF documents (primary), images (PNG, GIF), text files, and web-crawled HTML content
- **Content Types**:
  - สื่อความสาขา (Branch Communications) - operational updates and procedures
  - ประกาศ (Announcements) - official company announcements
  - Product Documentation - Horaland, vehicles (motorcycles, cars, tractors), land mortgages, insurance
  - Operational Procedures - step-by-step guides and workflows
  - KPI/Incentive Documents - performance metrics and compensation information
  - Campaign Materials - marketing and sales campaigns
- **Organization**: Chronological structure (year/month folders) with 2023-2025 content
- **Versioning**: Multiple versions of documents indicated by suffixes (-1, -2, etc.)
- **Volume**: Thousands of PDF files organized across multiple years and categories

### Mandatory API Requirements

The system must implement a standardized API endpoint for automated testing and integration:

**Question-Answer API Endpoint**
- **Method**: POST
- **Path**: `/api/v1/question-answer`
- **Request Schema**:
  ```json
  {
    "question": "ลูกค้าอาชีพทหาร สามารถกู้แคมเปญพิเศษได้หรือไม่"
  }
  ```
- **Response Schema**:
  ```json
  {
    "answer": "ได้"
  }
  ```
- **Purpose**: Enable automated accuracy testing and provide direct question-answering capabilities
- **Requirements**: Must process Thai language questions and provide concise, accurate answers based on the knowledge base

## Architecture

The system follows a microservices architecture with the following high-level components:

```mermaid
graph TB
    UI[React Frontend on CloudFront]
    APIGW[Amazon API Gateway]
    
    subgraph "AWS Lambda Services"
        SS[Semantic Search Service]
        CS[Content Service]
        US[User Service]
        NS[Notification Service]
    end
    
    subgraph "Processing Pipeline"
        IP[Ingestion Pipeline - Lambda]
        PP[Processing Pipeline - Lambda]
        IS[Indexing Service - Lambda]
    end
    
    subgraph "AWS Data Layer"
        OS[(Amazon OpenSearch)]
        RDS[(Amazon RDS PostgreSQL)]
        S3[(Amazon S3)]
        REDIS[(ElastiCache Redis)]
    end
    
    subgraph "AWS AI/ML Services"
        BEDROCK[Amazon Bedrock]
        TEXTRACT[Amazon Textract]
    end
    
    subgraph "AWS Infrastructure"
        SQS[Amazon SQS]
        SNS[Amazon SNS]
        COGNITO[Amazon Cognito]
        CLOUDWATCH[CloudWatch]
    end
    
    UI --> APIGW
    APIGW --> SS
    APIGW --> CS
    APIGW --> US
    APIGW --> NS
    
    SS --> OS
    SS --> RDS
    CS --> RDS
    CS --> S3
    
    S3 --> IP
    IP --> PP
    PP --> TEXTRACT
    PP --> BEDROCK
    PP --> IS
    IS --> OS
    IS --> RDS
    SS --> BEDROCK
    
    NS --> SNS
    PP --> SQS
    APIGW --> COGNITO
```

### Technology Stack (AWS-Based)

- **Cloud Platform**: Amazon Web Services (AWS) for complete infrastructure
- **Frontend**: React.js with TypeScript deployed on AWS Amplify or CloudFront + S3
- **Backend**: Node.js with Express.js on AWS Lambda or ECS for API services
- **Vector Database**: Amazon OpenSearch Service with vector search capabilities for semantic search
- **Primary Database**: Amazon RDS PostgreSQL for structured data and metadata with Thai text collation
- **File Storage**: Amazon S3 for document storage with CloudFront CDN for fast global access
- **Cache**: Amazon ElastiCache (Redis) for performance optimization and search result caching
- **AI/ML**: 
  - **Amazon Bedrock** as the primary AI model provider for embeddings and NLP
  - Claude 3 (Anthropic) via Bedrock for Thai language understanding and question answering
  - Amazon Titan Embeddings for multilingual vector generation
  - Bedrock's foundation models for text processing and semantic search
- **OCR**: 
  - Amazon Textract for document text extraction with Thai language support
  - Tesseract with Thai language pack as fallback for image text extraction
- **PDF Processing**: AWS Lambda functions with PDF processing libraries for text extraction
- **Message Queue**: Amazon SQS for asynchronous processing with SNS for notifications
- **Search Enhancement**: Amazon OpenSearch Service for full-text search with Thai language analyzers
- **API Gateway**: Amazon API Gateway for REST API management and rate limiting
- **Authentication**: Amazon Cognito for user authentication and authorization
- **Monitoring**: Amazon CloudWatch for logging, monitoring, and alerting
- **Infrastructure**: AWS CDK or CloudFormation for infrastructure as code

## Components and Interfaces

### 1. Web User Interface

**Purpose**: Provides the primary interaction layer for frontline staff

**Key Features**:
- Intelligent search interface with autocomplete and suggestions
- Category-based browsing with hierarchical navigation
- Document viewer with highlighting and annotations
- Change notification dashboard
- User preference and personalization settings
- Thai language support with proper text rendering and input methods

**Interfaces**:
- REST API calls to backend services
- WebSocket connections for real-time notifications
- File upload interface for content submission
- Question-answer interface for direct queries

### 1.1. Question-Answer API Interface

**Purpose**: Provides the mandatory API endpoint for automated testing and direct question answering

**Implementation Requirements**:
- Must handle Thai language input with proper encoding (UTF-8)
- Response time should be under 3 seconds for typical queries
- Must provide accurate answers based on the curated knowledge base
- Should log all queries for performance monitoring and improvement

**API Specification**:
```typescript
interface QuestionAnswerAPI {
  endpoint: '/api/v1/question-answer'
  method: 'POST'
  requestBody: {
    question: string // Thai language question
  }
  responseBody: {
    answer: string // Concise Thai language answer
  }
  headers: {
    'Content-Type': 'application/json; charset=utf-8'
    'Accept': 'application/json'
  }
}
```

### 2. Semantic Search Service

**Purpose**: Handles all search operations using AI-powered semantic understanding

**Key Features**:
- Vector similarity search using Amazon Titan Embeddings
- Query expansion and synonym handling via Bedrock models
- Typo tolerance and fuzzy matching
- Natural language query processing using Claude 3 via Bedrock
- Result ranking and relevance scoring
- Direct question-answering capabilities using Bedrock foundation models for API endpoint

**Interfaces**:
```typescript
interface SearchService {
  search(query: string, filters?: SearchFilters): Promise<SearchResults>
  getSuggestions(partialQuery: string): Promise<string[]>
  getRelatedContent(documentId: string): Promise<Document[]>
  answerQuestion(question: string): Promise<string> // For mandatory API endpoint
}

interface QuestionAnswerService {
  processQuestion(question: string): Promise<QuestionAnswerResponse>
  extractAnswer(context: string[], question: string): Promise<string>
  validateAnswer(answer: string): boolean
}

interface QuestionAnswerResponse {
  answer: string
  confidence: number
  sources: DocumentReference[]
  processingTime: number
}
```

### 3. Content Processing Pipeline

**Purpose**: Automatically ingests, processes, and indexes new content

**Key Features**:
- Multi-format file processing (PDF, images, text, Office documents)
- OCR text extraction from images and scanned documents
- Metadata extraction and enrichment
- Automatic categorization using Amazon Bedrock AI classification models
- Duplicate detection and content deduplication using Bedrock embeddings

**Interfaces**:
```typescript
interface ProcessingPipeline {
  ingestContent(source: ContentSource): Promise<ProcessingJob>
  processDocument(document: RawDocument): Promise<ProcessedDocument>
  extractText(file: File): Promise<ExtractedText>
  categorizeContent(content: ProcessedDocument): Promise<Category[]>
}
```

### 4. Change Tracking System

**Purpose**: Monitors content changes and maintains version history

**Key Features**:
- Automatic change detection using content hashing
- Version control with diff generation
- Change notification system
- Audit trail maintenance
- Rollback capabilities for administrators

**Interfaces**:
```typescript
interface ChangeTracker {
  detectChanges(oldContent: Document, newContent: Document): Promise<ChangeSet>
  getVersionHistory(documentId: string): Promise<Version[]>
  notifyStakeholders(changes: ChangeSet): Promise<void>
  generateDiff(version1: string, version2: string): Promise<Diff>
}
```

### 5. Content Management Service

**Purpose**: Manages document storage, retrieval, and organization

**Key Features**:
- Hierarchical content organization
- Tag and category management
- Access control and permissions
- Content lifecycle management
- Bulk operations for administrators

**Interfaces**:
```typescript
interface ContentService {
  getDocument(id: string): Promise<Document>
  getCategory(categoryId: string): Promise<Category>
  searchByCategory(categoryId: string, filters?: Filters): Promise<Document[]>
  updateDocument(id: string, updates: DocumentUpdate): Promise<Document>
}
```

## Data Models

### Document Model
```typescript
interface Document {
  id: string
  title: string
  content: string
  extractedText: string
  fileType: 'PDF' | 'IMAGE' | 'HTML' | 'OTHER'
  filePath: string
  originalFileName: string
  categories: Category[]
  tags: string[]
  metadata: DocumentMetadata
  versions: Version[]
  createdAt: Date
  updatedAt: Date
  lastModifiedBy: string
  accessLevel: AccessLevel
  language: 'th' | 'en'
  documentType: 'สื่อความสาขา' | 'ประกาศ' | 'ผลิตภัณฑ์' | 'ขั้นตอนการปฏิบัติงาน' | 'KPI' | 'แคมเปญ' | 'อื่นๆ'
  yearMonth: string // Format: YYYY-MM for chronological organization
  versionNumber: number // Extracted from filename suffixes
}

interface DocumentMetadata {
  fileSize: number
  pageCount?: number // For PDF files
  imageCount?: number // For documents with images
  processingStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  ocrConfidence?: number // OCR accuracy score
  lastIndexed: Date
  sourceUrl?: string // For web-crawled content
}
```

### Category Model
```typescript
interface Category {
  id: string
  name: string
  nameEn?: string // English translation for system use
  description: string
  parentId?: string
  children: Category[]
  documentCount: number
  iconUrl?: string
  displayOrder: number
  categoryType: 'PRODUCT' | 'OPERATION' | 'POLICY' | 'CAMPAIGN' | 'SYSTEM'
  keywords: string[] // Thai keywords for better categorization
}

// Predefined categories based on existing content structure
const PREDEFINED_CATEGORIES = {
  PRODUCTS: {
    HORALAND: 'Horaland',
    VEHICLES: 'รถยนต์/รถจักรยานยนต์/รถแทรกเตอร์',
    LAND_MORTGAGE: 'จำนำที่ดิน',
    NANO_FINANCE: 'นาโนไฟแนนซ์',
    INSURANCE: 'ประกัน'
  },
  OPERATIONS: {
    PROCEDURES: 'ขั้นตอนการปฏิบัติงาน',
    DOCUMENT_MANAGEMENT: 'การจัดการเอกสาร',
    SYSTEM_USAGE: 'การใช้งานระบบ',
    COMPLIANCE: 'การปฏิบัติตามกฎระเบียบ'
  },
  POLICIES: {
    ANNOUNCEMENTS: 'ประกาศ',
    BRANCH_COMMUNICATIONS: 'สื่อความสาขา',
    REGULATIONS: 'กฎระเบียบ'
  }
}
```

### Change Model
```typescript
interface Change {
  id: string
  documentId: string
  changeType: 'CREATE' | 'UPDATE' | 'DELETE'
  oldVersion?: string
  newVersion: string
  changes: FieldChange[]
  timestamp: Date
  author: string
  reason?: string
  notificationsSent: boolean
}
```

### User Model
```typescript
interface User {
  id: string
  email: string
  name: string
  role: UserRole
  department: string
  preferences: UserPreferences
  lastLoginAt: Date
  notificationSettings: NotificationSettings
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Search Result Relevance
*For any* search query, all returned results should be semantically relevant to the user's intent, with relevance scores decreasing monotonically in the result list
**Validates: Requirements 1.3, 1.4**

### Property 9: Question-Answer API Accuracy
*For any* valid Thai language question about policies or procedures, the API should return a factually correct answer based on the knowledge base content
**Validates: Mandatory API Requirements**

### Property 10: API Response Format Compliance
*For any* API request to the question-answer endpoint, the response should strictly conform to the specified JSON schema with proper Thai text encoding
**Validates: Mandatory API Requirements**

### Property 2: Content Processing Completeness
*For any* uploaded document in supported formats, the system should successfully extract and index all textual content, making it searchable
**Validates: Requirements 2.1, 2.2, 2.3**

### Property 3: Category Consistency
*For any* document, its assigned categories should be logically consistent and not contradict each other in the hierarchy
**Validates: Requirements 3.1, 3.2**

### Property 4: Change Detection Accuracy
*For any* content modification, the system should detect and record all changes with complete accuracy, including additions, deletions, and modifications
**Validates: Requirements 4.1, 4.3**

### Property 5: Version History Integrity
*For any* document, the version history should form a complete and unbroken chain from creation to current state
**Validates: Requirements 4.2, 4.4**

### Property 6: Access Control Enforcement
*For any* user request, the system should only return content that the user has permission to access based on their role and clearance level
**Validates: Requirements 8.3**

### Property 7: Search Index Consistency
*For any* document in the system, its content should be findable through search within a reasonable time after ingestion
**Validates: Requirements 6.2, 6.5**

### Property 8: Notification Delivery Completeness
*For any* critical update, all relevant stakeholders should receive notifications through their preferred channels
**Validates: Requirements 4.5, 8.2**

## Error Handling

### Search Service Errors
- **Query Processing Failures**: Graceful degradation to basic text search when semantic search fails
- **Vector Database Unavailability**: Fallback to cached results and basic text matching
- **Timeout Handling**: Progressive timeout with partial results display

### Content Processing Errors
- **OCR Failures**: Retry with different OCR engines, manual review queue for persistent failures
- **Format Parsing Errors**: Detailed error logging with administrator notifications
- **Categorization Failures**: Default to "Uncategorized" with manual review flags

### Change Detection Errors
- **Version Conflicts**: Automatic conflict resolution with administrator override capabilities
- **Notification Failures**: Retry mechanisms with escalation to alternative channels
- **Audit Trail Gaps**: System integrity checks with automatic gap detection and reporting

### System-Level Errors
- **Database Connection Issues**: Connection pooling with automatic failover
- **File Storage Failures**: Redundant storage with automatic replication
- **Service Unavailability**: Circuit breaker patterns with graceful degradation

## Testing Strategy

### Unit Testing
- Individual service components with mocked dependencies
- Data model validation and transformation logic
- Search algorithm accuracy with known test datasets
- Change detection logic with controlled document modifications

### Property-Based Testing
- Search relevance properties using generated queries and document sets
- Content processing completeness across various file formats and sizes
- Category consistency validation with hierarchical test data
- Access control enforcement with randomized user permissions and content

### Integration Testing
- End-to-end content ingestion and search workflows
- Cross-service communication and data consistency
- Real-time notification delivery and acknowledgment
- Performance testing under realistic load conditions

### User Acceptance Testing
- Frontline staff testing with actual organizational content
- Search effectiveness evaluation with real-world queries
- Usability testing for browse and discovery workflows
- Change awareness testing with simulated policy updates

The testing approach emphasizes both functional correctness and user experience validation, ensuring the system meets technical requirements while serving the practical needs of frontline staff in high-pressure customer service environments.