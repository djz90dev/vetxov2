import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '@/prisma/prisma.service';

interface JwtPayload {
  sub: string;
  email: string;
  rol: string;
  clinicaId: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
        clinicaId: true,
        sedes: {
          select: {
            sede: {
              select: { id: true, nombre: true, direccion: true, activo: true },
            },
            rol: true,
          },
        },
      },
    });

    if (!user || !user.activo) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      clinicaId: user.clinicaId,
      sedes: user.sedes
        .filter((s) => s.sede.activo)
        .map((s) => ({
          sedeId: s.sede.id,
          nombre: s.sede.nombre,
          direccion: s.sede.direccion,
          rol: s.rol,
        })),
    };
  }
}
