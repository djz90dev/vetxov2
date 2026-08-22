import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class NotificacionesService {
  constructor(private prisma: PrismaService) {}

  async listar(clinicaId: string, soloNoLeidas?: boolean, sedeId?: string | null) {
    const where: any = { clinicaId };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    if (soloNoLeidas) where.leida = false;

    return this.prisma.notificacion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async contarNoLeidas(clinicaId: string, sedeId?: string | null) {
    const where: any = { clinicaId, leida: false };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    return this.prisma.notificacion.count({
      where,
    });
  }

  async marcarLeida(id: string, clinicaId: string) {
    const notif = await this.prisma.notificacion.findUnique({ where: { id }, select: { clinicaId: true } });
    if (!notif || notif.clinicaId !== clinicaId) {
      throw new NotFoundException('Notificación no encontrada');
    }
    return this.prisma.notificacion.update({
      where: { id },
      data: { leida: true },
    });
  }

  async marcarTodasLeidas(clinicaId: string) {
    return this.prisma.notificacion.updateMany({
      where: { clinicaId, leida: false },
      data: { leida: true },
    });
  }

  async crear(data: {
    clinicaId: string;
    tipo: string;
    titulo: string;
    mensaje?: string;
    link?: string;
  }) {
    return this.prisma.notificacion.create({ data });
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async generarNotificacionesRecordatorios() {
    const ahora = new Date();
    const dentroDe7Dias = new Date(ahora.getTime() + 7 * 24 * 60 * 60 * 1000);

    const recordatorios = await this.prisma.recordatorio.findMany({
      where: {
        estado: { in: ['pendiente', 'vencido'] },
        notificado: false,
        fechaProgramada: { lte: dentroDe7Dias },
      },
      include: {
        clinica: { select: { id: true } },
        paciente: { select: { nombre: true } },
      },
    });

    for (const r of recordatorios) {
      const esVencido = r.estado === 'vencido' || r.fechaProgramada < ahora;
      const diffDays = Math.ceil(
        (r.fechaProgramada.getTime() - ahora.getTime()) / (1000 * 60 * 60 * 24),
      );

      await this.crear({
        clinicaId: r.clinicaId,
        tipo: 'recordatorio',
        titulo: esVencido ? `${r.titulo} vencido` : `${r.titulo} próximo`,
        mensaje: esVencido
          ? `${r.paciente.nombre} — ${r.titulo} vencido el ${r.fechaProgramada.toLocaleDateString('es')}`
          : `${r.paciente.nombre} — ${r.titulo} programado para ${r.fechaProgramada.toLocaleDateString('es')} (${diffDays === 0 ? 'hoy' : `en ${diffDays} días`})`,
        link: `/historiales?pacienteId=${r.pacienteId}`,
      });

      await this.prisma.recordatorio.update({
        where: { id: r.id },
        data: { notificado: true },
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async generarNotificacionesStockBajo() {
    const medicamentos = await this.prisma.medicamento.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombre: true,
        stock: true,
        stockMinimo: true,
        clinicaId: true,
      },
    });

    for (const m of medicamentos.filter(m => m.stock < m.stockMinimo)) {
      const yaExiste = await this.prisma.notificacion.findFirst({
        where: {
          clinicaId: m.clinicaId,
          tipo: 'stock_bajo',
          titulo: { contains: m.nombre },
          createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      });
      if (yaExiste) continue;

      await this.crear({
        clinicaId: m.clinicaId,
        tipo: 'stock_bajo',
        titulo: `Stock bajo: ${m.nombre}`,
        mensaje: `Quedan ${m.stock} unidades (mínimo: ${m.stockMinimo}). Solicita reposición.`,
        link: `/medicamentos/${m.id}`,
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async generarNotificacionesCitas() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(manana.getDate() + 1);
    const pasadoManana = new Date(manana);
    pasadoManana.setDate(pasadoManana.getDate() + 1);

    const citasHoy = await this.prisma.cita.findMany({
      where: {
        fecha: { gte: hoy, lt: manana },
        estado: { in: ['pendiente', 'confirmada'] },
      },
      include: {
        clinica: { select: { id: true, nombre: true } },
      },
    });

    for (const c of citasHoy) {
      const yaExiste = await this.prisma.notificacion.findFirst({
        where: {
          clinicaId: c.clinicaId,
          tipo: 'cita_proxima',
          titulo: { contains: c.pacienteNombre },
          createdAt: { gte: hoy },
        },
      });
      if (yaExiste) continue;

      await this.crear({
        clinicaId: c.clinicaId,
        tipo: 'cita_proxima',
        titulo: `Cita: ${c.pacienteNombre}`,
        mensaje:
          c.estado === 'pendiente'
            ? `Cita pendiente hoy a las ${c.hora} — ${c.motivo}`
            : `Cita confirmada hoy a las ${c.hora} — ${c.motivo}`,
        link: '/citas',
      });
    }

    const citasManana = await this.prisma.cita.findMany({
      where: {
        fecha: { gte: manana, lt: pasadoManana },
        estado: 'pendiente',
      },
      include: {
        clinica: { select: { id: true, nombre: true } },
      },
    });

    for (const c of citasManana) {
      const yaExiste = await this.prisma.notificacion.findFirst({
        where: {
          clinicaId: c.clinicaId,
          tipo: 'cita_proxima',
          titulo: { contains: c.pacienteNombre },
          createdAt: { gte: hoy },
        },
      });
      if (yaExiste) continue;

      await this.crear({
        clinicaId: c.clinicaId,
        tipo: 'cita_proxima',
        titulo: `Cita mañana: ${c.pacienteNombre}`,
        mensaje: `Cita pendiente para mañana a las ${c.hora} — ${c.motivo}. Requiere confirmación.`,
        link: '/citas',
      });
    }
  }
}
