import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectRedis } from './config/redis';
import { globalRateLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

// Import routes
import attachmentsRouter from './routes/attachments';
import authRouter from './routes/auth';
import emailsRouter from './routes/emails';
import labelsRouter from './routes/labels';
import filtersRouter from './routes/filters';
import settingsRouter from './routes/settings';
import scheduledEmailsRouter from './routes/scheduledEmails';
import savedSearchesRouter from './routes/savedSearches';
// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply rate limiting globally
app.use(globalRateLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRouter);
app.use('/api/attachments', attachmentsRouter);
app.use('/api/emails', emailsRouter);
app.use('/api/labels', labelsRouter);
app.use('/api/filters', filtersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/scheduled-emails', scheduledEmailsRouter);
app.use('/api/saved-searches', savedSearchesRouter);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Connect to Redis
    await connectRedis();
    logger.info('Redis connected successfully');

    // Register Bull queue workers (side-effect imports that initialize queue processors)
    await import('./workers/emailSync.worker');
    await import('./workers/sendEmail.worker');
    await import('./workers/scheduledEmailSender.worker');
    await import('./workers/aiCategorization.worker');
    logger.info('Background workers registered');

    // Start listening
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Only start the HTTP server when this file is the direct entry point.
// When imported as a module (e.g. in tests) the caller owns the lifecycle.
if (require.main === module) {
  startServer();
}

export default app;
