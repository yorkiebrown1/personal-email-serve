// Environment variables required by modules before any test imports run.
// Jest loads setupFiles before the test module graph is resolved.
process.env.JWT_SECRET = 'test-jwt-secret-minimum-64-chars-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.ENCRYPTION_KEY = 'a'.repeat(64);
process.env.NODE_ENV = 'test';
