import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { QueryAppointmentDto } from './dto/query-appointment.dto';
import { Rol } from '@prisma/client';

@Injectable()
export class AppointmentsService {
  constructor(private prisma: PrismaService) {}

  async findAll(clinicaId: string, query: QueryAppointmentDto, userRol?: Rol, sedeId?: string | null) {
    const { fechaDesde, fechaHasta, estado, veterinarioId, activo, page = 1, limit = 10 } = query;

    const where: any = {};
    if (userRol === Rol.OWNER) {
      if (query.clinicaId) where.clinicaId = query.clinicaId;
    } else {
      where.clinicaId = clinicaId;
    }
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }

    where.activo = activo !== undefined ? activo === 'true' : true;

    if (fechaDesde || fechaHasta) {
      where.fecha = {};
      if (fechaDesde) where.fecha.gte = new Date(fechaDesde);
      if (fechaHasta) where.fecha.lte = new Date(fechaHasta);
    }
    if (estado) where.estado = estado;
    if (veterinarioId) where.veterinarioId = veterinarioId;

    const [data, total] = await Promise.all([
      this.prisma.cita.findMany({
        where,
        orderBy: [{ fecha: 'asc' }, { hora: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          paciente: { select: { nombre: true, especie: true, raza: true, dueno: true, telefono: true } },
          veterinario: { select: { id: true, nombre: true } },
        },
      }),
      this.prisma.cita.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const cita = await this.prisma.cita.findUnique({
      where: { id },
      include: {
        paciente: { select: { nombre: true, especie: true, raza: true, dueno: true, telefono: true } },
        veterinario: { select: { id: true, nombre: true } },
      },
    });
    if (!cita) throw new NotFoundException('Cita no encontrada');
    return cita;
  }

  async create(clinicaId: string, dto: CreateAppointmentDto, sedeId?: string | null) {
    return this.prisma.cita.create({
      data: { ...dto, clinicaId, sedeId: sedeId ?? undefined },
      include: {
        paciente: { select: { nombre: true, especie: true, raza: true } },
        veterinario: { select: { id: true, nombre: true } },
      },
    });
  }

  async update(id: string, dto: UpdateAppointmentDto, currentClinicaId?: string, userRol?: Rol) {
    const cita = await this.prisma.cita.findUnique({ where: { id } });
    if (!cita) throw new NotFoundException('Cita no encontrada');

    if (userRol !== Rol.OWNER && currentClinicaId && cita.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Cita no encontrada');
    }

    return this.prisma.cita.update({
      where: { id },
      data: dto,
      include: {
        paciente: { select: { nombre: true, especie: true, raza: true } },
        veterinario: { select: { id: true, nombre: true } },
      },
    });
  }

  async remove(id: string, currentClinicaId?: string, userRol?: Rol) {
    const cita = await this.prisma.cita.findUnique({ where: { id } });
    if (!cita) throw new NotFoundException('Cita no encontrada');

    if (userRol !== Rol.OWNER && currentClinicaId && cita.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Cita no encontrada');
    }

    return this.prisma.cita.update({
      where: { id },
      data: { activo: false },
    });
  }
}
