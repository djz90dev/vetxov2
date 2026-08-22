import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { RecordatoriosService } from '@/recordatorios/recordatorios.service';
import { CreateInmunizacionDto } from './dto/create-inmunizacion.dto';
import { QueryInmunizacionDto } from './dto/query-inmunizacion.dto';
import { TipoInmunizacion } from '@prisma/client';

@Injectable()
export class InmunizacionesService {
  constructor(
    private prisma: PrismaService,
    private recordatoriosService: RecordatoriosService,
  ) {}

  async findAll(clinicaId: string, query: QueryInmunizacionDto, sedeId?: string | null) {
    const { pacienteId, tipo, page = 1, limit = 20, proximas } = query;

    const where: any = { clinicaId };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    if (pacienteId) where.pacienteId = pacienteId;
    if (tipo) where.tipo = tipo;

    if (proximas) {
      const fechaLimite = new Date();
      fechaLimite.setDate(fechaLimite.getDate() + proximas);
      where.proximaDosis = { lte: fechaLimite };
    }

    const [data, total] = await Promise.all([
      this.prisma.inmunizacion.findMany({
        where,
        orderBy: { fechaAplicacion: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          visita: { select: { id: true, motivo: true } },
        },
      }),
      this.prisma.inmunizacion.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findByHistorial(historialId: string) {
    const historial = await this.prisma.historial.findUnique({
      where: { id: historialId },
      select: { id: true, pacienteId: true },
    });
    if (!historial) throw new NotFoundException('Historial no encontrado');

    return this.prisma.inmunizacion.findMany({
      where: { pacienteId: historial.pacienteId },
      orderBy: { fechaAplicacion: 'desc' },
      include: {
        visita: { select: { id: true, motivo: true, fecha: true } },
      },
    });
  }

  async create(
    dto: CreateInmunizacionDto,
    clinicaId: string,
    pacienteId: string,
    historialId?: string,
    visitaId?: string,
  ) {
    const inmunizacion = await this.prisma.inmunizacion.create({
      data: {
        clinicaId,
        pacienteId,
        historialId,
        visitaId,
        tipo: dto.tipo,
        producto: dto.producto,
        fechaAplicacion: new Date(),
        dosis: dto.dosis,
        lote: dto.lote,
        fabricante: dto.fabricante,
        veterinarioNombre: dto.veterinarioNombre || '',
        proximaDosis: dto.proximaDosis ? new Date(dto.proximaDosis) : null,
        notas: dto.notas,
      },
    });

    if (dto.proximaDosis && visitaId) {
      const recordatorioTipo = dto.tipo === TipoInmunizacion.VACUNA ? 'vacuna' : 'desparasitacion';
      await this.recordatoriosService.generarDesdeInmunizacion(
        visitaId,
        recordatorioTipo,
        dto.producto,
        new Date(dto.proximaDosis),
      );
    }

    return inmunizacion;
  }

  async remove(id: string) {
    const inmunizacion = await this.prisma.inmunizacion.findUnique({ where: { id } });
    if (!inmunizacion) throw new NotFoundException('Inmunización no encontrada');
    return this.prisma.inmunizacion.delete({ where: { id } });
  }
}