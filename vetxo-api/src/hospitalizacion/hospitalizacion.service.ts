import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'
import { NotificacionesService } from '@/notificaciones/notificaciones.service'
import { CreateHospitalizacionDto } from './dto/create-hospitalizacion.dto'
import { UpdateHospitalizacionDto } from './dto/update-hospitalizacion.dto'
import { CreateConstanteDto } from './dto/create-constante.dto'
import { CreateMedicamentoKardexDto } from './dto/create-medicamento-kardex.dto'
import { ScheduleMedicacionDto } from './dto/schedule-medicacion.dto'
import { CreateObservacionDto } from './dto/create-observacion.dto'
import { Rol, EstadoHospitalizacion } from '@prisma/client'

@Injectable()
export class HospitalizacionService {
  constructor(
    private prisma: PrismaService,
    private notificaciones: NotificacionesService,
  ) {}

  private async findOrThrow(id: string, clinicaId: string, userRol?: Rol) {
    const h = await this.prisma.hospitalizacion.findUnique({
      where: { id },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        kardex: { orderBy: { aplicadoEn: 'desc' } },
        veterinario: { select: { id: true, nombre: true } },
      },
    })
    if (!h) throw new NotFoundException('Hospitalización no encontrada')
    if (userRol !== Rol.OWNER && h.clinicaId !== clinicaId) {
      throw new NotFoundException('Hospitalización no encontrada')
    }
    return h
  }

  async findAll(clinicaId: string, query: {
    estado?: string
    pacienteId?: string
    veterinarioId?: string
    jaula?: string
    search?: string
    fechaDesde?: string
    fechaHasta?: string
    page?: number
    limit?: number
  }, userRol?: Rol, sedeId?: string | null) {
    const { estado, pacienteId, veterinarioId, jaula, search, fechaDesde, fechaHasta, page = 1, limit: rawLimit = 10 } = query
    const limit = Math.min(rawLimit, 100)
    const where: any = {}

    if (userRol !== Rol.OWNER) {
      where.clinicaId = clinicaId
    }
    if (sedeId) {
      where.AND = where.AND || []
      where.AND.push({ OR: [{ sedeId }, { sedeId: null }] })
    }

    if (estado) where.estado = estado
    if (pacienteId) where.pacienteId = pacienteId
    if (veterinarioId) where.veterinarioId = veterinarioId
    if (jaula) where.jaula = { contains: jaula, mode: 'insensitive' }
    if (search) {
      where.AND = where.AND || []
      where.AND.push({
        OR: [
          { motivo: { contains: search, mode: 'insensitive' } },
          { diagnostico: { contains: search, mode: 'insensitive' } },
          { jaula: { contains: search, mode: 'insensitive' } },
          { paciente: { nombre: { contains: search, mode: 'insensitive' } } },
        ],
      })
    }
    if (fechaDesde || fechaHasta) {
      where.ingreso = {}
      if (fechaDesde) where.ingreso.gte = new Date(fechaDesde)
      if (fechaHasta) where.ingreso.lte = new Date(fechaHasta)
    }

    const [data, total] = await Promise.all([
      this.prisma.hospitalizacion.findMany({
        where,
        orderBy: { ingreso: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
          veterinario: { select: { id: true, nombre: true } },
          _count: { select: { kardex: true } },
        },
      }),
      this.prisma.hospitalizacion.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getOcupacionJaulas(clinicaId: string, userRol?: Rol, sedeId?: string | null) {
    const where: any = { estado: 'activa' as EstadoHospitalizacion }
    if (userRol !== Rol.OWNER) where.clinicaId = clinicaId
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }]
    }

    const activas = await this.prisma.hospitalizacion.findMany({
      where,
      orderBy: { jaula: 'asc' },
      select: {
        id: true,
        jaula: true,
        ingreso: true,
        paciente: { select: { id: true, nombre: true, especie: true, raza: true } },
        motivo: true,
      },
    })

    const jaulas = activas.filter(h => h.jaula && h.jaula.trim())
    const sinJaula = activas.filter(h => !h.jaula || !h.jaula.trim())
    const ocupadas = new Set(jaulas.map(h => h.jaula))

    return { ocupadas: jaulas.length, activas: activas.length, sinJaula: sinJaula.length, jaulas: jaulas, sinJaulaPacientes: sinJaula }
  }

  async findActivas(clinicaId: string, userRol?: Rol, sedeId?: string | null) {
    const where: any = { estado: 'activa' as EstadoHospitalizacion }
    if (userRol !== Rol.OWNER) where.clinicaId = clinicaId
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }]
    }

    return this.prisma.hospitalizacion.findMany({
      where,
      orderBy: { ingreso: 'desc' },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        veterinario: { select: { id: true, nombre: true } },
        _count: { select: { kardex: true } },
      },
    })
  }

  async findOne(id: string, clinicaId: string, userRol?: Rol) {
    return this.findOrThrow(id, clinicaId, userRol)
  }

  async create(dto: CreateHospitalizacionDto, clinicaId: string, userRol?: Rol, sedeId?: string | null) {
    const paciente = await this.prisma.paciente.findUnique({ where: { id: dto.pacienteId } })
    if (!paciente) throw new NotFoundException('Paciente no encontrado')

    const activaExistente = await this.prisma.hospitalizacion.findFirst({
      where: { pacienteId: dto.pacienteId, estado: 'activa' as EstadoHospitalizacion },
    })
    if (activaExistente) {
      throw new BadRequestException('El paciente ya tiene una hospitalización activa')
    }

    let historialId = dto.pacienteId
      ? (await this.prisma.historial.findFirst({ where: { pacienteId: dto.pacienteId } }))?.id
      : undefined

    if (!historialId) {
      const newHistorial = await this.prisma.historial.create({
        data: {
          clinicaId,
          pacienteId: dto.pacienteId,
          pacienteNombre: paciente.nombre,
          especie: paciente.especie,
          raza: paciente.raza,
        },
      })
      historialId = newHistorial.id
    }

    const hospitalizacion = await this.prisma.hospitalizacion.create({
      data: {
        clinicaId,
        sedeId: sedeId ?? undefined,
        pacienteId: dto.pacienteId,
        historialId,
        veterinarioId: dto.veterinarioId,
        ingreso: new Date(dto.ingreso),
        motivo: dto.motivo,
        diagnostico: dto.diagnostico,
        jaula: dto.jaula,
        notas: dto.notas,
      },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        veterinario: { select: { id: true, nombre: true } },
      },
    })

    await this.notificaciones.crear({
      clinicaId,
      tipo: 'hospitalizacion',
      titulo: `Paciente hospitalizado: ${paciente.nombre}`,
      mensaje: `Ingreso: ${dto.motivo} — Jaula: ${dto.jaula ?? 'Sin asignar'}`,
      link: `/hospitalizaciones/${hospitalizacion.id}`,
    })

    return hospitalizacion
  }

  async update(id: string, dto: UpdateHospitalizacionDto, clinicaId: string, userRol?: Rol) {
    await this.findOrThrow(id, clinicaId, userRol)
    return this.prisma.hospitalizacion.update({
      where: { id },
      data: {
        ...dto,
        ingreso: dto.ingreso ? new Date(dto.ingreso) : undefined,
      },
    })
  }

  async egreso(id: string, clinicaId: string, userRol?: Rol) {
    const h = await this.findOrThrow(id, clinicaId, userRol)
    if (h.estado !== 'activa') {
      throw new BadRequestException('La hospitalización no está activa')
    }

    const hospitalizacion = await this.prisma.hospitalizacion.update({
      where: { id },
      data: {
        estado: 'dada_de_alta' as EstadoHospitalizacion,
        egreso: new Date(),
      },
      include: {
        paciente: { select: { id: true, nombre: true } },
      },
    })

    await this.notificaciones.crear({
      clinicaId,
      tipo: 'hospitalizacion',
      titulo: `Alta hospitalaria: ${hospitalizacion.paciente.nombre}`,
      mensaje: `Paciente dado de alta después de ${Math.round((new Date().getTime() - h.ingreso.getTime()) / (1000 * 60 * 60 * 24))} días`,
      link: `/hospitalizaciones/${id}`,
    })

    return hospitalizacion
  }

  async registrarConstantes(
    id: string,
    dto: CreateConstanteDto,
    clinicaId: string,
    userRol?: Rol,
    userName?: string,
  ) {
    await this.findOrThrow(id, clinicaId, userRol)

    const item = await this.prisma.kardexItem.create({
      data: {
        hospitalizacionId: id,
        tipo: 'constante_vital',
        descripcion: `Constantes vitales — Temp: ${dto.temperatura}°C · FC: ${dto.frecuenciaCardiaca} · FR: ${dto.frecuenciaRespiratoria}`,
        constanteVital: {
          temperatura: dto.temperatura,
          frecuenciaCardiaca: dto.frecuenciaCardiaca,
          frecuenciaRespiratoria: dto.frecuenciaRespiratoria,
          peso: dto.peso,
          saturacionO2: dto.saturacionO2,
        },
        administradoPor: dto.observaciones ?? userName,
        aplicadoEn: dto.aplicadoEn ? new Date(dto.aplicadoEn) : new Date(),
        observaciones: dto.observaciones,
        completado: true,
      },
    })

    const alertas: string[] = []
    if (dto.temperatura > 39.5) alertas.push(`Hipertermia: ${dto.temperatura}°C`)
    if (dto.temperatura < 37.5) alertas.push(`Hipotermia: ${dto.temperatura}°C`)
    if (dto.frecuenciaCardiaca > 160) alertas.push(`Taquicardia: ${dto.frecuenciaCardiaca} lpm`)
    if (dto.frecuenciaCardiaca < 60) alertas.push(`Bradicardia: ${dto.frecuenciaCardiaca} lpm`)
    if (dto.frecuenciaRespiratoria > 40) alertas.push(`Taquipnea: ${dto.frecuenciaRespiratoria} rpm`)

    if (alertas.length > 0) {
      const paciente = await this.prisma.hospitalizacion
        .findUnique({ where: { id } })
        .paciente()
      await this.notificaciones.crear({
        clinicaId,
        tipo: 'hospitalizacion',
        titulo: `Alerta: ${paciente?.nombre ?? 'Paciente'}`,
        mensaje: alertas.join(' · '),
        link: `/hospitalizaciones/${id}`,
      })
    }

    return item
  }

  async administrarMedicamento(
    id: string,
    dto: CreateMedicamentoKardexDto,
    clinicaId: string,
    userRol?: Rol,
  ) {
    await this.findOrThrow(id, clinicaId, userRol)

    return this.prisma.kardexItem.create({
      data: {
        hospitalizacionId: id,
        tipo: 'medicamento',
        descripcion: dto.descripcion,
        dosis: dto.dosis,
        via: dto.via,
        frecuencia: dto.frecuencia,
        administradoPor: dto.administradoPor,
        aplicadoEn: dto.aplicadoEn ? new Date(dto.aplicadoEn) : new Date(),
        observaciones: dto.observaciones,
        completado: dto.completado ?? true,
      },
    })
  }

  async scheduleMedicacion(
    id: string,
    dto: ScheduleMedicacionDto,
    clinicaId: string,
    userRol?: Rol,
  ) {
    await this.findOrThrow(id, clinicaId, userRol)

    const frecuenciaMs = this.parseFrecuencia(dto.frecuencia)
    const inicio = new Date(dto.inicio)
    const totalDosis = this.calculateDosis(dto.frecuencia, dto.duracionDias)
    const items = []

    for (let i = 0; i < totalDosis; i++) {
      const programadoPara = new Date(inicio.getTime() + i * frecuenciaMs)
      items.push({
        hospitalizacionId: id,
        tipo: 'medicamento' as const,
        descripcion: dto.medicamentoNombre,
        dosis: dto.dosis,
        via: dto.via,
        frecuencia: dto.frecuencia,
        administradoPor: dto.administradoPor ?? null,
        aplicadoEn: programadoPara,
        programadoPara,
        completado: false,
      })
    }

    await this.prisma.kardexItem.createMany({ data: items })

    return this.prisma.kardexItem.findMany({
      where: { hospitalizacionId: id, programadoPara: { not: null } },
      orderBy: { programadoPara: 'asc' },
    })
  }

  async agregarObservacion(
    id: string,
    dto: CreateObservacionDto,
    clinicaId: string,
    userRol?: Rol,
  ) {
    await this.findOrThrow(id, clinicaId, userRol)

    return this.prisma.kardexItem.create({
      data: {
        hospitalizacionId: id,
        tipo: 'observacion',
        descripcion: dto.descripcion,
        administradoPor: dto.administradoPor,
        aplicadoEn: dto.aplicadoEn ? new Date(dto.aplicadoEn) : new Date(),
        completado: true,
      },
    })
  }

  async updateKardexItem(
    hospitalizacionId: string,
    kardexId: string,
    data: { completado?: boolean; skipped?: boolean; observaciones?: string },
    clinicaId: string,
    userRol?: Rol,
  ) {
    await this.findOrThrow(hospitalizacionId, clinicaId, userRol)

    const item = await this.prisma.kardexItem.findUnique({ where: { id: kardexId } })
    if (!item || item.hospitalizacionId !== hospitalizacionId) {
      throw new NotFoundException('Item de kardex no encontrado')
    }

    return this.prisma.kardexItem.update({
      where: { id: kardexId },
      data: {
        completado: data.completado,
        skipped: data.skipped,
        observaciones: data.observaciones,
        ...(data.completado ? { aplicadoEn: new Date() } : {}),
      },
    })
  }

  private parseFrecuencia(frec: string): number {
    const map: Record<string, number> = {
      cada_4_horas: 4 * 60 * 60 * 1000,
      cada_6_horas: 6 * 60 * 60 * 1000,
      cada_8_horas: 8 * 60 * 60 * 1000,
      cada_12_horas: 12 * 60 * 60 * 1000,
      cada_24_horas: 24 * 60 * 60 * 1000,
      cada_dia: 24 * 60 * 60 * 1000,
      cada_2_dias: 2 * 24 * 60 * 60 * 1000,
    }
    return map[frec] ?? 8 * 60 * 60 * 1000
  }

  private calculateDosis(frec: string, duracionDias: number): number {
    const map: Record<string, number> = {
      cada_4_horas: 6,
      cada_6_horas: 4,
      cada_8_horas: 3,
      cada_12_horas: 2,
      cada_24_horas: 1,
      cada_dia: 1,
      cada_2_dias: 0.5,
    }
    return Math.round((map[frec] ?? 3) * duracionDias)
  }
}
