import 'dotenv/config';

// Los tests NUNCA deben apuntar a la base de datos de desarrollo:
//  - `prisma/seed.ts` empieza con `deleteMany()` sobre TODAS las tablas.
//  - la suite e2e hace `DELETE /patients/:id` (baja logica).
// Antes, `process.env.DATABASE_URL || fallback` dejaba ganar al `.env`, por lo
// que `pnpm test:e2e` corria contra la BD de desarrollo y borraba datos reales.
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://vetxosaas:vetxosaas123@localhost:5434/vetxo_saas_test';

// Guarda de seguridad: si la BD de destino no parece de pruebas, abortar.
const dbName = new URL(TEST_DATABASE_URL).pathname.replace(/^\//, '');
if (!/test/i.test(dbName)) {
  throw new Error(
    `[test/setup] La base de datos de pruebas debe contener "test" en el nombre. ` +
      `Se recibio "${dbName}". Define TEST_DATABASE_URL apuntando a una BD de pruebas.`,
  );
}

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
