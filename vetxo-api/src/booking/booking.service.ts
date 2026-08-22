import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'
import { CreateBookingCitaDto } from './dto/create-booking-cita.dto'

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'] as const

function generarSlug(nombre: string): string {
  const base = nombre
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const suffix = Math.random().toString(36).substring(2, 5)
  return `${base}-${suffix}`
}

function generarSlots(inicio: string, fin: string, duracionMin: number): string[] {
  const [hI, mI] = inicio.split(':').map(Number)
  const [hF, mF] = fin.split(':').map(Number)
  const inicioMin = hI * 60 + mI
  const finMin = hF * 60 + mF
  const slots: string[] = []
  for (let m = inicioMin; m + duracionMin <= finMin; m += duracionMin) {
    const h = Math.floor(m / 60)
    const min = m % 60
    slots.push(`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`)
  }
  return slots
}

@Injectable()
export class BookingService {
  constructor(private prisma: PrismaService) {}

  private async checkPluginActivo(clinicaId: string, config: any) {
    const activos: string[] = config?.pluginsActivos ?? []
    if (!activos.includes('citas_online')) {
      throw new NotFoundException('Plugin Citas Online no está activo')
    }
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      select: { plan: { select: { features: true } } },
    })
    const planFeatures = clinica?.plan?.features as Record<string, boolean> | undefined
    if (!planFeatures?.['citas_online']) {
      throw new NotFoundException('Citas Online no disponible en tu plan')
    }
  }

  async getClinicaBySlug(slug: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { slug },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    await this.checkPluginActivo(clinica.id, clinica.configuracion)
    const cfg = clinica.configuracion
    const booking = (cfg?.booking ?? {}) as any
    return {
      nombre: cfg?.nombreClinica ?? clinica.nombre,
      direccion: cfg?.direccion ?? '',
      telefono: cfg?.telefono ?? '',
      horario: cfg?.horario ?? {},
      booking: {
        activo: booking.activo ?? false,
        duracionMinutos: cfg?.promedioTiempoPorPaciente ?? 30,
        autoConfirmar: booking.autoConfirmar ?? true,
      },
    }
  }

  async getSlots(slug: string, fecha: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { slug },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    await this.checkPluginActivo(clinica.id, clinica.configuracion)
    const cfg = clinica.configuracion
    if (!cfg) throw new NotFoundException('Configuración no encontrada')

    const booking = (cfg.booking ?? {}) as any
    if (!booking.activo) return { fecha, duracionMinutos: cfg.promedioTiempoPorPaciente ?? 30, slots: [], horario: null }

    const duracion = cfg.promedioTiempoPorPaciente ?? 30
    const [y, m, d] = fecha.split('-').map(Number)
    const dia = DIAS_SEMANA[new Date(y, m - 1, d).getDay()]
    const horario = (cfg.horario as any)?.[dia]

    if (!horario?.activo) return { fecha, duracionMinutos: duracion, slots: [], horario: null }

    const todosLosSlots = generarSlots(horario.inicio, horario.fin, duracion)

    const inicio = new Date(fecha + 'T00:00:00.000Z')
    const fin = new Date(inicio.getTime() + 86400000)
    const citasExistentes = await this.prisma.cita.findMany({
      where: {
        clinicaId: clinica.id,
        fecha: { gte: inicio, lt: fin },
        activo: true,
      },
      select: { hora: true },
    })
    const ocupados = new Set(citasExistentes.map(c => c.hora))

    const slots = todosLosSlots.filter(s => !ocupados.has(s))

    return { fecha, duracionMinutos: duracion, slots, horario: { inicio: horario.inicio, fin: horario.fin } }
  }

  async buscarDueno(slug: string, telefono: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { slug },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    await this.checkPluginActivo(clinica.id, clinica.configuracion)

    const pacientes = await this.prisma.paciente.findMany({
      where: { clinicaId: clinica.id, telefono, activo: true },
      select: { id: true, nombre: true, especie: true, raza: true, dueno: true },
    })

    if (pacientes.length === 0) {
      return { encontrado: false, dueno: null, telefono, pacientes: [] }
    }

    return { encontrado: true, dueno: pacientes[0].dueno ?? null, telefono, pacientes }
  }

  async crearCita(dto: CreateBookingCitaDto) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { slug: dto.slug },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    await this.checkPluginActivo(clinica.id, clinica.configuracion)

    const cfg = clinica.configuracion
    const booking = (cfg?.booking ?? {}) as any
    if (!booking.activo) throw new BadRequestException('Booking público no está activo')

    const duracion = cfg?.promedioTiempoPorPaciente ?? 30

    const [y, m, d] = dto.fecha.split('-').map(Number)
    const dia = DIAS_SEMANA[new Date(y, m - 1, d).getDay()]
    const horario = (cfg?.horario as any)?.[dia]
    if (!horario?.activo) throw new BadRequestException('La clínica no atiende este día')

    const todosLosSlots = generarSlots(horario.inicio, horario.fin, duracion)
    if (!todosLosSlots.includes(dto.hora)) throw new BadRequestException('Horario no disponible')

    const inicio = new Date(dto.fecha + 'T00:00:00.000Z')
    const fin = new Date(inicio.getTime() + 86400000)

    const estado = booking.autoConfirmar ? 'confirmada' : 'pendiente'

    let paciente: { id: string; nombre: string; especie: string; raza: string }
    let cita: { id: string; fecha: Date; hora: string; motivo: string; estado: string; paciente: { nombre: string; especie: string; raza: string } }

    try {
      const resultado = await this.prisma.$transaction(async (tx) => {
        const citaExistente = await tx.cita.findFirst({
          where: {
            clinicaId: clinica.id,
            fecha: { gte: inicio, lt: fin },
            hora: dto.hora,
            activo: true,
          },
        })
        if (citaExistente) throw new ConflictException('Este horario ya está ocupado')

        const citaDelDia = await tx.cita.findFirst({
          where: {
            clinicaId: clinica.id,
            fecha: { gte: inicio, lt: fin },
            activo: true,
            paciente: { telefono: dto.telefono },
          },
        })
        if (citaDelDia) throw new BadRequestException('Ya tienes una cita agendada para este día')

        let p = await tx.paciente.findFirst({
          where: { clinicaId: clinica.id, telefono: dto.telefono, nombre: dto.pacienteNombre, activo: true },
        })

        let isNewPatient = false
        if (!p) {
          p = await tx.paciente.create({
            data: {
              clinicaId: clinica.id,
              nombre: dto.pacienteNombre,
              especie: dto.especie ?? 'otro',
              raza: dto.raza ?? '',
              sexo: 'M',
              dueno: dto.dueno,
              telefono: dto.telefono,
              activo: true,
            },
          })
          isNewPatient = true
        }

        if (isNewPatient) {
          await tx.historial.create({
            data: {
              clinicaId: clinica.id,
              pacienteId: p.id,
              pacienteNombre: p.nombre,
              especie: p.especie,
              raza: p.raza,
            },
          })
        }

        const c = await tx.cita.create({
          data: {
            clinicaId: clinica.id,
            pacienteId: p.id,
            pacienteNombre: p.nombre,
            dueno: dto.dueno,
            fecha: inicio,
            hora: dto.hora,
            motivo: dto.motivo,
            estado,
            activo: true,
          },
          include: {
            paciente: { select: { nombre: true, especie: true, raza: true } },
          },
        })

        return { paciente: p, cita: c }
      })

      paciente = resultado.paciente
      cita = resultado.cita
    } catch (err) {
      if (err instanceof ConflictException || err instanceof BadRequestException) throw err
      const isP2002 = typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'P2002'
      if (isP2002) {
        throw new ConflictException('Este horario ya está ocupado')
      }
      throw err
    }

    return {
      id: cita.id,
      fecha: dto.fecha,
      hora: cita.hora,
      paciente: cita.paciente,
      dueno: dto.dueno,
      motivo: cita.motivo,
      estado: cita.estado,
      clinica: { nombre: cfg?.nombreClinica ?? clinica.nombre, direccion: cfg?.direccion ?? '', telefono: cfg?.telefono ?? '' },
    }
  }

  async getConfig(slug: string) {
    const clinica = await this.prisma.clinica.findUnique({
      where: { slug },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')

    const booking = (clinica.configuracion?.booking ?? {}) as any

    const citasBooking = await this.prisma.cita.count({
      where: { clinicaId: clinica.id, activo: true, estado: { in: ['pendiente', 'confirmada'] } },
    })

    return {
      slug: clinica.slug,
      link: `${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/booking/${clinica.slug}`,
      activo: booking.activo ?? false,
      duracionMinutos: clinica.configuracion?.promedioTiempoPorPaciente ?? 30,
      autoConfirmar: booking.autoConfirmar ?? true,
      totalCitas: citasBooking,
    }
  }

  async updateConfig(clinicaId: string, dto: { activo?: boolean; autoConfirmar?: boolean }) {
    const cfg = await this.prisma.configuracion.findUnique({ where: { clinicaId } })
    if (!cfg) throw new NotFoundException('Configuración no encontrada')

    const booking = { ...((cfg.booking ?? {}) as any), ...dto }

    return this.prisma.configuracion.update({
      where: { clinicaId },
      data: { booking },
    })
  }

  private async getNombreDisplay(clinicaId: string): Promise<string> {
    const clinica = await this.prisma.clinica.findUnique({
      where: { id: clinicaId },
      include: { configuracion: true },
    })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    return clinica.configuracion?.nombreClinica || clinica.nombre
  }

  async regenerarSlug(clinicaId: string) {
    const nombre = await this.getNombreDisplay(clinicaId)

    let slug = generarSlug(nombre)
    let exists = await this.prisma.clinica.findUnique({ where: { slug } })
    while (exists) {
      slug = generarSlug(nombre)
      exists = await this.prisma.clinica.findUnique({ where: { slug } })
    }

    return this.prisma.clinica.update({ where: { id: clinicaId }, data: { slug }, select: { slug: true } })
  }

  async ensureSlug(clinicaId: string) {
    const clinica = await this.prisma.clinica.findUnique({ where: { id: clinicaId } })
    if (!clinica) throw new NotFoundException('Clínica no encontrada')
    if (clinica.slug) return clinica.slug

    const nombre = await this.getNombreDisplay(clinicaId)
    let slug = generarSlug(nombre)
    let exists = await this.prisma.clinica.findUnique({ where: { slug } })
    while (exists) {
      slug = generarSlug(nombre)
      exists = await this.prisma.clinica.findUnique({ where: { slug } })
    }

    await this.prisma.clinica.update({ where: { id: clinicaId }, data: { slug } })
    return slug
  }
}
