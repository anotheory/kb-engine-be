/**
 * Data Models for Knowledge Management System
 * Supports Thai language content and metadata
 */

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
  preferences: UserPreferences;
  created_at: Date;
  updated_at: Date;
  last_login?: Date;
}

export interface UserPreferences {
  language: 'th' | 'en';
  theme: 'light' | 'dark';
  notifications_enabled: boolean;
  search_history_enabled: boolean;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  content_type: 'pdf' | 'image' | 'text';
  file_path: string;
  s3_key: string;
  file_size: number;
  checksum: string;
  language: 'th' | 'en' | 'mixed';
  category_id: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  version: number;
  status: 'active' | 'archived' | 'deleted';
  metadata: DocumentMetadata;
}

export interface DocumentMetadata {
  author?: string;
  keywords: string[];
  summary?: string;
  page_count?: number;
  extracted_entities: string[];
  confidence_score: number;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface Category {
  id: string;
  name: string;
  name_th: string;
  description?: string;
  description_th?: string;
  parent_id?: string;
  path: string; // Hierarchical path like "/finance/reports"
  level: number;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
  document_count: number;
}

export interface DocumentChange {
  id: string;
  document_id: string;
  change_type: 'created' | 'updated' | 'deleted' | 'moved' | 'categorized';
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  changed_by: string;
  change_reason?: string;
  created_at: Date;
  notification_sent: boolean;
}

export interface SearchIndex {
  id: string;
  document_id: string;
  content_vector: number[]; // Embedding vector
  content_text: string;
  title_vector: number[];
  title_text: string;
  keywords: string[];
  language: 'th' | 'en';
  last_indexed: Date;
  index_version: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_token: string;
  expires_at: Date;
  created_at: Date;
  last_activity: Date;
  ip_address?: string;
  user_agent?: string;
}

// Database connection types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl: boolean;
  pool_size: number;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface SearchResult {
  document: Document;
  score: number;
  highlights: string[];
  category: Category;
}

export interface QuestionAnswerRequest {
  question: string;
  language?: 'th' | 'en';
  context_limit?: number;
}

export interface QuestionAnswerResponse {
  question: string;
  answer: string;
  confidence: number;
  sources: SearchResult[];
  timestamp: string;
}