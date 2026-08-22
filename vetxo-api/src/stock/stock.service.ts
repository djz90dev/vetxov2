import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { TransferStockDto } from './dto/transfer-stock.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { QueryStockDto } from './dto/query-stock.dto';

@Injectable()
export class StockService {
  constructor(private prisma: PrismaService) {}

  async getStockBySede(clinicaId: string, sedeId: string, query?: QueryStockDto) {
    const sede = await this.prisma.sede.findFirst({ where: { id: sedeId, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    const where: any = { sedeId };
    if (query?.medicamentoId) where.medicamentoId = query.medicamentoId;

    const stockEntries = await this.prisma.stockSede.findMany({
      where,
      include: {
        medicamento: {
          select: { id: true, nombre: true, laboratorio: true, presentacion: true, precio: true, activo: true },
        },
      },
      orderBy: { medicamento: { nombre: 'asc' } },
    });

    let data = stockEntries.filter((s) => s.medicamento.activo);

    if (query?.search) {
      const q = query.search.toLowerCase();
      data = data.filter(
        (s) =>
          s.medicamento.nombre.toLowerCase().includes(q) ||
          s.medicamento.laboratorio.toLowerCase().includes(q),
      );
    }

    if (query?.stockBajo === 'true') {
      data = data.filter((s) => s.cantidad < s.stockMinimo);
    }

    const page = Math.max(1, parseInt(query?.page ?? '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query?.limit ?? '50', 10) || 50));
    const total = data.length;
    const paged = data.slice((page - 1) * limit, page * limit);

    return {
      data: paged,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getStockConsolidado(clinicaId: string) {
    const sedes = await this.prisma.sede.findMany({
      where: { clinicaId, activo: true },
      select: { id: true, nombre: true },
      orderBy: { nombre: 'asc' },
    });

    const stockEntries = await this.prisma.stockSede.findMany({
      where: {
        sede: { clinicaId, activo: true },
        medicamento: { activo: true },
      },
      include: {
        medicamento: { select: { id: true, nombre: true, presentacion: true } },
        sede: { select: { id: true, nombre: true } },
      },
      orderBy: { medicamento: { nombre: 'asc' } },
    });

    const medicamentoMap = new Map<string, any>();

    for (const entry of stockEntries) {
      const medId = entry.medicamentoId;
      if (!medicamentoMap.has(medId)) {
        medicamentoMap.set(medId, {
          medicamento: entry.medicamento,
          porSede: [],
          total: 0,
        });
      }
      const item = medicamentoMap.get(medId);
      item.porSede.push({
        sedeId: entry.sedeId,
        sedeNombre: entry.sede.nombre,
        cantidad: entry.cantidad,
        stockMinimo: entry.stockMinimo,
        stockBajo: entry.cantidad < entry.stockMinimo,
      });
      item.total += entry.cantidad;
    }

    return {
      sedes,
      medicamentos: Array.from(medicamentoMap.values()),
    };
  }

  async transferir(clinicaId: string, dto: TransferStockDto, usuarioId?: string) {
    if (dto.sedeOrigenId === dto.sedeDestinoId) {
      throw new BadRequestException('La sede origen y destino no pueden ser iguales');
    }

    const [sedeOrigen, sedeDestino] = await Promise.all([
      this.prisma.sede.findFirst({ where: { id: dto.sedeOrigenId, clinicaId } }),
      this.prisma.sede.findFirst({ where: { id: dto.sedeDestinoId, clinicaId } }),
    ]);
    if (!sedeOrigen) throw new NotFoundException('Sede origen no encontrada');
    if (!sedeDestino) throw new NotFoundException('Sede destino no encontrada');

    const stockOrigen = await this.prisma.stockSede.findUnique({
      where: { medicamentoId_sedeId: { medicamentoId: dto.medicamentoId, sedeId: dto.sedeOrigenId } },
    });
    if (!stockOrigen || stockOrigen.cantidad < dto.cantidad) {
      throw new BadRequestException(
        `Stock insuficiente en sede origen. Disponible: ${stockOrigen?.cantidad ?? 0}, solicitado: ${dto.cantidad}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.stockSede.update({
        where: { medicamentoId_sedeId: { medicamentoId: dto.medicamentoId, sedeId: dto.sedeOrigenId } },
        data: { cantidad: { decrement: dto.cantidad } },
      });

      await tx.stockSede.upsert({
        where: { medicamentoId_sedeId: { medicamentoId: dto.medicamentoId, sedeId: dto.sedeDestinoId } },
        update: { cantidad: { increment: dto.cantidad } },
        create: {
          medicamentoId: dto.medicamentoId,
          sedeId: dto.sedeDestinoId,
          cantidad: dto.cantidad,
          stockMinimo: 5,
        },
      });

      const movimiento = await tx.movimientoStock.create({
        data: {
          medicamentoId: dto.medicamentoId,
          sedeOrigenId: dto.sedeOrigenId,
          sedeDestinoId: dto.sedeDestinoId,
          cantidad: dto.cantidad,
          motivo: dto.motivo,
          usuarioId,
        },
        include: {
          medicamento: { select: { id: true, nombre: true } },
          sedeOrigen: { select: { id: true, nombre: true } },
          sedeDestino: { select: { id: true, nombre: true } },
        },
      });

      return movimiento;
    });
  }

  async ajustarStock(clinicaId: string, dto: AdjustStockDto, usuarioId?: string) {
    const sede = await this.prisma.sede.findFirst({ where: { id: dto.sedeId, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    const med = await this.prisma.medicamento.findFirst({
      where: { id: dto.medicamentoId, clinicaId },
    });
    if (!med) throw new NotFoundException('Medicamento no encontrado');

    const stockEntry = await this.prisma.stockSede.findUnique({
      where: { medicamentoId_sedeId: { medicamentoId: dto.medicamentoId, sedeId: dto.sedeId } },
    });

    const previousCantidad = stockEntry?.cantidad ?? 0;
    const newCantidad = dto.cantidad ?? previousCantidad;

    const updated = await this.prisma.stockSede.upsert({
      where: { medicamentoId_sedeId: { medicamentoId: dto.medicamentoId, sedeId: dto.sedeId } },
      update: {
        cantidad: newCantidad,
        ...(dto.stockMinimo !== undefined && { stockMinimo: dto.stockMinimo }),
      },
      create: {
        medicamentoId: dto.medicamentoId,
        sedeId: dto.sedeId,
        cantidad: newCantidad,
        stockMinimo: dto.stockMinimo ?? 5,
      },
      include: {
        medicamento: { select: { id: true, nombre: true } },
        sede: { select: { id: true, nombre: true } },
      },
    });

    if (dto.motivo && previousCantidad !== newCantidad) {
      await this.prisma.movimientoStock.create({
        data: {
          medicamentoId: dto.medicamentoId,
          sedeOrigenId: dto.sedeId,
          sedeDestinoId: dto.sedeId,
          cantidad: Math.abs(newCantidad - previousCantidad),
          motivo: `${dto.motivo}${newCantidad > previousCantidad ? ' (incremento)' : ' (decremento)'}`,
          usuarioId,
        },
      });
    }

    return updated;
  }

  async getMovimientos(clinicaId: string, query?: {
    medicamentoId?: string;
    sedeId?: string;
    desde?: string;
    hasta?: string;
    page?: number;
    limit?: number;
  }) {
    const where: any = {
      medicamento: { clinicaId },
    };
    if (query?.medicamentoId) where.medicamentoId = query.medicamentoId;
    if (query?.sedeId) {
      where.OR = [
        { sedeOrigenId: query.sedeId },
        { sedeDestinoId: query.sedeId },
      ];
    }
    if (query?.desde || query?.hasta) {
      where.createdAt = {};
      if (query.desde) where.createdAt.gte = new Date(query.desde);
      if (query.hasta) where.createdAt.lte = new Date(query.hasta);
    }

    const page = query?.page ?? 1;
    const limit = Math.min(query?.limit ?? 20, 100);

    const [data, total] = await Promise.all([
      this.prisma.movimientoStock.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          medicamento: { select: { id: true, nombre: true, presentacion: true } },
          sedeOrigen: { select: { id: true, nombre: true } },
          sedeDestino: { select: { id: true, nombre: true } },
          usuario: { select: { id: true, nombre: true } },
        },
      }),
      this.prisma.movimientoStock.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async initStockForNewSede(clinicaId: string, sedeId: string) {
    const sede = await this.prisma.sede.findFirst({ where: { id: sedeId, clinicaId } });
    if (!sede) throw new NotFoundException('Sede no encontrada');

    const medicamentos = await this.prisma.medicamento.findMany({
      where: { clinicaId, activo: true },
      select: { id: true },
    });

    const existingStock = await this.prisma.stockSede.findMany({
      where: { sedeId },
      select: { medicamentoId: true },
    });
    const existingIds = new Set(existingStock.map((s) => s.medicamentoId));

    const toCreate = medicamentos.filter((m) => !existingIds.has(m.id));

    if (toCreate.length > 0) {
      await this.prisma.stockSede.createMany({
        data: toCreate.map((m) => ({
          medicamentoId: m.id,
          sedeId,
          cantidad: 0,
          stockMinimo: 5,
        })),
      });
    }

    return { created: toCreate.length };
  }
}
