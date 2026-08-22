import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { RecordatoriosService } from '@/recordatorios/recordatorios.service';
import { InmunizacionesService } from './inmunizaciones.service';
import { QueryHistorialDto } from './dto/query-historial.dto';
import { UpdateHistorialDto } from './dto/update-historial.dto';
import { CreateVisitaDto, VisitaInmunizacionDto } from './dto/create-visita.dto';
import { UpdateVisitaDto } from './dto/update-visita.dto';
import { CreateTratamientoDto } from './dto/create-tratamiento.dto';
import { UpdateTratamientoDto } from './dto/update-tratamiento.dto';
import { CreatePrescripcionDto } from './dto/create-prescripcion.dto';
import { UpdatePrescripcionDto } from './dto/update-prescripcion.dto';
import { Prisma, Rol, TipoVisita, TipoInmunizacion } from '@prisma/client';

@Injectable()
export class MedicalRecordsService {
  constructor(
    private prisma: PrismaService,
    private recordatoriosService: RecordatoriosService,
    private inmunizacionesService: InmunizacionesService,
  ) {}

  private async findHistorialOrThrow(id: string) {
    const historial = await this.prisma.historial.findUnique({
      where: { id },
      include: {
        paciente: { select: { id: true, nombre: true, dueno: true, telefono: true, foto: true } },
      },
    });
    if (!historial) throw new NotFoundException('Historial no encontrado');
    return historial;
  }

  private async verifyHistorialAccess(historialId: string, clinicaId: string, userRol?: Rol) {
    const historial = await this.findHistorialOrThrow(historialId);
    if (userRol !== Rol.OWNER && historial.clinicaId !== clinicaId) {
      throw new NotFoundException('Historial no encontrado');
    }
    return historial;
  }

  // ─── Historial ───────────────────────────────────────

  async findAll(clinicaId: string, query: QueryHistorialDto, userRol?: Rol, sedeId?: string | null) {
    const { search, pacienteId, page = 1, limit = 10 } = query;

    const where: any = { activo: true };
    if (userRol === Rol.OWNER) {
      if (query.clinicaId) where.clinicaId = query.clinicaId;
    } else {
      where.clinicaId = clinicaId;
    }
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }

    if (search) {
      where.pacienteNombre = { contains: search, mode: 'insensitive' };
    }

    if (pacienteId) {
      where.pacienteId = pacienteId;
    }

    const [data, total] = await Promise.all([
      this.prisma.historial.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { visitas: true, tratamientos: true, prescripciones: true } },
          paciente: { select: { id: true, nombre: true, dueno: true, telefono: true, foto: true } },
          visitas: { take: 1, orderBy: { fecha: 'desc' }, select: { fecha: true } },
        },
      }),
      this.prisma.historial.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async create(clinicaId: string, pacienteId: string, userRol?: Rol) {
    const paciente = await this.prisma.paciente.findUnique({ where: { id: pacienteId } });
    if (!paciente) throw new NotFoundException('Paciente no encontrado');
    if (userRol !== Rol.OWNER && paciente.clinicaId !== clinicaId) {
      throw new NotFoundException('Paciente no encontrado');
    }

    const existing = await this.prisma.historial.findFirst({
      where: { pacienteId: paciente.id, clinicaId: paciente.clinicaId },
    });
    if (existing) throw new BadRequestException('Este paciente ya tiene un historial');

    return this.prisma.historial.create({
      data: {
        clinicaId: paciente.clinicaId,
        pacienteId: paciente.id,
        pacienteNombre: paciente.nombre,
        especie: paciente.especie,
        raza: paciente.raza,
      },
      include: {
        _count: { select: { visitas: true, tratamientos: true, prescripciones: true } },
        paciente: { select: { id: true, nombre: true, dueno: true, telefono: true, foto: true } },
      },
    });
  }

  async findOne(id: string) {
    const historial = await this.prisma.historial.findUnique({
      where: { id },
      include: {
        paciente: { select: { id: true, nombre: true, dueno: true, telefono: true, email: true, especie: true, raza: true, foto: true } },
        visitas: {
          orderBy: { fecha: 'desc' },
          include: {
            tratamientos: { orderBy: { inicio: 'desc' }, include: { medicamento: { select: { id: true, nombre: true, presentacion: true } } } },
            prescripciones: { orderBy: { fecha: 'desc' } },
            inmunizaciones: { orderBy: { fechaAplicacion: 'desc' } },
          },
        },
        tratamientos: { orderBy: { inicio: 'desc' } },
        prescripciones: { orderBy: { fecha: 'desc' } },
      },
    });
    if (!historial) throw new NotFoundException('Historial no encontrado');
    return historial;
  }

  async update(id: string, dto: UpdateHistorialDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(id, clinicaId, userRol);
    return this.prisma.historial.update({ where: { id }, data: dto });
  }

  // ─── Visitas ─────────────────────────────────────────

  async findVisitas(historialId: string, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    return this.prisma.visita.findMany({
      where: { historialId },
      orderBy: { fecha: 'desc' },
    });
  }

  async createVisita(historialId: string, dto: CreateVisitaDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);

    const historial = await this.prisma.historial.findUnique({
      where: { id: historialId },
      select: { pacienteId: true, paciente: { select: { id: true } } },
    });

    const visita = await this.prisma.visita.create({
      data: {
        historialId,
        fecha: new Date(dto.fecha),
        tipo: dto.tipo ?? 'OTRO',
        motivo: dto.motivo,
        diagnostico: dto.diagnostico,
        precio: dto.precio,
        peso: dto.peso,
        hallazgos: dto.hallazgos,
        notas: dto.notas,
        veterinarioNombre: dto.veterinarioNombre || '',
        veterinarioId: dto.veterinarioId,
      },
    });

    if (dto.peso !== undefined && historial) {
      await this.prisma.paciente.update({
        where: { id: historial.pacienteId },
        data: { peso: dto.peso },
      });
    }

    const tipo = dto.tipo ?? 'OTRO';
    if ((tipo === TipoVisita.VACUNACION || tipo === TipoVisita.DESPARASITACION) && dto.inmunizacion) {
      await this.inmunizacionesService.create(
        {
          tipo: tipo === TipoVisita.VACUNACION ? TipoInmunizacion.VACUNA : TipoInmunizacion.DESPARASITACION,
          producto: dto.inmunizacion.producto,
          dosis: dto.inmunizacion.dosis,
          lote: dto.inmunizacion.lote,
          fabricante: dto.inmunizacion.fabricante,
          veterinarioNombre: dto.veterinarioNombre,
          proximaDosis: dto.inmunizacion.proximaDosis,
        },
        clinicaId,
        historial!.pacienteId,
        historialId,
        visita.id,
      );
    } else {
      await this.recordatoriosService.generarDesdeVisita(visita.id);
    }

    return visita;
  }

  async updateVisita(historialId: string, visitaId: string, dto: UpdateVisitaDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const visita = await this.prisma.visita.findUnique({ where: { id: visitaId } });
    if (!visita || visita.historialId !== historialId) {
      throw new NotFoundException('Visita no encontrada');
    }

    const { inmunizacion, id, historialId: _hid, createdAt, updatedAt, inmunizaciones, ...visitaData } = dto as any;

    const cleanData: any = {
      ...visitaData,
    };
    if (cleanData.fecha) cleanData.fecha = new Date(cleanData.fecha);
    if (cleanData.precio !== undefined) cleanData.precio = Number(cleanData.precio);
    if (cleanData.peso !== undefined) cleanData.peso = Number(cleanData.peso);

    const updated = await this.prisma.visita.update({
      where: { id: visitaId },
      data: cleanData,
    });

    if (dto.peso !== undefined) {
      const historial = await this.prisma.historial.findUnique({
        where: { id: historialId },
        select: { pacienteId: true },
      });
      if (historial) {
        await this.prisma.paciente.update({
          where: { id: historial.pacienteId },
          data: { peso: dto.peso },
        });
      }
    }

    return updated;
  }

  async removeVisita(historialId: string, visitaId: string, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const visita = await this.prisma.visita.findUnique({ where: { id: visitaId } });
    if (!visita || visita.historialId !== historialId) {
      throw new NotFoundException('Visita no encontrada');
    }
    return this.prisma.visita.delete({ where: { id: visitaId } });
  }

  // ─── Tratamientos ────────────────────────────────────

  async findTratamientos(historialId: string, clinicaId: string, userRol?: Rol, visitaId?: string) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const where: any = { historialId };
    if (visitaId) where.visitaId = visitaId;
    return this.prisma.tratamiento.findMany({
      where,
      orderBy: { inicio: 'desc' },
      include: { medicamento: { select: { id: true, nombre: true, presentacion: true } } },
    });
  }

  async createTratamiento(historialId: string, dto: CreateTratamientoDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    return this.prisma.tratamiento.create({
      data: { ...dto, historialId },
      include: { medicamento: { select: { id: true, nombre: true, presentacion: true } } },
    });
  }

  async updateTratamiento(historialId: string, tratamientoId: string, dto: UpdateTratamientoDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const t = await this.prisma.tratamiento.findUnique({ where: { id: tratamientoId } });
    if (!t || t.historialId !== historialId) {
      throw new NotFoundException('Tratamiento no encontrado');
    }
    return this.prisma.tratamiento.update({
      where: { id: tratamientoId },
      data: dto,
      include: { medicamento: { select: { id: true, nombre: true, presentacion: true } } },
    });
  }

  async removeTratamiento(historialId: string, tratamientoId: string, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const t = await this.prisma.tratamiento.findUnique({ where: { id: tratamientoId } });
    if (!t || t.historialId !== historialId) {
      throw new NotFoundException('Tratamiento no encontrado');
    }
    return this.prisma.tratamiento.delete({ where: { id: tratamientoId } });
  }

  // ─── Prescripciones ──────────────────────────────────

  async findPrescripciones(historialId: string, clinicaId: string, userRol?: Rol, visitaId?: string) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const where: any = { historialId };
    if (visitaId) where.visitaId = visitaId;
    return this.prisma.prescripcion.findMany({
      where,
      orderBy: { fecha: 'desc' },
    });
  }

  async findPrescripcion(historialId: string, prescripcionId: string, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const p = await this.prisma.prescripcion.findUnique({ where: { id: prescripcionId } });
    if (!p || p.historialId !== historialId) {
      throw new NotFoundException('Prescripción no encontrada');
    }

    const historial = await this.prisma.historial.findUnique({
      where: { id: historialId },
      select: { pacienteNombre: true, especie: true, raza: true, paciente: { select: { dueno: true } } },
    });

    const { paciente, ...rest } = historial!;
    return { ...p, ...rest, dueno: paciente.dueno };
  }

  async createPrescripcion(historialId: string, dto: CreatePrescripcionDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);

    const historial = await this.prisma.historial.findUnique({
      where: { id: historialId },
      select: { pacienteNombre: true, especie: true, raza: true, paciente: { select: { dueno: true } } },
    });

    return this.prisma.prescripcion.create({
      data: {
        historial: { connect: { id: historialId } },
        pacienteNombre: historial!.pacienteNombre,
        especie: historial!.especie,
        raza: historial!.raza,
        dueno: historial!.paciente.dueno,
        fecha: new Date(dto.fecha),
        medicamentos: dto.medicamentos as unknown as Prisma.InputJsonValue,
        indicaciones: dto.indicaciones,
        veterinarioNombre: dto.veterinarioNombre || '',
        vigencia: dto.vigencia,
        ...(dto.veterinarioId && { veterinario: { connect: { id: dto.veterinarioId } } }),
        ...(dto.visitaId && { visita: { connect: { id: dto.visitaId } } }),
      } as Prisma.PrescripcionCreateInput,
    });
  }

  async updatePrescripcion(historialId: string, prescripcionId: string, dto: UpdatePrescripcionDto, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const p = await this.prisma.prescripcion.findUnique({ where: { id: prescripcionId } });
    if (!p || p.historialId !== historialId) {
      throw new NotFoundException('Prescripción no encontrada');
    }
    return this.prisma.prescripcion.update({
      where: { id: prescripcionId },
      data: {
        indicaciones: dto.indicaciones,
        veterinarioNombre: dto.veterinarioNombre,
        vigencia: dto.vigencia,
        ...(dto.veterinarioId && { veterinario: { connect: { id: dto.veterinarioId } } }),
        ...(dto.visitaId && { visita: { connect: { id: dto.visitaId } } }),
        ...(dto.fecha && { fecha: new Date(dto.fecha) }),
        ...(dto.medicamentos && { medicamentos: dto.medicamentos as unknown as Prisma.InputJsonValue }),
      } as Prisma.PrescripcionUpdateInput,
    });
  }

  async removePrescripcion(historialId: string, prescripcionId: string, clinicaId: string, userRol?: Rol) {
    await this.verifyHistorialAccess(historialId, clinicaId, userRol);
    const p = await this.prisma.prescripcion.findUnique({ where: { id: prescripcionId } });
    if (!p || p.historialId !== historialId) {
      throw new NotFoundException('Prescripción no encontrada');
    }
    return this.prisma.prescripcion.delete({ where: { id: prescripcionId } });
  }
}
