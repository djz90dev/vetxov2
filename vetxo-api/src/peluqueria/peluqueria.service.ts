import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'
import { CreateServicioPeluqueriaDto } from './dto/create-servicio.dto'
import { UpdateServicioPeluqueriaDto } from './dto/update-servicio.dto'
import { QueryServicioPeluqueriaDto } from './dto/query-servicio.dto'
import { CreateCitaPeluqueriaDto } from './dto/create-cita-peluqueria.dto'
import { UpdateCitaPeluqueriaDto } from './dto/update-cita-peluqueria.dto'
import { QueryCitaPeluqueriaDto } from './dto/query-cita-peluqueria.dto'
import { Rol, Prisma } from '@prisma/client'

@Injectable()
export class PeluqueriaService {
  constructor(private prisma: PrismaService) {}

  async findAll(clinicaId: string, query: QueryServicioPeluqueriaDto, userRol?: Rol, sedeId?: string | null) {
    const { search, page = '1', limit = '10', activo } = query
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10))

    const where: any = {}

    if (userRol === Rol.OWNER) {
      if (query.search) where.clinicaId = clinicaId
    } else {
      where.clinicaId = clinicaId
    }
    if (sedeId) {
      where.AND = where.AND || []
      where.AND.push({ OR: [{ sedeId }, { sedeId: null }] })
    }

    if (activo !== undefined) {
      where.activo = activo === 'true'
    } else {
      where.activo = true
    }

    if (search) {
      where.AND = where.AND || []
      where.AND.push({
        OR: [
          { nombre: { contains: search, mode: 'insensitive' } },
          { descripcion: { contains: search, mode: 'insensitive' } },
        ],
      })
    }

    const [data, total] = await Promise.all([
      this.prisma.servicioPeluqueria.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.servicioPeluqueria.count({ where }),
    ])

    return { data, meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } }
  }

  async findOne(id: string) {
    const servicio = await this.prisma.servicioPeluqueria.findUnique({ where: { id } })
    if (!servicio) throw new NotFoundException('Servicio no encontrado')
    return servicio
  }

  async create(clinicaId: string, dto: CreateServicioPeluqueriaDto, sedeId?: string | null) {
    const { precios, ...data } = dto
    return this.prisma.servicioPeluqueria.create({
      data: {
        ...data,
        ...(precios && { precios: precios as Prisma.InputJsonValue }),
        clinicaId,
        sedeId: sedeId ?? undefined,
      },
    })
  }

  async update(id: string, dto: UpdateServicioPeluqueriaDto, currentClinicaId?: string, userRol?: Rol) {
    const servicio = await this.prisma.servicioPeluqueria.findUnique({ where: { id } })
    if (!servicio) throw new NotFoundException('Servicio no encontrado')
    if (userRol !== Rol.OWNER && currentClinicaId && servicio.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Servicio no encontrado')
    }
    const { precios, ...data } = dto
    return this.prisma.servicioPeluqueria.update({
      where: { id },
      data: {
        ...data,
        ...(precios !== undefined && { precios: precios as Prisma.InputJsonValue }),
      },
    })
  }

  async remove(id: string, currentClinicaId?: string, userRol?: Rol) {
    const servicio = await this.prisma.servicioPeluqueria.findUnique({ where: { id } })
    if (!servicio) throw new NotFoundException('Servicio no encontrado')
    if (userRol !== Rol.OWNER && currentClinicaId && servicio.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Servicio no encontrado')
    }
    return this.prisma.servicioPeluqueria.update({
      where: { id },
      data: { activo: false },
    })
  }

  // ── Citas de peluquería ──

  async listCitas(clinicaId: string, query: QueryCitaPeluqueriaDto, sedeId?: string | null) {
    const { page = '1', limit = '10', pacienteId, estado, fecha, servicioId } = query
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10))

    const where: any = { clinicaId }
    if (sedeId) {
      where.OR = [{ sedeId }, { sedeId: null }]
    }
    if (pacienteId) where.pacienteId = pacienteId
    if (estado) where.estado = estado
    if (fecha) where.fecha = fecha
    if (servicioId) where.servicioId = servicioId

    const [data, total] = await Promise.all([
      this.prisma.citaPeluqueria.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { fecha: 'desc' },
        include: {
          paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
          servicio: { select: { id: true, nombre: true, duracionMinutos: true, precioBase: true, precios: true } },
        },
      }),
      this.prisma.citaPeluqueria.count({ where }),
    ])

    return { data, meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } }
  }

  async findCita(id: string) {
    const cita = await this.prisma.citaPeluqueria.findUnique({
      where: { id },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        servicio: { select: { id: true, nombre: true, duracionMinutos: true, precioBase: true, precios: true } },
      },
    })
    if (!cita) throw new NotFoundException('Cita no encontrada')
    return cita
  }

  async createCita(clinicaId: string, dto: CreateCitaPeluqueriaDto, sedeId?: string | null) {
    return this.prisma.citaPeluqueria.create({
      data: {
        clinicaId,
        sedeId: sedeId ?? undefined,
        pacienteId: dto.pacienteId,
        servicioId: dto.servicioId,
        fecha: dto.fecha,
        hora: dto.hora,
        notas: dto.notas,
      },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        servicio: { select: { id: true, nombre: true, duracionMinutos: true, precioBase: true, precios: true } },
      },
    })
  }

  async updateCita(id: string, dto: UpdateCitaPeluqueriaDto) {
    const cita = await this.prisma.citaPeluqueria.findUnique({ where: { id } })
    if (!cita) throw new NotFoundException('Cita no encontrada')
    return this.prisma.citaPeluqueria.update({
      where: { id },
      data: dto,
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        servicio: { select: { id: true, nombre: true, duracionMinutos: true, precioBase: true, precios: true } },
      },
    })
  }

  async removeCita(id: string) {
    const cita = await this.prisma.citaPeluqueria.findUnique({ where: { id } })
    if (!cita) throw new NotFoundException('Cita no encontrada')
    return this.prisma.citaPeluqueria.update({
      where: { id },
      data: { estado: 'cancelada' },
    })
  }
}
