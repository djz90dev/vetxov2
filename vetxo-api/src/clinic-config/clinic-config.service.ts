import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AuthService } from '@/auth/auth.service';
import { Prisma } from '@prisma/client';
import { UpdateClinicConfigDto } from './dto/update-clinic-config.dto';
import { SetupClinicDto } from './dto/setup-clinic.dto';
import { PLUGINS_DISPONIBLES } from '@/plugins/plugins.config';

@Injectable()
export class ClinicConfigService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async findOrCreate(clinicaId: string) {
    if (!clinicaId) return null;

    const config = await this.prisma.configuracion.findUnique({
      where: { clinicaId },
    });

    if (config) return config;

    return this.prisma.configuracion.create({
      data: {
        clinicaId,
        nombreClinica: '',
        direccion: '',
        telefono: '',
        email: '',
        horario: {},
        notificaciones: { email: true, sms: true },
        tema: 'light',
      },
    });
  }

  async setup(userId: string, dto: SetupClinicDto) {
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (user.clinicaId) throw new BadRequestException('Ya tienes una clínica asignada');

    const freePlan = await this.prisma.plan.findFirst({ where: { nombre: 'Free' } });

    const clinica = await this.prisma.clinica.create({
      data: {
        nombre: dto.nombreClinica || 'Mi Clínica',
        planId: freePlan?.id || undefined,
        planStatus: 'active',
        configuracion: {
          create: {
            nombreClinica: dto.nombreClinica || 'Mi Clínica',
            direccion: dto.direccion || '',
            telefono: dto.telefono || '',
            email: dto.email || user.email,
            rif: dto.rif || '',
            website: dto.website || '',
            horario: (dto.horario || {}) as Prisma.InputJsonValue,
            notificaciones: { email: true, sms: true },
            tema: 'light',
          },
        },
      },
      include: { configuracion: true },
    });

    await this.prisma.usuario.update({
      where: { id: userId },
      data: { clinicaId: clinica.id },
    });

    const tokens = await this.authService.generateTokens(
      userId,
      user.email,
      user.rol,
      clinica.id,
      false,
    );

    return {
      config: clinica.configuracion,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        clinicaId: clinica.id,
        clinicaNombre: clinica.nombre,
      },
      setupRequired: false,
      ...tokens,
    };
  }

  async getModulos(clinicaId: string) {
    const config = await this.findOrCreate(clinicaId);
    const activos: string[] = config?.pluginsActivos ?? [];

    let planFeatures: Record<string, boolean> = {};
    if (clinicaId) {
      const clinica = await this.prisma.clinica.findUnique({
        where: { id: clinicaId },
        select: { plan: { select: { features: true } } },
      });
      planFeatures = (clinica?.plan?.features ?? {}) as Record<string, boolean>;
    }

    const disponibles = PLUGINS_DISPONIBLES.map(p => ({
      ...p,
      activo: activos.includes(p.key),
      disponible: planFeatures[p.key] === true,
    }));

    return { activos, disponibles };
  }

  private generarSlug(nombre: string): string {
    const base = nombre
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const suffix = Math.random().toString(36).substring(2, 5)
    return `${base}-${suffix}`
  }

  async update(clinicaId: string, dto: UpdateClinicConfigDto) {
    if (!clinicaId) throw new BadRequestException('No clinic assigned');

    const config = await this.findOrCreate(clinicaId);
    if (!config) throw new BadRequestException('No clinic assigned');

    const { pluginsActivos, ...rest } = dto;

    // Auto-regenerar slug si se envió nombreClinica y ya hay slug
    if (rest.nombreClinica) {
      const clinica = await this.prisma.clinica.findUnique({ where: { id: clinicaId } });
      if (clinica?.slug) {
        let slug = this.generarSlug(rest.nombreClinica);
        let exists = await this.prisma.clinica.findUnique({ where: { slug } });
        while (exists) {
          slug = this.generarSlug(rest.nombreClinica);
          exists = await this.prisma.clinica.findUnique({ where: { slug } });
        }
        await this.prisma.clinica.update({ where: { id: clinicaId }, data: { slug } });
      }
    }

    return this.prisma.configuracion.update({
      where: { id: config.id },
      data: {
        ...rest,
        ...(rest.horario && { horario: rest.horario as Prisma.InputJsonValue }),
        ...(rest.notificaciones && { notificaciones: rest.notificaciones as Prisma.InputJsonValue }),
        ...(pluginsActivos !== undefined && { pluginsActivos }),
      },
    });
  }
}
