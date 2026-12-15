import { Injectable, ConflictException, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '@/prisma/prisma.service';
import { MailService } from '@/mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

interface GoogleUserInput {
  googleId: string;
  email: string;
  nombre: string;
  apellido: string;
  avatar?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  private get refreshSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET
    if (!secret) throw new Error('JWT_REFRESH_SECRET environment variable is required')
    return secret
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const freePlan = await this.prisma.plan.findFirst({
      where: { nombre: 'Free' },
    });

    const { clinica, user } = await this.prisma.$transaction(async (tx) => {
      const c = await tx.clinica.create({
        data: {
          nombre: dto.clinica,
          planId: freePlan?.id || undefined,
          planStatus: 'active',
          configuracion: {
            create: {
              nombreClinica: dto.clinica,
              email: dto.email,
              horario: {
                lunes: { inicio: '09:00', fin: '18:00', activo: true },
                martes: { inicio: '09:00', fin: '18:00', activo: true },
                miercoles: { inicio: '09:00', fin: '18:00', activo: true },
                jueves: { inicio: '09:00', fin: '18:00', activo: true },
                viernes: { inicio: '09:00', fin: '18:00', activo: true },
                sabado: { inicio: '09:00', fin: '13:00', activo: true },
                domingo: { inicio: '', fin: '', activo: false },
              },
              notificaciones: {
                recordatorioCitas: true,
                nuevoPaciente: true,
                stockBajo: true,
              },
              tema: 'light',
            },
          },
        },
      });

      const u = await tx.usuario.create({
        data: {
          clinicaId: c.id,
          nombre: `${dto.nombre} ${dto.apellido}`,
          apellido: dto.apellido,
          email: dto.email,
          password: hashedPassword,
          rol: 'OWNER',
        },
      });

      return { clinica: c, user: u };
    });

    const tokens = await this.generateTokens(user.id, user.email, user.rol, clinica.id);

    return {
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        clinicaId: clinica.id,
        clinicaNombre: clinica.nombre,
        sedes: [],
      },
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
      include: {
        clinica: true,
        sedes: {
          include: {
            sede: { select: { id: true, nombre: true, direccion: true, activo: true } },
          },
        },
      },
    });

    if (!user || !user.activo) throw new UnauthorizedException('Invalid credentials');

    if (user.provider === 'google') {
      throw new UnauthorizedException('Esta cuenta usa Google. Inicia sesión con Google.');
    }

    if (!user.password) {
      throw new UnauthorizedException('Esta cuenta no tiene contraseña.');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    await this.prisma.usuario.update({
      where: { id: user.id },
      data: { ultimoAcceso: new Date() },
    });

    const setupRequired = !user.clinicaId;
    const tokens = await this.generateTokens(user.id, user.email, user.rol, user.clinicaId ?? null, setupRequired);

    const sedes = user.sedes
      .filter((s) => s.sede.activo)
      .map((s) => ({
        sedeId: s.sede.id,
        nombre: s.sede.nombre,
        direccion: s.sede.direccion,
        rol: s.rol,
      }));

    return {
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        clinicaId: user.clinicaId ?? undefined,
        clinicaNombre: user.clinica?.nombre ?? undefined,
        telefono: user.telefono ?? undefined,
        colegiatura: user.colegiatura ?? undefined,
        avatar: user.avatar ?? undefined,
        sedes,
      },
      setupRequired,
      ...tokens,
    };
  }

  async findOrCreateGoogleUser(input: GoogleUserInput) {
    const existing = await this.prisma.usuario.findUnique({
      where: { email: input.email },
      include: {
        clinica: true,
        sedes: {
          include: {
            sede: { select: { id: true, nombre: true, direccion: true, activo: true } },
          },
        },
      },
    });

    if (existing) {
      if (!existing.googleId) {
        await this.prisma.usuario.update({
          where: { id: existing.id },
          data: { googleId: input.googleId, avatar: input.avatar ?? existing.avatar },
        });
      }

      await this.prisma.usuario.update({
        where: { id: existing.id },
        data: { ultimoAcceso: new Date() },
      });

      const setupRequired = !existing.clinicaId;
      const tokens = await this.generateTokens(existing.id, existing.email, existing.rol, existing.clinicaId ?? null, setupRequired);

      const sedes = existing.sedes
        .filter((s) => s.sede.activo)
        .map((s) => ({
          sedeId: s.sede.id,
          nombre: s.sede.nombre,
          direccion: s.sede.direccion,
          rol: s.rol,
        }));

      return {
        user: {
          id: existing.id,
          nombre: existing.nombre,
          email: existing.email,
          rol: existing.rol,
          clinicaId: existing.clinicaId ?? undefined,
          clinicaNombre: existing.clinica?.nombre ?? undefined,
          telefono: existing.telefono ?? undefined,
          colegiatura: existing.colegiatura ?? undefined,
          avatar: existing.avatar ?? undefined,
          sedes,
        },
        setupRequired,
        ...tokens,
      };
    }

    const user = await this.prisma.usuario.create({
      data: {
        clinicaId: null,
        nombre: input.nombre,
        apellido: input.apellido || null,
        email: input.email,
        password: null,
        googleId: input.googleId,
        provider: 'google',
        avatar: input.avatar,
        rol: 'OWNER',
      },
    });

    const setupRequired = true;
    const tokens = await this.generateTokens(user.id, user.email, user.rol, null, setupRequired);

    return {
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        clinicaId: undefined,
        clinicaNombre: undefined,
      },
      setupRequired,
      ...tokens,
    };
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.usuario.findUnique({
      where: { id: userId },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        avatar: true,
        activo: true,
        ultimoAcceso: true,
        createdAt: true,
        clinicaId: true,
        clinica: { select: { nombre: true, planId: true } },
      },
    });

    if (!profile) return null;

    return profile;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: Record<string, unknown> = {};
    if (dto.nombre !== undefined) data.nombre = dto.nombre;
    if (dto.telefono !== undefined) data.telefono = dto.telefono;
    if (dto.colegiatura !== undefined) data.colegiatura = dto.colegiatura;
    if (dto.avatar !== undefined) data.avatar = dto.avatar;

    return this.prisma.usuario.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        telefono: true,
        colegiatura: true,
        avatar: true,
        activo: true,
        ultimoAcceso: true,
        createdAt: true,
        clinicaId: true,
      },
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private async revokeAllUserTokens(usuarioId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { usuarioId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async cleanExpiredTokens() {
    await this.prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }

  async generateTokens(userId: string, email: string, rol: string, clinicaId: string | null, setupRequired = false) {
    const payload = { sub: userId, email, rol, clinicaId, setupRequired };
    const expiresIn = process.env.JWT_EXPIRES_IN || ('15m' as any);
    const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || ('7d' as any);

    const accessToken = this.jwtService.sign(payload, { expiresIn });
    const refreshToken = this.jwtService.sign(
      // `jti` hace que cada refresh token sea único. Sin él, dos sesiones abiertas
      // dentro del mismo segundo generan un JWT idéntico -> mismo hash -> viola
      // el índice único de `refresh_tokens.token_hash`.
      { ...payload, jti: crypto.randomUUID() },
      {
        secret: this.refreshSecret,
        expiresIn: refreshExpiresIn,
      },
    );

    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { tokenHash, usuarioId: userId, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  async refreshToken(token: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.refreshSecret,
      });

      const user = await this.prisma.usuario.findUnique({ where: { id: payload.sub } });
      if (!user || !user.activo) {
        await this.revokeAllUserTokens(payload.sub);
        throw new UnauthorizedException('User not found');
      }

      const tokenHash = this.hashToken(token);
      const storedToken = await this.prisma.refreshToken.findUnique({
        where: { tokenHash },
      });

      // Token not found or already revoked → fraud detection
      if (!storedToken || storedToken.revokedAt) {
        await this.revokeAllUserTokens(user.id);
        throw new UnauthorizedException('Refresh token has been compromised');
      }

      // Rotate: revoke current token
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
      });

      // Fire-and-forget cleanup of expired tokens
      this.cleanExpiredTokens().catch(() => {});

      // Issue new pair
      const setupRequired = !user.clinicaId;
      return this.generateTokens(user.id, user.email, user.rol, user.clinicaId, setupRequired);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.usuario.findUnique({ where: { email } });
    if (!user) return { message: 'Si el email existe, recibirás un enlace para restablecer tu contraseña' };

    const resetToken = this.jwtService.sign(
      { sub: user.id, email: user.email, type: 'password_reset' },
      { secret: this.refreshSecret, expiresIn: '15m' },
    );

    await this.mailService.sendResetPassword(email, resetToken);

    return { message: 'Si el email existe, recibirás un enlace para restablecer tu contraseña' };
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.refreshSecret,
      });

      if (payload.type !== 'password_reset') {
        throw new BadRequestException('Invalid reset token');
      }

      const user = await this.prisma.usuario.findUnique({ where: { id: payload.sub } });
      if (!user) throw new NotFoundException('User not found');

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await this.prisma.usuario.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      return { message: 'Password reset successfully' };
    } catch {
      throw new BadRequestException('Invalid or expired reset token');
    }
  }
}
