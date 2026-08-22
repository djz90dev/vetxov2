import 'dotenv/config';

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://vetxo:vetxopass@localhost:5433/vetxo_saas_test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
