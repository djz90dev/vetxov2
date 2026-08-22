import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'
import { CreateDietaDto } from './dto/create-dieta.dto'
import { UpdateDietaDto } from './dto/update-dieta.dto'
import { QueryDietaDto } from './dto/query-dieta.dto'
import { Rol } from '@prisma/client'

@Injectable()
export class DietasService {
  constructor(private prisma: PrismaService) {}

  async findAll(clinicaId: string, query: QueryDietaDto, userRol?: Rol, sedeId?: string | null) {
    const { search, pacienteId, tipo, esPlantilla, incluirInactivos, page = '1', limit = '10' } = query
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10))

    const where: any = {}

    if (incluirInactivos !== 'true') {
      where.activo = true
    }

    if (esPlantilla !== undefined) {
      where.esPlantilla = esPlantilla === 'true'
    }

    if (userRol === Rol.OWNER) {
      if (query.pacienteId) where.pacienteId = query.pacienteId
    } else {
      where.clinicaId = clinicaId
    }
    if (sedeId) {
      where.AND = where.AND || []
      where.AND.push({ OR: [{ sedeId }, { sedeId: null }] })
    }

    if (pacienteId) where.pacienteId = pacienteId
    if (tipo) where.tipo = tipo

    if (search) {
      where.AND = where.AND || []
      where.AND.push({
        OR: [
          { nombre: { contains: search, mode: 'insensitive' } },
          { tipo: { contains: search, mode: 'insensitive' } },
        ],
      })
    }

    const [data, total] = await Promise.all([
      this.prisma.dieta.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
        },
      }),
      this.prisma.dieta.count({ where }),
    ])

    return { data, meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } }
  }

  async findOne(id: string) {
    const dieta = await this.prisma.dieta.findUnique({
      where: { id },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
      },
    })
    if (!dieta) throw new NotFoundException('Dieta no encontrada')
    return dieta
  }

  async create(clinicaId: string, dto: CreateDietaDto, sedeId?: string | null) {
    const { pacienteId, ...data } = dto
    return this.prisma.dieta.create({
      data: { ...data, clinicaId, sedeId: sedeId ?? undefined, pacienteId: pacienteId ?? null },
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
      },
    })
  }

  async update(id: string, dto: UpdateDietaDto, currentClinicaId?: string, userRol?: Rol) {
    const dieta = await this.prisma.dieta.findUnique({ where: { id } })
    if (!dieta) throw new NotFoundException('Dieta no encontrada')
    if (userRol !== Rol.OWNER && currentClinicaId && dieta.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Dieta no encontrada')
    }
    return this.prisma.dieta.update({
      where: { id },
      data: dto,
      include: {
        paciente: { select: { id: true, nombre: true, especie: true, raza: true, dueno: true } },
      },
    })
  }

  async remove(id: string, currentClinicaId?: string, userRol?: Rol) {
    const dieta = await this.prisma.dieta.findUnique({ where: { id } })
    if (!dieta) throw new NotFoundException('Dieta no encontrada')
    if (userRol !== Rol.OWNER && currentClinicaId && dieta.clinicaId !== currentClinicaId) {
      throw new NotFoundException('Dieta no encontrada')
    }
    return this.prisma.dieta.update({
      where: { id },
      data: { activo: false },
    })
  }
}
