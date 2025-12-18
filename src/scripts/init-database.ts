#!/usr/bin/env ts-node

/**
 * Database initialization script
 * Sets up the database schema and seed data for the Knowledge Management System
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { initializeDatabase } from '../database/connection';
import { runMigrations, verifySchema } from '../database/migrations';
import { logger } from '../utils/logger';

async function initDatabase(): Promise<void> {
  try {
    logger.info('Starting database initialization...');

    // Initialize database connection
    logger.info('Initializing database connection...');
    await initializeDatabase();

    // Run migrations
    logger.info('Running database migrations...');
    await runMigrations();

    // Verify schema
    logger.info('Verifying database schema...');
    const schemaValid = await verifySchema();
    
    if (!schemaValid) {
      throw new Error('Database schema verification failed');
    }

    logger.info('Database initialization completed successfully!');

    // Log summary
    const { db } = await import('../database/connection');
    
    // Get table counts
    const tables = ['users', 'categories', 'documents', 'document_changes', 'search_index', 'user_sessions'];
    const counts: Record<string, number> = {};
    
    for (const table of tables) {
      try {
        const result = await db.query(`SELECT COUNT(*) as count FROM ${table}`);
        counts[table] = parseInt(result.rows[0].count);
      } catch (error) {
        counts[table] = 0;
      }
    }

    logger.info('Database summary:', {
      tables: Object.keys(counts).length,
      records: counts
    });

    // Test Thai language support
    logger.info('Testing Thai language support...');
    const testResult = await db.query(`
      SELECT 
        'สวัสดีครับ' as thai_text,
        to_tsvector('thai', 'สวัสดีครับ ระบบจัดการความรู้') as thai_vector,
        'UTF-8' as encoding
    `);
    
    logger.info('Thai language test successful:', {
      thaiText: testResult.rows[0].thai_text,
      encoding: testResult.rows[0].encoding
    });

    process.exit(0);

  } catch (error) {
    logger.error('Database initialization failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, closing database connections...');
  const { db } = await import('../database/connection');
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, closing database connections...');
  const { db } = await import('../database/connection');
  await db.close();
  process.exit(0);
});

// Run initialization
if (require.main === module) {
  initDatabase();
}

export { initDatabase };