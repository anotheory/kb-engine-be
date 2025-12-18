import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from './connection';
import { logger } from '../utils/logger';

/**
 * Database migration system for Knowledge Management System
 * Handles schema creation and updates with Thai language support
 */

interface Migration {
  id: string;
  name: string;
  sql: string;
  applied_at?: Date;
}

/**
 * Create migrations tracking table
 */
async function createMigrationsTable(): Promise<void> {
  const sql = `
    CREATE TABLE IF NOT EXISTS migrations (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;
  
  await db.query(sql);
  logger.info('Migrations table created or verified');
}

/**
 * Get list of applied migrations
 */
async function getAppliedMigrations(): Promise<string[]> {
  try {
    const result = await db.query('SELECT id FROM migrations ORDER BY applied_at');
    return result.rows.map(row => row.id);
  } catch (error) {
    // If migrations table doesn't exist, return empty array
    return [];
  }
}

/**
 * Apply a single migration
 */
async function applyMigration(migration: Migration): Promise<void> {
  await db.transaction(async (client) => {
    // Execute the migration SQL
    await client.query(migration.sql);
    
    // Record the migration as applied
    await client.query(
      'INSERT INTO migrations (id, name) VALUES ($1, $2)',
      [migration.id, migration.name]
    );
    
    logger.info('Migration applied successfully', {
      id: migration.id,
      name: migration.name
    });
  });
}

/**
 * Run all pending migrations
 */
export async function runMigrations(): Promise<void> {
  try {
    logger.info('Starting database migrations');

    // Ensure migrations table exists
    await createMigrationsTable();

    // Get applied migrations
    const appliedMigrations = await getAppliedMigrations();
    logger.info('Found applied migrations', { count: appliedMigrations.length });

    // Define migrations in order
    const migrations: Migration[] = [
      {
        id: '001_initial_schema',
        name: 'Create initial database schema with Thai language support',
        sql: readFileSync(join(__dirname, 'schema.sql'), 'utf8')
      },
      {
        id: '002_seed_categories',
        name: 'Insert default categories with Thai names',
        sql: readFileSync(join(__dirname, 'seeds', 'categories.sql'), 'utf8')
      }
    ];

    // Apply pending migrations
    let appliedCount = 0;
    for (const migration of migrations) {
      if (!appliedMigrations.includes(migration.id)) {
        await applyMigration(migration);
        appliedCount++;
      } else {
        logger.debug('Migration already applied', { id: migration.id });
      }
    }

    if (appliedCount > 0) {
      logger.info('Database migrations completed', { appliedCount });
    } else {
      logger.info('No pending migrations found');
    }

  } catch (error) {
    logger.error('Migration failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}

/**
 * Reset database (drop all tables and rerun migrations)
 * WARNING: This will delete all data!
 */
export async function resetDatabase(): Promise<void> {
  logger.warn('Resetting database - all data will be lost!');
  
  try {
    // Drop all tables in correct order (respecting foreign keys)
    const dropTables = [
      'DROP TABLE IF EXISTS user_sessions CASCADE',
      'DROP TABLE IF EXISTS search_index CASCADE',
      'DROP TABLE IF EXISTS document_changes CASCADE',
      'DROP TABLE IF EXISTS documents CASCADE',
      'DROP TABLE IF EXISTS categories CASCADE',
      'DROP TABLE IF EXISTS users CASCADE',
      'DROP TABLE IF EXISTS migrations CASCADE'
    ];

    for (const sql of dropTables) {
      await db.query(sql);
    }

    logger.info('All tables dropped');

    // Rerun migrations
    await runMigrations();
    
    logger.info('Database reset completed');

  } catch (error) {
    logger.error('Database reset failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}

/**
 * Verify database schema integrity
 */
export async function verifySchema(): Promise<boolean> {
  try {
    const requiredTables = [
      'users',
      'categories', 
      'documents',
      'document_changes',
      'search_index',
      'user_sessions',
      'migrations'
    ];

    for (const table of requiredTables) {
      const result = await db.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [table]
      );

      if (!result.rows[0].exists) {
        logger.error('Required table missing', { table });
        return false;
      }
    }

    logger.info('Database schema verification passed');
    return true;

  } catch (error) {
    logger.error('Schema verification failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    return false;
  }
}