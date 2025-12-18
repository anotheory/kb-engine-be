/**
 * Database module exports
 * Main entry point for all database-related functionality
 */

// Connection and configuration
export { 
  initializeDatabase, 
  executeQuery, 
  executeTransaction, 
  checkDatabaseHealth,
  db 
} from './connection';

// Migrations
export { 
  runMigrations, 
  verifySchema, 
  resetDatabase 
} from './migrations';

// Repositories
export {
  BaseRepository,
  CategoryRepository,
  DocumentRepository,
  categoryRepository,
  documentRepository
} from './repositories';

// Models
export * from '../models';