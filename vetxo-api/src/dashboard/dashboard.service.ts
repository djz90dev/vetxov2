import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Rol } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(clinicaId: string, userRol?: Rol, queryClinicaId?: string, sedeId?: string | null, hoy?: string) {
    const effectiveClinicaId = userRol === Rol.OWNER && queryClinicaId
      ? queryClinicaId
      : clinicaId;

    const now = new Date();
    const startOfDay = hoy
      ? new Date(hoy)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 86400000);

    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const endOfWeek = new Date(startOfWeek.getTime() + 7 * 86400000);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const where: any = { clinicaId: effectiveClinicaId };
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }];
    }
    const citaWhere: any = { ...where, activo: true };
    const pacienteWhere: any = { clinicaId: effectiveClinicaId, activo: true };
    const visitaWhere: any = { historial: { clinicaId: effectiveClinicaId } };
    const usuarioWhere: any = { clinicaId: effectiveClinicaId, activo: true };

    const [
      totalPacientes,
      pacientesEsteMes,
      totalCitas,
      citasHoy,
      citasPendientesHoy,
      citasSemana,
      citasMes,
      totalHistoriales,
      totalMedicamentos,
      medicamentosBajos,
      totalUsuarios,
      ingresosHoy,
      ingresosSemana,
      ingresosMes,
    ] = await Promise.all([
      this.prisma.paciente.count({ where: pacienteWhere }),
      this.prisma.paciente.count({
        where: { ...pacienteWhere, createdAt: { gte: startOfMonth } },
      }),
      this.prisma.cita.count({ where: citaWhere }),
      this.prisma.cita.count({
        where: { ...citaWhere, fecha: { gte: startOfDay, lt: endOfDay } },
      }),
      this.prisma.cita.count({
        where: { ...citaWhere, fecha: { gte: startOfDay, lt: endOfDay }, estado: 'pendiente' },
      }),
      this.prisma.cita.count({
        where: { ...citaWhere, fecha: { gte: startOfWeek, lt: endOfWeek } },
      }),
      this.prisma.cita.count({
        where: { ...citaWhere, fecha: { gte: startOfMonth, lt: endOfMonth } },
      }),
      this.prisma.historial.count({ where: { ...where, activo: true } }),
      this.prisma.medicamento.count({ where: { clinicaId: effectiveClinicaId } }),
      sedeId
        ? this.prisma.stockSede.findMany({
            where: { sedeId },
            select: { cantidad: true, stockMinimo: true },
          }).then(items => items.filter(s => s.cantidad < s.stockMinimo).length)
        : this.prisma.medicamento.findMany({
            where: { clinicaId: effectiveClinicaId },
            select: { stock: true, stockMinimo: true },
          }).then(meds => meds.filter(m => m.stock < m.stockMinimo).length),
      this.prisma.usuario.count({ where: usuarioWhere }),
      this.prisma.visita.aggregate({
        where: { ...visitaWhere, fecha: { gte: startOfDay, lt: endOfDay } },
        _sum: { precio: true },
      }).then(r => r._sum.precio ?? 0),
      this.prisma.visita.aggregate({
        where: { ...visitaWhere, fecha: { gte: startOfWeek, lt: endOfWeek } },
        _sum: { precio: true },
      }).then(r => r._sum.precio ?? 0),
      this.prisma.visita.aggregate({
        where: { ...visitaWhere, fecha: { gte: startOfMonth, lt: endOfMonth } },
        _sum: { precio: true },
      }).then(r => r._sum.precio ?? 0),
    ]);

    return {
      totalPacientes,
      pacientesEsteMes,
      totalCitas,
      citasHoy,
      citasPendientesHoy,
      citasSemana,
      citasMes,
      totalHistoriales,
      totalMedicamentos,
      stockBajo: medicamentosBajos,
      totalUsuarios,
      ingresosHoy,
      ingresosSemana,
      ingresosMes,
    };
  }
}
