export type PluginCategoria = 'herramientas' | 'especialidades' | 'gestion'

export type PluginStatus = 'activo' | 'proximamente'

export interface PluginDefinition {
  key: string
  nombre: string
  descripcion: string
  icono: string
  planMinimo: 'free' | 'pro' | 'stellar' | 'enterprise'
  categoria: PluginCategoria
  status: PluginStatus
  href?: string
}

export const PLUGINS_DISPONIBLES: PluginDefinition[] = [
  {
    key: 'herramientas',
    nombre: 'Calculadoras Clínicas',
    descripcion: 'Dosis, fluidoterapia, RER/MER, anestesia, CRI, transfusión, fecha de parto, corticoides',
    icono: 'Wrench',
    planMinimo: 'free',
    categoria: 'herramientas',
    status: 'activo',
    href: '/calculadoras',
  },
  {
    key: 'dietas',
    nombre: 'Dietas Nutricionales',
    descripcion: 'Planes alimenticios personalizados para cada paciente',
    icono: 'Apple',
    planMinimo: 'pro',
    categoria: 'especialidades',
    status: 'activo',
    href: '/dietas',
  },
  {
    key: 'peluqueria',
    nombre: 'Peluquería / Spa',
    descripcion: 'Agenda y gestión de servicios de estética canina y felina',
    icono: 'Scissors',
    planMinimo: 'pro',
    categoria: 'especialidades',
    status: 'activo',
    href: '/peluqueria',
  },
  {
    key: 'guarderia',
    nombre: 'Guardería',
    descripcion: 'Check-in/out, horarios y cuidados de mascotas en estancia',
    icono: 'Home',
    planMinimo: 'stellar',
    categoria: 'especialidades',
    status: 'proximamente',
  },
  {
    key: 'odontogramas',
    nombre: 'Odontogramas',
    descripcion: 'Diagrama dental interactivo para registrar procedimientos',
    icono: 'Tooth',
    planMinimo: 'pro',
    categoria: 'especialidades',
    status: 'proximamente',
  },
  {
    key: 'videoconsulta',
    nombre: 'Videoconsulta',
    descripcion: 'Consultas virtuales con videollamada integrada',
    icono: 'Video',
    planMinimo: 'stellar',
    categoria: 'especialidades',
    status: 'proximamente',
  },
  {
    key: 'seguros',
    nombre: 'Mutuas / Seguros',
    descripcion: 'Gestión de reclamaciones y convenios con aseguradoras',
    icono: 'Shield',
    planMinimo: 'stellar',
    categoria: 'gestion',
    status: 'proximamente',
  },
  {
    key: 'hospitalizacion',
    nombre: 'Hospitalización / Kardex',
    descripcion: 'Gestión de pacientes hospitalizados con registro de constantes vitales, administración de medicamentos y timeline clínico',
    icono: 'Activity',
    planMinimo: 'pro',
    categoria: 'especialidades',
    status: 'activo',
  },
  {
    key: 'citas_online',
    nombre: 'Citas Online',
    descripcion: 'Link público para que tus pacientes agenden citas sin registro',
    icono: 'CalendarCheck',
    planMinimo: 'pro',
    categoria: 'gestion',
    status: 'activo',
    href: '/configuraciones',
  },
  {
    key: 'recordatorios_whatsapp',
    nombre: 'Recordatorios WhatsApp',
    descripcion: 'Enlaces directos a WhatsApp con mensajes predefinidos para recordar citas, vacunas y más',
    icono: 'MessageCircle',
    planMinimo: 'free',
    categoria: 'gestion',
    status: 'activo',
    href: '/configuraciones',
  },
]

export const PLUGIN_KEYS = PLUGINS_DISPONIBLES.map(p => p.key)

export function pluginIcon(key: string): string {
  const p = PLUGINS_DISPONIBLES.find(x => x.key === key)
  return p?.icono ?? 'Puzzle'
}

export function pluginNombre(key: string): string {
  const p = PLUGINS_DISPONIBLES.find(x => x.key === key)
  return p?.nombre ?? key
}
