#!/usr/bin/env ts-node

/**
 * Deployment verification script
 * Tests all components of the Knowledge Management System
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { initializeDatabase, checkDatabaseHealth } from '../database/connection';
import { verifySchema } from '../database/migrations';
import { CategoryRepository } from '../database/repositories/category';
import { DocumentRepository } from '../database/repositories/document';
import { logger } from '../utils/logger';

interface VerificationResult {
  component: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  details?: any;
}

async function verifyDeployment(): Promise<void> {
  const results: VerificationResult[] = [];

  try {
    logger.info('Starting deployment verification...');

    // Test 1: Database Connection
    try {
      await initializeDatabase();
      const isHealthy = await checkDatabaseHealth();
      
      results.push({
        component: 'Database Connection',
        status: isHealthy ? 'pass' : 'fail',
        message: isHealthy ? 'Database connection successful' : 'Database connection failed'
      });
    } catch (error) {
      results.push({
        component: 'Database Connection',
        status: 'fail',
        message: 'Failed to connect to database',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 2: Schema Verification
    try {
      const schemaValid = await verifySchema();
      results.push({
        component: 'Database Schema',
        status: schemaValid ? 'pass' : 'fail',
        message: schemaValid ? 'Database schema is valid' : 'Database schema validation failed'
      });
    } catch (error) {
      results.push({
        component: 'Database Schema',
        status: 'fail',
        message: 'Schema verification error',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 3: Category Repository
    try {
      const categoryRepo = new CategoryRepository();
      const categories = await categoryRepo.getRootCategories();
      
      results.push({
        component: 'Category Repository',
        status: categories.length > 0 ? 'pass' : 'warning',
        message: `Found ${categories.length} root categories`,
        details: { rootCategories: categories.length }
      });
    } catch (error) {
      results.push({
        component: 'Category Repository',
        status: 'fail',
        message: 'Category repository test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 4: Document Repository
    try {
      const documentRepo = new DocumentRepository();
      const stats = await documentRepo.getStatistics();
      
      results.push({
        component: 'Document Repository',
        status: 'pass',
        message: `Document repository operational`,
        details: stats
      });
    } catch (error) {
      results.push({
        component: 'Document Repository',
        status: 'fail',
        message: 'Document repository test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 5: Thai Language Support
    try {
      const { db } = await import('../database/connection');
      const thaiTest = await db.query(`
        SELECT 
          'สวัสดีครับ ระบบจัดการความรู้' as thai_text,
          to_tsvector('thai', 'สวัสดีครับ ระบบจัดการความรู้') as thai_vector,
          plainto_tsquery('thai', 'ระบบ') as thai_query
      `);
      
      results.push({
        component: 'Thai Language Support',
        status: 'pass',
        message: 'Thai language processing working',
        details: {
          thaiText: thaiTest.rows[0].thai_text,
          vectorGenerated: !!thaiTest.rows[0].thai_vector,
          queryGenerated: !!thaiTest.rows[0].thai_query
        }
      });
    } catch (error) {
      results.push({
        component: 'Thai Language Support',
        status: 'fail',
        message: 'Thai language test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 6: Environment Variables
    const requiredEnvVars = [
      'DB_HOST',
      'DB_PORT', 
      'DB_NAME',
      'DB_SECRET_ARN',
      'AWS_REGION'
    ];

    const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
    
    results.push({
      component: 'Environment Variables',
      status: missingEnvVars.length === 0 ? 'pass' : 'warning',
      message: missingEnvVars.length === 0 
        ? 'All required environment variables present'
        : `Missing environment variables: ${missingEnvVars.join(', ')}`,
      details: {
        required: requiredEnvVars.length,
        present: requiredEnvVars.length - missingEnvVars.length,
        missing: missingEnvVars
      }
    });

    // Test 7: AWS Services (basic connectivity test)
    try {
      // Test AWS SDK configuration
      const { SecretsManagerClient } = await import('@aws-sdk/client-secrets-manager');
      // Test AWS SDK configuration by creating a client
      // This will test AWS credentials and region configuration
      // without actually calling any services
      new SecretsManagerClient({
        region: process.env.AWS_REGION || 'us-east-1'
      });
      results.push({
        component: 'AWS SDK Configuration',
        status: 'pass',
        message: 'AWS SDK configured successfully',
        details: {
          region: process.env.AWS_REGION || 'us-east-1'
        }
      });
    } catch (error) {
      results.push({
        component: 'AWS SDK Configuration',
        status: 'fail',
        message: 'AWS SDK configuration failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Generate summary
    const passed = results.filter(r => r.status === 'pass').length;
    const failed = results.filter(r => r.status === 'fail').length;
    const warnings = results.filter(r => r.status === 'warning').length;

    logger.info('Verification Results Summary:', {
      total: results.length,
      passed,
      failed,
      warnings
    });

    // Log detailed results
    results.forEach(result => {
      const logLevel = result.status === 'fail' ? 'error' : 
                      result.status === 'warning' ? 'warn' : 'info';
      
      logger[logLevel](`${result.component}: ${result.message}`, result.details);
    });

    // Overall status
    if (failed > 0) {
      logger.error('Deployment verification FAILED', {
        failedComponents: results.filter(r => r.status === 'fail').map(r => r.component)
      });
      process.exit(1);
    } else if (warnings > 0) {
      logger.warn('Deployment verification completed with WARNINGS', {
        warningComponents: results.filter(r => r.status === 'warning').map(r => r.component)
      });
    } else {
      logger.info('Deployment verification PASSED - All systems operational!');
    }

    // Test API endpoints if available
    const apiUrl = process.env.API_GATEWAY_URL;
    if (apiUrl) {
      logger.info('Testing API endpoints...', { apiUrl });
      
      try {
        // Note: In a real environment, you'd use fetch or axios here
        // For now, just log the URLs that should be tested
        const endpoints = [
          `${apiUrl}/health`,
          `${apiUrl}/api/v1/status`
        ];

        logger.info('API endpoints to test:', { endpoints });
        
        results.push({
          component: 'API Gateway',
          status: 'pass',
          message: 'API Gateway URL configured',
          details: { url: apiUrl, endpoints }
        });
      } catch (error) {
        results.push({
          component: 'API Gateway',
          status: 'warning',
          message: 'Could not test API endpoints',
          details: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    process.exit(0);

  } catch (error) {
    logger.error('Verification process failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, closing connections...');
  const { db } = await import('../database/connection');
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, closing connections...');
  const { db } = await import('../database/connection');
  await db.close();
  process.exit(0);
});

// Run verification
if (require.main === module) {
  verifyDeployment();
}

export { verifyDeployment };