/**
 * Smoke tests — verifies route wiring, auth guards, and input validation.
 *
 * All external infrastructure (Prisma, Redis, Bull workers) is mocked so
 * these tests run without a real database or Redis instance.
 */

// ── Infrastructure mocks ────────────────────────────────────────────────────

jest.mock('../config/database', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
    },
    email: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    scheduledEmail: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    savedSearch: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  },
}));

jest.mock('../config/redis', () => ({
  connectRedis: jest.fn().mockResolvedValue(undefined),
  redisClient: { get: jest.fn(), set: jest.fn(), del: jest.fn() },
}));

// The rate limiter tries to create a RedisStore at module load time.
// Replace both limiters with passthrough middleware so no Redis calls occur.
jest.mock('../middleware/rateLimiter', () => ({
  globalRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  authLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

// Bull workers: each creates a queue and attaches processors on import.
jest.mock('../workers/sendEmail.worker', () => ({
  __esModule: true,
  scheduleEmail: jest.fn().mockResolvedValue({ id: 'mock-job-id' }),
  cancelScheduledEmail: jest.fn().mockResolvedValue(true),
  default: { process: jest.fn(), add: jest.fn() },
}));

jest.mock('../workers/emailSync.worker', () => ({
  __esModule: true,
  default: { process: jest.fn(), add: jest.fn() },
}));

jest.mock('../workers/scheduledEmailSender.worker', () => ({
  __esModule: true,
  default: { process: jest.fn(), add: jest.fn() },
}));

jest.mock('../workers/aiCategorization.worker', () => ({
  __esModule: true,
  default: { process: jest.fn(), add: jest.fn() },
}));

// ── Test suite ───────────────────────────────────────────────────────────────

import request from 'supertest';
import app from '../app';

describe('Health check', () => {
  it('GET /health returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok' });
  });
});

describe('Auth guard — unauthenticated requests', () => {
  it('GET /api/emails without a token returns 401', async () => {
    const res = await request(app).get('/api/emails');
    expect(res.status).toBe(401);
  });

  it('POST /api/emails without a token returns 401', async () => {
    const res = await request(app)
      .post('/api/emails')
      .send({ to: ['user@example.com'], subject: 'Hi', body: 'Hello' });
    expect(res.status).toBe(401);
  });

  it('GET /api/scheduled-emails without a token returns 401', async () => {
    const res = await request(app).get('/api/scheduled-emails');
    expect(res.status).toBe(401);
  });

  it('GET /api/saved-searches without a token returns 401', async () => {
    const res = await request(app).get('/api/saved-searches');
    expect(res.status).toBe(401);
  });
});

describe('Auth — input validation', () => {
  it('POST /api/auth/register with empty body returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('POST /api/auth/login with empty body returns 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('POST /api/auth/login with invalid email returns 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'secret' });
    expect(res.status).toBe(400);
  });
});
