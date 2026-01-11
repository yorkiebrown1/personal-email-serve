import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import redisClient from '../config/redis';
import { logger } from '../utils/logger';

// Auth endpoints: 5 requests per minute
export const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    // @ts-expect-error - RedisStore accepts redis client
    client: redisClient,
    prefix: 'rl:auth:',
  }),
  handler: (req: Request, res: Response) => {
    logger.warn(`Rate limit exceeded for auth: ${req.ip}`);
    res.status(429).json({
      error: 'Too many authentication attempts, please try again later.',
    });
  },
});

// API endpoints: 100 requests per minute
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: 'Too many requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    // @ts-expect-error - RedisStore accepts redis client
    client: redisClient,
    prefix: 'rl:api:',
  }),
  handler: (req: Request, res: Response) => {
    logger.warn(`Rate limit exceeded for API: ${req.ip} - ${req.path}`);
    res.status(429).json({
      error: 'Too many requests, please try again later.',
    });
  },
});

// Global rate limiter middleware
export const globalRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  // Apply auth limiter to auth routes
  if (req.path.startsWith('/api/auth')) {
    return authLimiter(req, res, next);
  }
  
  // Apply API limiter to all other API routes
  if (req.path.startsWith('/api')) {
    return apiLimiter(req, res, next);
  }
  
  next();
};
