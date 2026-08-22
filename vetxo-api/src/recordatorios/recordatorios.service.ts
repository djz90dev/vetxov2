import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TipoVisita } from '@prisma/client';

const REMINDER_MAP: Record<TipoVisita, { tipo: string; titulo: string; calcularFecha: (base: Date) => Date } | null> = {
  VACUNACION: {
    tipo: 'vacuna',
    titulo: 'Vacunación',
    calcularFecha: (base) => {
      const d = new Date(base);
      d.setFullYear(d.getFullYear() + 1);
      return d;
    },
  },
  DESPARASITACION: {
    tipo: 'desparasitacion',
    titulo: 'Desparasitación',
    calcularFecha: (base) => {
      const d = new Date(base);
      d.setMonth(d.getMonth() + 3);
      return d;
    },
  },
  REVISION: null,
  CONTROL: {
    tipo: 'seguimiento',
    titulo: 'Control',
    calcularFecha: (base) => {
      const d = new Date(base);
      d.setMonth(d.getMonth() + 1);
      return d;
    },
  },
  CIRUGIA: null,
  OTRO: null,
};

@Injectable()
export class RecordatoriosService {
  constructor(private prisma: PrismaService) {}

  async listar(clinicaId: string, pacienteId?: string, estado?: string, sedeId?: string | null) {
    const where: any = { clinicaId };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    if (pacienteId) where.pacienteId = pacienteId;
    if (estado) where.estado = estado;

    return this.prisma.recordatorio.findMany({
      where,
      orderBy: [{ estado: 'asc' }, { fechaProgramada: 'asc' }],
      include: {
        paciente: { select: { id: true, nombre: true, dueno: true } },
        visita: { select: { id: true, motivo: true } },
      },
    });
  }

  async generarDesdeVisita(visitaId: string) {
    const visita = await this.prisma.visita.findUnique({
      where: { id: visitaId },
      include: {
        historial: { select: { clinicaId: true, pacienteId: true } },
      },
    });

    if (!visita) return null;

    const config = REMINDER_MAP[visita.tipo];
    if (!config) return null;

    const fechaProgramada = config.calcularFecha(visita.fecha);

    return this.prisma.recordatorio.create({
      data: {
        clinicaId: visita.historial.clinicaId,
        pacienteId: visita.historial.pacienteId,
        visitaId: visita.id,
        tipo: config.tipo,
        titulo: config.titulo,
        fechaProgramada,
      },
    });
  }

  async generarDesdeInmunizacion(
    visitaId: string,
    tipo: string,
    producto: string,
    fechaProgramada: Date,
  ) {
    const visita = await this.prisma.visita.findUnique({
      where: { id: visitaId },
      include: {
        historial: { select: { clinicaId: true, pacienteId: true } },
      },
    });
    if (!visita) return null;

    return this.prisma.recordatorio.create({
      data: {
        clinicaId: visita.historial.clinicaId,
        pacienteId: visita.historial.pacienteId,
        visitaId: visita.id,
        tipo,
        titulo: `Próxima dosis: ${producto}`,
        fechaProgramada,
      },
    });
  }

  async cumplir(id: string, clinicaId: string) {
    const rec = await this.prisma.recordatorio.findUnique({ where: { id }, select: { clinicaId: true } });
    if (!rec || rec.clinicaId !== clinicaId) {
      throw new NotFoundException('Recordatorio no encontrado');
    }
    return this.prisma.recordatorio.update({
      where: { id },
      data: { estado: 'cumplido', fechaCumplida: new Date() },
    });
  }

  @Cron(CronExpression.EVERY_6_HOURS)
  async procesarVisitasRecientes() {
    const seisHorasAtras = new Date(Date.now() - 6 * 60 * 60 * 1000);

    const visitas = await this.prisma.visita.findMany({
      where: {
        tipo: { in: ['VACUNACION', 'DESPARASITACION', 'CONTROL'] },
        createdAt: { gte: seisHorasAtras },
      },
      include: {
        historial: { select: { clinicaId: true, pacienteId: true } },
      },
    });

    for (const visita of visitas) {
      const yaExiste = await this.prisma.recordatorio.findFirst({
        where: { visitaId: visita.id },
      });
      if (yaExiste) continue;

      const config = REMINDER_MAP[visita.tipo];
      if (!config) continue;

      const fechaProgramada = config.calcularFecha(visita.fecha);

      await this.prisma.recordatorio.create({
        data: {
          clinicaId: visita.historial.clinicaId,
          pacienteId: visita.historial.pacienteId,
          visitaId: visita.id,
          tipo: config.tipo,
          titulo: config.titulo,
          fechaProgramada,
        },
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async actualizarVencidos() {
    const ahora = new Date();
    await this.prisma.recordatorio.updateMany({
      where: { estado: 'pendiente', fechaProgramada: { lt: ahora } },
      data: { estado: 'vencido' },
    });
  }
}
