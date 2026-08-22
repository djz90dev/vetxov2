import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    clinicaId: string;
    usuarioId: string;
    usuarioNombre: string;
    accion: string;
    entidad: string;
    entidadId: string;
    entidadNombre?: string;
    detalles?: Record<string, unknown>;
  }) {
    return this.prisma.auditLog.create({
      data: {
        ...params,
        detalles: params.detalles as Prisma.InputJsonValue,
      },
    });
  }

  async listar(
    clinicaId: string,
    filters?: {
      entidad?: string;
      accion?: string;
      usuarioId?: string;
      desde?: string;
      hasta?: string;
      page?: number;
      limit?: number;
    },
    sedeId?: string | null,
  ) {
    const where: any = { clinicaId };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    if (filters?.entidad) where.entidad = filters.entidad;
    if (filters?.accion) where.accion = filters.accion;
    if (filters?.usuarioId) where.usuarioId = filters.usuarioId;
    if (filters?.desde || filters?.hasta) {
      where.createdAt = {};
      if (filters.desde) where.createdAt.gte = new Date(filters.desde);
      if (filters.hasta) where.createdAt.lte = new Date(filters.hasta);
    }

    const page = filters?.page ?? 1;
    const limit = Math.min(filters?.limit ?? 50, 100);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }
}
