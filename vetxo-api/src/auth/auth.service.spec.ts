import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '@/prisma/prisma.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-pass'),
  compare: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;

  const mockUser = {
    id: 'user-1',
    email: 'test@test.com',
    password: 'hashed-pass',
    nombre: 'Test User',
    apellido: 'User',
    rol: 'ADMIN',
    activo: true,
    clinicaId: 'clinica-1',
    clinica: { nombre: 'Test Clinic', planId: 'plan-1' },
    ultimoAcceso: null,
    telefono: '',
    avatar: '',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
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
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
      verify: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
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
      prisma.clinica.create.mockResolvedValue({ id: 'clinica-1', nombre: 'Clinic' });
      prisma.usuario.create.mockResolvedValue(mockUser);

      const result = await service.register({
        nombre: 'Test', apellido: 'User', email: 'test@test.com', clinica: 'Clinic', password: 'Pass123!',
      });

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(prisma.clinica.create).toHaveBeenCalled();
      expect(prisma.usuario.create).toHaveBeenCalled();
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
      expect(result.message).toContain('reset link');
    });

    it('should generate reset token for existing user', async () => {
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      const result = await service.forgotPassword('test@test.com');
      expect(result).toHaveProperty('resetToken');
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

    it('should return new tokens with valid refresh token', async () => {
      jwtService.verify.mockReturnValue({ sub: 'user-1', email: 'test@test.com', rol: 'ADMIN', clinicaId: 'clinica-1' });
      prisma.usuario.findUnique.mockResolvedValue(mockUser);
      const result = await service.refreshToken('valid-token');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });
  });
});
