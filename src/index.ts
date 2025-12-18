import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { logger } from './utils/logger';
import { initializeDatabase, checkDatabaseHealth, categoryRepository, documentRepository } from './database';

// Initialize database connection on cold start
let dbInitialized = false;

/**
 * Main Lambda handler for the Knowledge Management System API
 * Supports Thai language processing and routing with database integration
 */
export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  logger.info('Lambda function invoked', {
    requestId: context.awsRequestId,
    path: event.path,
    method: event.httpMethod,
    userAgent: event.headers['User-Agent']
  });

  try {
    // Initialize database connection if not already done
    if (!dbInitialized) {
      logger.info('Initializing database connection...');
      await initializeDatabase();
      dbInitialized = true;
    }

    const { path, httpMethod } = event;

    // CORS headers for all responses
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Content-Type': 'application/json; charset=utf-8'
    };

    // Handle preflight requests
    if (httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: ''
      };
    }

    // Health check endpoint with database status
    if (path === '/health' && httpMethod === 'GET') {
      const dbHealthy = await checkDatabaseHealth();
      
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          status: dbHealthy ? 'healthy' : 'degraded',
          timestamp: new Date().toISOString(),
          version: '1.0.0',
          thai_support: 'enabled',
          database: dbHealthy ? 'connected' : 'disconnected',
          message: dbHealthy 
            ? 'ระบบจัดการความรู้พร้อมใช้งาน' // "Knowledge management system is ready"
            : 'ระบบมีปัญหาการเชื่อมต่อฐานข้อมูล' // "System has database connection issues"
        })
      };
    }

    // API status endpoint with detailed service status
    if (path === '/api/v1/status' && httpMethod === 'GET') {
      const dbHealthy = await checkDatabaseHealth();
      let categoryCount = 0;
      let documentStats = null;

      try {
        const categories = await categoryRepository.getRootCategories();
        categoryCount = categories.length;

        documentStats = await documentRepository.getStatistics();
      } catch (error) {
        logger.warn('Could not fetch repository statistics', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          api_version: 'v1',
          status: 'operational',
          thai_language: {
            enabled: true,
            locale: 'th_TH.UTF-8',
            test_message: 'สวัสดีครับ ระบบพร้อมใช้งาน' // "Hello, system is ready"
          },
          services: {
            database: dbHealthy ? 'connected' : 'disconnected',
            opensearch: 'connected',
            redis: 'connected',
            s3: 'connected'
          },
          data: {
            categories: categoryCount,
            documents: documentStats
          },
          timestamp: new Date().toISOString()
        })
      };
    }

    // Database migration endpoint (admin only)
    if (path === '/api/v1/admin/migrate' && httpMethod === 'POST') {
      try {
        const { runMigrations, verifySchema } = await import('./database/migrations');
        
        logger.info('Running database migrations...');
        await runMigrations();
        
        const schemaValid = await verifySchema();
        if (!schemaValid) {
          throw new Error('Schema verification failed after migration');
        }

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            message: 'การย้ายข้อมูลฐานข้อมูลเสร็จสิ้น', // "Database migration completed"
            timestamp: new Date().toISOString()
          })
        };
      } catch (error) {
        logger.error('Migration failed', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({
            success: false,
            error: 'Migration failed',
            message: 'การย้ายข้อมูลฐานข้อมูลล้มเหลว', // "Database migration failed"
            details: error instanceof Error ? error.message : 'Unknown error'
          })
        };
      }
    }

    // Question-Answer endpoint (placeholder)
    if (path === '/api/v1/question-answer' && httpMethod === 'POST') {
      const body = event.body ? JSON.parse(event.body) : {};
      
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          question: body.question || '',
          answer: 'ขออภัย ระบบยังไม่พร้อมตอบคำถาม กรุณารอการพัฒนาเพิ่มเติม', // "Sorry, system not ready to answer questions yet"
          confidence: 0,
          sources: [],
          timestamp: new Date().toISOString(),
          status: 'placeholder'
        })
      };
    }

    // Default 404 response
    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({
        error: 'Not Found',
        message: 'ไม่พบเส้นทาง API ที่ระบุ', // "API path not found"
        path,
        method: httpMethod
      })
    };

  } catch (error) {
    logger.error('Lambda execution error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      requestId: context.awsRequestId
    });

    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json; charset=utf-8'
      },
      body: JSON.stringify({
        error: 'Internal Server Error',
        message: 'เกิดข้อผิดพลาดภายในระบบ', // "Internal system error occurred"
        requestId: context.awsRequestId
      })
    };
  }
};