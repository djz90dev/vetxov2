import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Rol } from '@prisma/client';

interface DietaSearchItem {
  id: string;
  nombre: string;
  tipo: string;
  paciente: { nombre: string; dueno: string } | null;
}

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async search(query: string, clinicaId: string, userRol?: Rol, sedeId?: string | null) {
    const q = query.trim();
    if (!q) return { pacientes: [], medicamentos: [], usuarios: [], historiales: [], visitas: [], tratamientos: [], prescripciones: [] };

    const clinicaFilter = userRol === Rol.OWNER ? {} : { clinicaId };
    const sedeFilter = sedeId ? { sedeId } : {};

    let dietaActiva = userRol === Rol.OWNER;
    if (!dietaActiva && clinicaId) {
      const clinica = await this.prisma.clinica.findUnique({
        where: { id: clinicaId },
        select: {
          plan: { select: { features: true } },
          configuracion: { select: { pluginsActivos: true } },
        },
      });
      const features = clinica?.plan?.features as Record<string, boolean> | undefined;
      const activos = clinica?.configuracion?.pluginsActivos ?? [];
      dietaActiva = !!(features?.dietas && activos.includes('dietas'));
    }

    const dietasQuery: Promise<DietaSearchItem[]> = dietaActiva
      ? this.prisma.dieta.findMany({
          where: {
            ...clinicaFilter,
            ...sedeFilter,
            activo: true,
            OR: [
              { nombre: { contains: q, mode: 'insensitive' } },
              { tipo: { contains: q, mode: 'insensitive' } },
              { paciente: { nombre: { contains: q, mode: 'insensitive' } } },
              { paciente: { dueno: { contains: q, mode: 'insensitive' } } },
            ],
          },
          select: { id: true, nombre: true, tipo: true, paciente: { select: { nombre: true, dueno: true } } },
          take: 3,
        })
      : Promise.resolve([]);

    const [pacientes, medicamentos, usuarios, historiales, visitas, tratamientos, prescripciones, dietas] = await Promise.all([
      this.prisma.paciente.findMany({
        where: {
          ...clinicaFilter,
          activo: true,
          OR: [
            { nombre: { contains: q, mode: 'insensitive' } },
            { dueno: { contains: q, mode: 'insensitive' } },
            { raza: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, nombre: true, dueno: true, especie: true },
        take: 5,
      }),
      this.prisma.medicamento.findMany({
        where: {
          ...clinicaFilter,
          activo: true,
          OR: [
            { nombre: { contains: q, mode: 'insensitive' } },
            { laboratorio: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, nombre: true, presentacion: true },
        take: 5,
      }),
      this.prisma.usuario.findMany({
        where: {
          ...clinicaFilter,
          activo: true,
          OR: [
            { nombre: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, nombre: true, email: true, rol: true },
        take: 5,
      }),
      this.prisma.historial.findMany({
        where: {
          ...clinicaFilter,
          ...sedeFilter,
          activo: true,
          OR: [
            { pacienteNombre: { contains: q, mode: 'insensitive' } },
            { especie: { contains: q, mode: 'insensitive' } },
            { raza: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, pacienteNombre: true, especie: true, raza: true },
        take: 5,
      }),
      this.prisma.visita.findMany({
        where: {
          historial: userRol === Rol.OWNER ? {} : { clinicaId },
          OR: [
            { motivo: { contains: q, mode: 'insensitive' } },
            { diagnostico: { contains: q, mode: 'insensitive' } },
            { veterinarioNombre: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, historialId: true, motivo: true, veterinarioNombre: true, fecha: true },
        take: 3,
      }),
      this.prisma.tratamiento.findMany({
        where: {
          historial: userRol === Rol.OWNER ? {} : { clinicaId },
          OR: [
            { medicamentoNombre: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, historialId: true, medicamentoNombre: true, dosis: true, estado: true },
        take: 3,
      }),
      this.prisma.prescripcion.findMany({
        where: {
          historial: userRol === Rol.OWNER ? {} : { clinicaId },
          OR: [
            { pacienteNombre: { contains: q, mode: 'insensitive' } },
            { veterinarioNombre: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, historialId: true, pacienteNombre: true, veterinarioNombre: true, fecha: true },
        take: 3,
      }),
      dietasQuery,
    ]);

    return {
      pacientes, medicamentos, usuarios, historiales, visitas, tratamientos, prescripciones,
      dietas: dietas.map(d => ({
        id: d.id,
        nombre: d.nombre,
        tipo: d.tipo,
        pacienteNombre: d.paciente?.nombre ?? '',
        pacienteDueno: d.paciente?.dueno ?? '',
      })),
    };
  }
}
