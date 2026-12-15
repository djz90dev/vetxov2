import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Vetxo API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    it('POST /auth/login - should authenticate and return tokens', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'carlos@vetxo.com', password: 'password123' })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user).toHaveProperty('email', 'carlos@vetxo.com');
      accessToken = res.body.accessToken;
    });

    it('POST /auth/login - should reject invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'carlos@vetxo.com', password: 'wrong' })
        .expect(401);
    });

    it('POST /auth/refresh - should refresh token', async () => {
      // Login first to get refresh token
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'carlos@vetxo.com', password: 'password123' });

      const res = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: loginRes.body.refreshToken })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
    });

    it('GET /auth/profile - should return profile with valid token', async () => {
      const res = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('email', 'carlos@vetxo.com');
    });

    it('GET /auth/profile - should reject without token', async () => {
      await request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });

    it('POST /auth/forgot-password - should accept valid email', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/forgot-password')
        .send({ email: 'carlos@vetxo.com' })
        .expect(200);

      // El mensaje es generico a proposito: no revela si el email existe.
      expect(res.body.message).toContain('Si el email existe');
    });
  });

  describe('Protected endpoints', () => {
    it('GET /patients - should list patients with auth', async () => {
      const res = await request(app.getHttpServer())
        .get('/patients')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /patients - should reject without auth', async () => {
      await request(app.getHttpServer())
        .get('/patients')
        .expect(401);
    });

    it('GET /appointments - should list appointments', async () => {
      const res = await request(app.getHttpServer())
        .get('/appointments')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
    });

    it('GET /medications - should list medications', async () => {
      const res = await request(app.getHttpServer())
        .get('/medications')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
    });

    it('GET /dashboard/stats - should return stats', async () => {
      const res = await request(app.getHttpServer())
        .get('/dashboard/stats')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('totalPacientes');
      expect(res.body).toHaveProperty('totalCitas');
      expect(res.body).toHaveProperty('citasHoy');
      expect(res.body).toHaveProperty('totalMedicamentos');
      expect(res.body).toHaveProperty('totalUsuarios');
    });

    it('GET /clinic-config - should return config', async () => {
      const res = await request(app.getHttpServer())
        .get('/clinic-config')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('nombreClinica');
    });

    it('GET /medical-records - should list historiales', async () => {
      const res = await request(app.getHttpServer())
        .get('/medical-records')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
    });

    it('GET /medications?stockBajo=true - should filter low stock', async () => {
      const res = await request(app.getHttpServer())
        .get('/medications?stockBajo=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('data');
    });

    it('DELETE /patients/:id - should soft-delete patient', async () => {
      // Get first patient
      const listRes = await request(app.getHttpServer())
        .get('/patients')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      if (listRes.body.data.length > 0) {
        const patientId = listRes.body.data[0].id;
        const res = await request(app.getHttpServer())
          .delete(`/patients/${patientId}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);

        // `remove()` devuelve `prisma.$transaction([update, updateMany])`,
        // es decir un array: [paciente actualizado, { count }].
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body[0]).toHaveProperty('activo', false);
      }
    });
  });

  describe('OWNER endpoints', () => {
    let superToken: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'super@vetxo.com', password: 'password123' });
      superToken = res.body.accessToken;
    });

    it('GET /admin/clinicas - should list all clinics', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/clinicas')
        .set('Authorization', `Bearer ${superToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Password validation', () => {
    it('POST /auth/register - should reject weak password', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          nombre: 'Test',
          apellido: 'User',
          email: 'weak@test.com',
          clinica: 'Test Clinic',
          password: 'short',
        })
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    it('POST /auth/register - should reject password without uppercase', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          nombre: 'Test',
          apellido: 'User',
          email: 'noupper@test.com',
          clinica: 'Test Clinic',
          password: 'nouppercase123!',
        })
        .expect(400);
    });
  });
});
