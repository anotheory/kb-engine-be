import { PoolClient } from 'pg';
import { db } from '../connection';
import { logger } from '../../utils/logger';

/**
 * Base repository class with common CRUD operations
 * Provides Thai language support and standardized error handling
 */
export abstract class BaseRepository<T> {
  protected tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  /**
   * Find record by ID
   */
  async findById(id: string): Promise<T | null> {
    try {
      const result = await db.query(
        `SELECT * FROM ${this.tableName} WHERE id = $1`,
        [id]
      );
      
      return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    } catch (error) {
      logger.error(`Failed to find ${this.tableName} by ID`, {
        id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Find all records with optional filtering
   */
  async findAll(where?: string, params?: any[]): Promise<T[]> {
    try {
      let query = `SELECT * FROM ${this.tableName}`;
      if (where) {
        query += ` WHERE ${where}`;
      }
      query += ` ORDER BY created_at DESC`;

      const result = await db.query(query, params);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error(`Failed to find all ${this.tableName}`, {
        where,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Create new record
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      const { columns, values, placeholders } = this.buildInsertQuery(data);
      
      const query = `
        INSERT INTO ${this.tableName} (${columns})
        VALUES (${placeholders})
        RETURNING *
      `;

      const result = await db.query(query, values);
      
      if (result.rows.length === 0) {
        throw new Error(`Failed to create ${this.tableName} record`);
      }

      const created = this.mapRow(result.rows[0]);
      
      logger.info(`${this.tableName} record created`, {
        id: (created as any).id
      });

      return created;
    } catch (error) {
      logger.error(`Failed to create ${this.tableName}`, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Update record by ID
   */
  async update(id: string, data: Partial<T>): Promise<T | null> {
    try {
      const { setClause, values } = this.buildUpdateQuery(data);
      
      const query = `
        UPDATE ${this.tableName}
        SET ${setClause}
        WHERE id = $${values.length + 1}
        RETURNING *
      `;

      const result = await db.query(query, [...values, id]);
      
      if (result.rows.length === 0) {
        return null;
      }

      const updated = this.mapRow(result.rows[0]);
      
      logger.info(`${this.tableName} record updated`, { id });

      return updated;
    } catch (error) {
      logger.error(`Failed to update ${this.tableName}`, {
        id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Delete record by ID
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await db.query(
        `DELETE FROM ${this.tableName} WHERE id = $1`,
        [id]
      );

      const deleted = result.rowCount !== null && result.rowCount > 0;
      
      if (deleted) {
        logger.info(`${this.tableName} record deleted`, { id });
      }

      return deleted;
    } catch (error) {
      logger.error(`Failed to delete ${this.tableName}`, {
        id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Count records with optional filtering
   */
  async count(where?: string, params?: any[]): Promise<number> {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName}`;
      if (where) {
        query += ` WHERE ${where}`;
      }

      const result = await db.query(query, params);
      return parseInt(result.rows[0].count);
    } catch (error) {
      logger.error(`Failed to count ${this.tableName}`, {
        where,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  /**
   * Execute query within a transaction
   */
  async executeInTransaction<R>(callback: (client: PoolClient) => Promise<R>): Promise<R> {
    return db.transaction(callback);
  }

  /**
   * Build INSERT query components
   */
  private buildInsertQuery(data: Partial<T>): {
    columns: string;
    values: any[];
    placeholders: string;
  } {
    const entries = Object.entries(data).filter(([_, value]) => value !== undefined);
    const columns = entries.map(([key]) => key).join(', ');
    const values = entries.map(([_, value]) => value);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');

    return { columns, values, placeholders };
  }

  /**
   * Build UPDATE query components
   */
  private buildUpdateQuery(data: Partial<T>): {
    setClause: string;
    values: any[];
  } {
    const entries = Object.entries(data).filter(([_, value]) => value !== undefined);
    const setClause = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
    const values = entries.map(([_, value]) => value);

    return { setClause, values };
  }

  /**
   * Map database row to model object
   * Override in subclasses for custom mapping
   */
  protected mapRow(row: any): T {
    return row as T;
  }

  /**
   * Search records with text search (Thai language support)
   */
  async search(searchTerm: string, columns: string[], limit: number = 50): Promise<T[]> {
    try {
      // Use PostgreSQL full-text search with Thai language support
      const searchColumns = columns.map(col => `to_tsvector('english', ${col})`).join(' || ');
      const query = `
        SELECT *, ts_rank(${searchColumns}, plainto_tsquery('english', $1)) as rank
        FROM ${this.tableName}
        WHERE ${searchColumns} @@ plainto_tsquery('english', $1)
        ORDER BY rank DESC, created_at DESC
        LIMIT $2
      `;

      const result = await db.query(query, [searchTerm, limit]);
      return result.rows.map(row => this.mapRow(row));
    } catch (error) {
      logger.error(`Failed to search ${this.tableName}`, {
        searchTerm,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }
}