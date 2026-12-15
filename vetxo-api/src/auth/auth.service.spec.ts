import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '@/prisma/prisma.service';
import { MailService } from '@/mail/mail.service';

// El servicio usa `bcryptjs` (no `bcrypt`, que no esta instalado). El mock
// original apuntaba a 'bcrypt' y hacia fallar la suite con
// "Cannot find module 'bcrypt'".
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed-pass'),
  compare: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;
  let mailService: any;
  let tx: any;

  const mockUser = {
    id: 'user-1',
    email: 'test@test.com',
    password: 'hashed-pass',
    nombre: 'Test User',
    apellido: 'User',
    rol: 'ADMIN',
    activo: true,
    provider: 'local',
    clinicaId: 'clinica-1',
    clinica: { nombre: 'Test Clinic', planId: 'plan-1' },
    sedes: [],
    ultimoAcceso: null,
    telefono: '',
    avatar: '',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // `register` corre dentro de `prisma.$transaction(cb)`; el mock debe
    // ejecutar el callback con un objeto `tx` que exponga los modelos usados.
    tx = {
      clinica: { create: jest.fn().mockResolvedValue({ id: 'clinica-1', nombre: 'Clinic' }) },
      usuario: { create: jest.fn().mockResolvedValue(mockUser) },
    };

    prisma = {
      $transaction: jest.fn((cb: (t: any) => Promise<any>) => cb(tx)),
      usuario: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      plan: {
        findFirst: jest.fn(),
      },
      clinica: {
        create: jest.fn(),
      },
      // Requerido por `generateTokens` (create) y `refreshToken`
      // (findUnique/update/updateMany/deleteMany).
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
      verify: jest.fn(),
    };

    mailService = {
      sendResetPassword: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        // AuthService inyecta MailService; sin este provider Nest no podia
        // resolver la dependencia y la suite no arrancaba.
        { provide: MailService, useValue: mailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should throw if email already exists', async () => {
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      await expect(
        service.register({ nombre: 'Test', apellido: 'User', email: 'test@test.com', clinica: 'Clinic', password: 'Pass123!' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create clinic and user on valid registration', async () => {
      prisma.usuario.findUnique.mockResolvedValue(null);
      prisma.plan.findFirst.mockResolvedValue({ id: 'free-plan' });

      const result = await service.register({
        nombre: 'Test', apellido: 'User', email: 'test@test.com', clinica: 'Clinic', password: 'Pass123!',
      });

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(prisma.$transaction).toHaveBeenCalled();
      expect(tx.clinica.create).toHaveBeenCalled();
      expect(tx.usuario.create).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should throw if user not found', async () => {
      prisma.usuario.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'test@test.com', password: 'pass' })).rejects.toThrow(UnauthorizedException);
    });

    it('should throw if user inactive', async () => {
      prisma.usuario.findUnique.mockResolvedValue({ ...mockUser, activo: false });
      await expect(service.login({ email: 'test@test.com', password: 'pass' })).rejects.toThrow(UnauthorizedException);
    });

    it('should throw on wrong password', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      await expect(service.login({ email: 'test@test.com', password: 'wrong' })).rejects.toThrow(UnauthorizedException);
    });

    it('should throw for google accounts', async () => {
      prisma.usuario.findUnique.mockResolvedValue({ ...mockUser, provider: 'google' });
      await expect(service.login({ email: 'test@test.com', password: 'pass' })).rejects.toThrow(UnauthorizedException);
    });

    it('should return tokens on valid login', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      prisma.usuario.update.mockResolvedValue(mockUser);

      const result = await service.login({ email: 'test@test.com', password: 'Pass123!' });
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });
  });

  describe('forgotPassword', () => {
    it('should return success message even if email not found', async () => {
      prisma.usuario.findUnique.mockResolvedValue(null);
      const result = await service.forgotPassword('nonexistent@test.com');
      // Mensaje en espanol y generico: no revela si el email existe.
      expect(result.message).toContain('Si el email existe');
      expect(mailService.sendResetPassword).not.toHaveBeenCalled();
    });

    it('should send reset email for existing user', async () => {
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      const result = await service.forgotPassword('test@test.com');

      expect(result.message).toContain('Si el email existe');
      expect(mailService.sendResetPassword).toHaveBeenCalledWith('test@test.com', 'signed-token');
      // El token NUNCA debe viajar en la respuesta HTTP (seria una fuga que
      // permitiria restablecer la contrasena de otro usuario).
      expect(result).not.toHaveProperty('resetToken');
    });
  });

  describe('resetPassword', () => {
    it('should throw on invalid token', async () => {
      jwtService.verify.mockImplementation(() => { throw new Error(); });
      await expect(service.resetPassword('bad-token', 'NewPass123!')).rejects.toThrow(BadRequestException);
    });

    it('should throw on wrong token type', async () => {
      jwtService.verify.mockReturnValue({ type: 'access' });
      await expect(service.resetPassword('token', 'NewPass123!')).rejects.toThrow(BadRequestException);
    });

    it('should reset password with valid token', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1', type: 'password_reset' });
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      prisma.usuario.update.mockResolvedValue(mockUser);

      const result = await service.resetPassword('valid-token', 'NewPass123!');
      expect(result.message).toContain('successfully');
      expect(prisma.usuario.update).toHaveBeenCalled();
    });
  });

  describe('refreshToken', () => {
    it('should throw on invalid refresh token', async () => {
      jwtService.verify.mockImplementation(() => { throw new Error(); });
      await expect(service.refreshToken('bad-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw when stored token was revoked', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1', email: 'test@test.com', rol: 'ADMIN', clinicaId: 'clinica-1' });
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      prisma.refreshToken.findUnique.mockResolvedValue({ id: 'rt-1', revokedAt: new Date() });

      await expect(service.refreshToken('valid-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should return new tokens with valid refresh token', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1', email: 'test@test.com', rol: 'ADMIN', clinicaId: 'clinica-1' });
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      prisma.refreshToken.findUnique.mockResolvedValue({ id: 'rt-1', revokedAt: null });

      const result = await service.refreshToken('valid-token');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      // El token anterior debe quedar revocado (rotacion).
      expect(prisma.refreshToken.update).toHaveBeenCalled();
    });
  });

  describe('generateTokens', () => {
    it('should emit unique refresh tokens (jti)', async () => {
      // Sin `jti`, dos logins en el mismo segundo producian un JWT identico ->
      // mismo hash -> violaba el indice unico de refresh_tokens.token_hash.
      const payloadSeen: any[] = [];
      jwtService.sign.mockImplementation((payload: any) => {
        payloadSeen.push(payload);
        return 'signed-token';
      });

      await service.generateTokens('user-1', 'test@test.com', 'ADMIN', 'clinica-1');
      await service.generateTokens('user-1', 'test@test.com', 'ADMIN', 'clinica-1');

      const refreshPayloads = payloadSeen.filter((p) => p?.jti);
      expect(refreshPayloads).toHaveLength(2);
      expect(refreshPayloads[0].jti).not.toEqual(refreshPayloads[1].jti);
    });
  });
});
