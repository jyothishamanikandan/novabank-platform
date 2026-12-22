process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/novabank_test?schema=public';
process.env.JWT_ACCESS_SECRET = 'test_only_access_secret_key_for_vitest';
process.env.JWT_REFRESH_SECRET = 'test_only_refresh_secret_key_for_vitest';
process.env.BCRYPT_SALT_ROUNDS = '4';
