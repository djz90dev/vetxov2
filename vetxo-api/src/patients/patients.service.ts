import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { SubscriptionService } from '@/subscription/subscription.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientDto } from './dto/query-patient.dto';
import { Rol } from '@prisma/client';

@Injectable()
export class PatientsService {
  constructor(
    private prisma: PrismaService,
    private subscription: SubscriptionService,
  ) {}

  async findAll(clinicaId: string, query: QueryPatientDto, userRol?: Rol) {
    const { search, especie, activo, page = 1, limit = 10 } = query;

    const where: any = {};
    if (userRol === Rol.OWNER) {
      if (query.clinicaId) where.clinicaId = query.clinicaId;
    } else {
      where.clinicaId = clinicaId;
    }

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { dueno: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (especie) where.especie = especie;
    if (activo !== undefined) where.activo = activo === 'true';

    const [data, total] = await Promise.all([
      this.prisma.paciente.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { citas: true, historiales: true } },
        },
      }),
      this.prisma.paciente.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const paciente = await this.prisma.paciente.findUnique({
      where: { id },
      include: {
        _count: { select: { citas: true, historiales: true } },
        clinica: { select: { id: true, nombre: true } },
      },
    });
    if (!paciente) throw new NotFoundException('Paciente no encontrado');
    return paciente;
  }

  async findOwners(clinicaId: string) {
    const pacientes = await this.prisma.paciente.findMany({
      where: { clinicaId, activo: true },
      select: {
        dueno: true,
        identificacion: true,
        telefono: true,
        email: true,
        direccion: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const seen = new Map<string, any>();
    for (const p of pacientes) {
      const key = p.dueno.trim().toLowerCase();
      if (!key) continue;
      if (!seen.has(key)) {
        seen.set(key, {
          dueno: p.dueno,
          identificacion: p.identificacion ?? null,
          telefono: p.telefono ?? null,
          email: p.email ?? null,
          direccion: p.direccion ?? null,
        });
      }
    }

    return [...seen.values()].sort((a, b) => a.dueno.localeCompare(b.dueno, 'es'));
  }

  async create(clinicaId: string, dto: CreatePatientDto) {
    await this.subscription.checkCanCreate(clinicaId, 'paciente');

    return this.prisma.$transaction(async (tx) => {
      const paciente = await tx.paciente.create({
        data: { ...dto, clinicaId },
      });

      await tx.historial.create({
        data: {
          clinicaId,
          pacienteId: paciente.id,
          pacienteNombre: paciente.nombre,
          especie: paciente.especie,
          raza: paciente.raza,
        },
      });

      return tx.paciente.findUnique({
        where: { id: paciente.id },
        include: {
          _count: { select: { citas: true, historiales: true } },
        },
      });
    });
  }

  async update(id: string, dto: UpdatePatientDto, currentClinicaId?: string, userRol?: Rol) {
    const paciente = await this.prisma.paciente.findUnique({ where: { id } });
    if (!paciente) throw new NotFoundException('Paciente no encontrado');

    if (userRol !== Rol.OWNER && currentClinicaId && paciente.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Paciente no encontrado');
    }

    const historialData: any = {};
    if (dto.nombre !== undefined) historialData.pacienteNombre = dto.nombre;
    if (dto.especie !== undefined) historialData.especie = dto.especie;
    if (dto.raza !== undefined) historialData.raza = dto.raza;

    const ops: any[] = [
      this.prisma.paciente.update({ where: { id }, data: dto }),
    ];
    if (Object.keys(historialData).length > 0) {
      ops.push(this.prisma.historial.updateMany({ where: { pacienteId: id }, data: historialData }));
    }

    const [updated] = await this.prisma.$transaction(ops);
    return updated;
  }

  async remove(id: string, currentClinicaId?: string, userRol?: Rol) {
    const paciente = await this.prisma.paciente.findUnique({ where: { id } });
    if (!paciente) throw new NotFoundException('Paciente no encontrado');

    if (userRol !== Rol.OWNER && currentClinicaId && paciente.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Paciente no encontrado');
    }

    return this.prisma.$transaction([
      this.prisma.paciente.update({
        where: { id },
        data: { activo: false },
      }),
      this.prisma.historial.updateMany({
        where: { pacienteId: id },
        data: { activo: false },
      }),
    ]);
  }
}
