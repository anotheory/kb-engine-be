import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { logger } from '../utils/logger';
import { DatabaseConfig } from '../models';

/**
 * Database connection manager with AWS Secrets Manager integration
 * Supports Thai language and UTF-8 encoding
 */
class DatabaseManager {
  private pool: Pool | null = null;
  private config: DatabaseConfig | null = null;
  private secretsClient: SecretsManagerClient;

  constructor() {
    this.secretsClient = new SecretsManagerClient({
      region: process.env.AWS_REGION || 'us-east-1'
    });
  }

  /**
   * Initialize database connection with credentials from AWS Secrets Manager
   */
  async initialize(): Promise<void> {
    try {
      // Get database credentials from AWS Secrets Manager
      const secretArn = process.env.DB_SECRET_ARN;
      if (!secretArn) {
        throw new Error('DB_SECRET_ARN environment variable not set');
      }

      const command = new GetSecretValueCommand({
        SecretId: secretArn
      });

      const response = await this.secretsClient.send(command);
      if (!response.SecretString) {
        throw new Error('No secret string found in AWS Secrets Manager');
      }

      const credentials = JSON.parse(response.SecretString);

      this.config = {
        host: process.env.DB_HOST || credentials.host,
        port: parseInt(process.env.DB_PORT || credentials.port || '5432'),
        database: process.env.DB_NAME || credentials.dbname,
        username: credentials.username,
        password: credentials.password,
        ssl: true,
        pool_size: parseInt(process.env.DB_POOL_SIZE || '10')
      };

      // Create connection pool with Thai language support
      this.pool = new Pool({
        host: this.config.host,
        port: this.config.port,
        database: this.config.database,
        user: this.config.username,
        password: this.config.password,
        ssl: this.config.ssl ? { rejectUnauthorized: false } : false,
        max: this.config.pool_size,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        // Ensure UTF-8 encoding for Thai language support
        application_name: 'knowledge-management-system',
        statement_timeout: 30000,
        query_timeout: 30000
      });

      // Test connection and set Thai language support
      await this.testConnection();
      
      logger.info('Database connection initialized successfully', {
        host: this.config.host,
        port: this.config.port,
        database: this.config.database,
        poolSize: this.config.pool_size
      });

    } catch (error) {
      logger.error('Failed to initialize database connection', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Test database connection and configure Thai language support
   */
  private async testConnection(): Promise<void> {
    if (!this.pool) {
      throw new Error('Database pool not initialized');
    }

    const client = await this.pool.connect();
    try {
      // Test basic connectivity
      const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
      logger.info('Database connection test successful', {
        currentTime: result.rows[0].current_time,
        pgVersion: result.rows[0].pg_version
      });

      // Set session parameters for Thai language support
      await client.query("SET client_encoding = 'UTF8'");
      
      logger.info('Thai language support configured for database session');

    } finally {
      client.release();
    }
  }

  /**
   * Execute a query with parameters
   */
  async query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    if (!this.pool) {
      throw new Error('Database not initialized. Call initialize() first.');
    }

    const start = Date.now();
    try {
      const result = await this.pool.query<T>(text, params);
      const duration = Date.now() - start;
      
      logger.debug('Database query executed', {
        query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        duration,
        rowCount: result.rowCount
      });

      return result;
    } catch (error) {
      const duration = Date.now() - start;
      logger.error('Database query failed', {
        query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        duration,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Get a client from the pool for transactions
   */
  async getClient(): Promise<PoolClient> {
    if (!this.pool) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.pool.connect();
  }

  /**
   * Execute multiple queries in a transaction
   */
  async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.getClient();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Check if database is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      if (!this.pool) {
        return false;
      }
      
      const result = await this.query('SELECT 1 as health_check');
      return result.rows.length > 0 && result.rows[0].health_check === 1;
    } catch (error) {
      logger.error('Database health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return false;
    }
  }

  /**
   * Close all database connections
   */
  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      logger.info('Database connections closed');
    }
  }

  /**
   * Get current pool status
   */
  getPoolStatus() {
    if (!this.pool) {
      return null;
    }

    return {
      totalCount: this.pool.totalCount,
      idleCount: this.pool.idleCount,
      waitingCount: this.pool.waitingCount
    };
  }
}

// Singleton instance
export const db = new DatabaseManager();

// Helper functions for common operations
export async function initializeDatabase(): Promise<void> {
  await db.initialize();
}

export async function executeQuery<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
  return db.query<T>(text, params);
}

export async function executeTransaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  return db.transaction(callback);
}

export async function checkDatabaseHealth(): Promise<boolean> {
  return db.healthCheck();
}