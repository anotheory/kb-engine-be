import winston from 'winston';

/**
 * Logger configuration with Thai language support
 */
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.json(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return JSON.stringify({
        timestamp,
        level,
        message,
        ...meta
      });
    })
  ),
  defaultMeta: {
    service: 'knowledge-management-system',
    locale: 'th_TH.UTF-8'
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add CloudWatch transport in AWS environment
if (process.env.AWS_REGION) {
  // CloudWatch logs will be handled by Lambda runtime
  logger.info('Running in AWS environment - CloudWatch logging enabled');
}