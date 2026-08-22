import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateMedicationDto } from './dto/create-medication.dto';
import { UpdateMedicationDto } from './dto/update-medication.dto';
import { QueryMedicationDto } from './dto/query-medication.dto';
import { Rol } from '@prisma/client';

@Injectable()
export class MedicationsService {
  constructor(
    private prisma: PrismaService,
  ) {}

  async findAll(clinicaId: string, query: QueryMedicationDto, userRol?: Rol, sedeId?: string | null) {
    const { search, stockBajo, activo, page = '1', limit = '10' } = query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

    const where: any = {};
    if (userRol === Rol.OWNER) {
      if (query.clinicaId) where.clinicaId = query.clinicaId;
    } else {
      where.clinicaId = clinicaId;
    }

    if (activo !== undefined) where.activo = activo === 'true';

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { laboratorio: { contains: search, mode: 'insensitive' } },
      ];
    }

    const include: any = {
      _count: { select: { tratamientos: true } },
    };

    if (sedeId) {
      include.sedes = {
        where: { sedeId },
        select: { cantidad: true, stockMinimo: true, sedeId: true },
      };
    }

    let data = await this.prisma.medicamento.findMany({
      where,
      orderBy: { nombre: 'asc' },
      include,
    });

    if (stockBajo === 'true') {
      if (sedeId) {
        data = data.filter(m => {
          const ss = (m as any).sedes?.[0];
          return ss ? ss.cantidad < ss.stockMinimo : m.stock < m.stockMinimo;
        });
      } else {
        data = data.filter(m => m.stock < m.stockMinimo);
      }
    }

    const total = data.length;
    data = data.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return { data, meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } };
  }

  async findOne(id: string) {
    const med = await this.prisma.medicamento.findUnique({
      where: { id },
      include: { _count: { select: { tratamientos: true } } },
    });
    if (!med) throw new NotFoundException('Medicamento no encontrado');
    return med;
  }

  async create(clinicaId: string, dto: CreateMedicationDto) {
    return this.prisma.medicamento.create({
      data: { ...dto, clinicaId },
    });
  }

  async update(id: string, dto: UpdateMedicationDto, currentClinicaId?: string, userRol?: Rol) {
    const med = await this.prisma.medicamento.findUnique({ where: { id } });
    if (!med) throw new NotFoundException('Medicamento no encontrado');
    if (userRol !== Rol.OWNER && currentClinicaId && med.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Medicamento no encontrado');
    }
    return this.prisma.medicamento.update({ where: { id }, data: dto });
  }

  async remove(id: string, currentClinicaId?: string, userRol?: Rol) {
    const med = await this.prisma.medicamento.findUnique({ where: { id } });
    if (!med) throw new NotFoundException('Medicamento no encontrado');
    if (userRol !== Rol.OWNER && currentClinicaId && med.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Medicamento no encontrado');
    }
    return this.prisma.medicamento.update({
      where: { id },
      data: { activo: false },
    });
  }
}
