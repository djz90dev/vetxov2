export type UserRol = "OWNER" | "ADMIN" | "VETERINARIO"

export interface User {
  id: string
  email: string
  nombre: string
  rol: UserRol
  clinicaId: string
  activo: boolean
  telefono?: string
  colegiatura?: string
  avatar?: string
  password?: string
  createdAt: string
  sedes?: UserSede[]
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  user: User
  planStatus?: string
  setupRequired?: boolean
}

export interface RefreshResponse {
  accessToken: string
  refreshToken: string
}

export interface ApiError {
  statusCode: number
  message: string | string[]
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface PacienteAPI {
  id: string
  clinicaId: string
  nombre: string
  especie: "perro" | "gato"
  raza: string
  sexo: "macho" | "hembra"
  fechaNacimiento: string
  peso: number
  color: string
  esterilizado: boolean
  dueno: string
  identificacion?: string
  telefono: string
  email: string
  direccion: string
  foto?: string
  activo: boolean
  createdAt: string
  updatedAt: string
  _count?: { citas: number; historiales: number }
}

export interface CitaAPI {
  id: string
  clinicaId: string
  pacienteId: string
  paciente: { nombre: string; dueno: string; telefono?: string }
  fecha: string
  hora: string
  motivo: string
  estado: "confirmada" | "pendiente" | "cerrada" | "cancelada"
  notas?: string
  veterinarioId?: string
  veterinario?: { id: string; nombre: string }
  activo: boolean
  createdAt: string
  updatedAt: string
}

export interface HistorialAPI {
  id: string
  clinicaId: string
  pacienteId: string
  pacienteNombre: string
  especie: string
  raza: string
  paciente: { id: string; nombre: string; dueno: string; telefono?: string; foto?: string }
  _count?: { visitas: number; tratamientos: number; prescripciones: number }
  visitas?: VisitaAPI[]
  tratamientos?: TratamientoAPI[]
  prescripciones?: PrescripcionAPI[]
  createdAt: string
}

export type TipoVisita = "VACUNACION" | "DESPARASITACION" | "REVISION" | "CONTROL" | "CIRUGIA" | "OTRO"

export interface VisitaAPI {
  id: string
  historialId: string
  tipo?: TipoVisita
  fecha: string
  motivo: string
  diagnostico: string
  precio?: number
  peso?: number
  hallazgos?: string
  notas: string
  veterinarioNombre: string
  createdAt: string
  tratamientos?: TratamientoAPI[]
  prescripciones?: PrescripcionAPI[]
  inmunizaciones?: InmunizacionAPI[]
}

export interface RecordatorioAPI {
  id: string
  clinicaId: string
  pacienteId: string
  visitaId: string | null
  tipo: "vacuna" | "desparasitacion" | "seguimiento"
  titulo: string
  fechaProgramada: string
  fechaCumplida: string | null
  estado: "pendiente" | "cumplido" | "vencido"
  notificado: boolean
  createdAt: string
  paciente: { id: string; nombre: string; dueno: string }
  visita: { id: string; motivo: string } | null
}

export interface NotificacionAPI {
  id: string
  clinicaId: string
  tipo: "recordatorio" | "stock_bajo" | "cita_proxima" | "hospitalizacion"
  titulo: string
  mensaje: string | null
  link: string | null
  leida: boolean
  createdAt: string
}

export interface TratamientoAPI {
  id: string
  historialId: string
  visitaId?: string
  medicamentoId: string
  medicamentoNombre: string
  medicamento?: { id: string; nombre: string; presentacion?: string }
  dosis: string
  frecuencia: string
  duracion: string
  via?: string
  notas?: string
  inicio: string
  fin?: string
  estado: string
}

export interface PrescripcionAPI {
  id: string
  historialId: string
  visitaId?: string
  pacienteNombre: string
  dueno: string
  especie: string
  raza: string
  fecha: string
  medicamentos: Array<{
    medicamento: string
    dosis: string
    frecuencia: string
    via: string
    duracion: string
  }>
  indicaciones?: string
  veterinarioNombre: string
  vigencia?: string
  createdAt: string
}

export type TipoInmunizacion = "VACUNA" | "DESPARASITACION"

export interface InmunizacionAPI {
  id: string
  clinicaId: string
  pacienteId: string
  visitaId?: string
  tipo: TipoInmunizacion
  producto: string
  fechaAplicacion: string
  dosis?: string
  lote?: string
  fabricante?: string
  veterinarioNombre: string
  proximaDosis?: string
  notas?: string
  createdAt: string
  visita?: {
    id: string
    motivo: string
    fecha?: string
  }
  paciente?: {
    id: string
    nombre: string
    especie: string
    raza: string
    dueno: string
  }
}

export interface MedicamentoAPI {
  id: string
  clinicaId: string
  nombre: string
  laboratorio: string
  stock: number
  stockMinimo: number
  precio: number
  expiracion: string
  descripcion: string
  presentacion: string
  activo: boolean
  createdAt: string
  updatedAt: string
}

export interface DashboardStats {
  totalPacientes: number
  pacientesEsteMes: number
  citasHoy: number
  citasPendientesHoy: number
  citasSemana: number
  citasMes: number
  totalHistoriales: number
  stockBajo: number
  totalUsuarios: number
  ingresosHoy: number
  ingresosSemana: number
  ingresosMes: number
}

export interface Plan {
  id: string
  nombre: string
  descripcion: string
  maxPacientes: number | null
  maxUsuarios: number | null
  maxStorageMb: number | null
  features: Record<string, boolean>
  precioMensual: number
  precioAnual: number
  activo: boolean
  createdAt: string
}

export interface SubscriptionCurrent {
  plan: Plan
  planStatus: "active" | "cancelled" | "expired" | "past_due"
  billingPeriod: "monthly" | "annual"
}

export interface UsageResource {
  current: number
  limit: number | null
  percentage: number
}

export interface UsageResponse {
  pacientes: UsageResource
  usuarios: UsageResource
  medicamentos: { current: number }
}

export interface DietaAPI {
  id: string
  clinicaId: string
  pacienteId?: string | null
  nombre: string
  tipo: string
  pesoActual: number | null
  pesoIdeal: number | null
  caloriasDiarias: number | null
  proteinasG: number | null
  grasasG: number | null
  carbohidratosG: number | null
  frecuencia: string | null
  alimentoRecomendado: string | null
  notas: string | null
  fechaInicio: string
  fechaFin: string | null
  fechaProximaEvaluacion: string | null
  esPlantilla: boolean
  activo: boolean
  paciente?: {
    id: string
    nombre: string
    especie: string
    raza: string
    dueno: string
  } | null
}

export interface ServicioPeluqueriaAPI {
  id: string
  clinicaId: string
  nombre: string
  descripcion: string | null
  duracionMinutos: number | null
  precioBase: number
  precios: Record<string, number> | null
  activo: boolean
  createdAt: string
  updatedAt: string
}

export interface CitaPeluqueriaAPI {
  id: string
  clinicaId: string
  pacienteId: string
  servicioId: string
  fecha: string
  hora: string
  estado: "pendiente" | "confirmada" | "completada" | "cancelada"
  notas: string | null
  createdAt: string
  updatedAt: string
  paciente?: {
    id: string
    nombre: string
    especie: string
    raza: string
    dueno: string
  }
  servicio?: {
    id: string
    nombre: string
    duracionMinutos: number | null
    precioBase: number
    precios: Record<string, number> | null
  }
}

export type EstadoHospitalizacion = "activa" | "dada_de_alta" | "trasladada"

export type KardexTipo = "medicamento" | "procedimiento" | "observacion" | "constante_vital"

export interface ConstanteVital {
  temperatura: number
  frecuenciaCardiaca: number
  frecuenciaRespiratoria: number
  peso?: number
  saturacionO2?: number
}

export interface KardexItemAPI {
  id: string
  hospitalizacionId: string
  tipo: KardexTipo
  descripcion: string
  dosis?: string
  via?: string
  frecuencia?: string
  administradoPor?: string
  constanteVital?: ConstanteVital
  aplicadoEn: string
  observaciones?: string
  programadoPara?: string
  completado: boolean
  skipped: boolean
  createdAt: string
}

export interface HospitalizacionAPI {
  id: string
  clinicaId: string
  pacienteId: string
  historialId?: string
  veterinarioId?: string
  ingreso: string
  egreso?: string
  motivo: string
  diagnostico?: string
  estado: EstadoHospitalizacion
  jaula?: string
  notas?: string
  createdAt: string
  paciente?: {
    id: string
    nombre: string
    especie: string
    raza: string
    dueno: string
  }
  veterinario?: {
    id: string
    nombre: string
  }
  kardex?: KardexItemAPI[]
  _count?: { kardex: number }
}

export interface AuditLog {
  id: string
  clinicaId: string
  usuarioId: string
  usuarioNombre: string
  accion: string
  entidad: string
  entidadId: string
  entidadNombre: string | null
  detalles: Record<string, unknown> | null
  createdAt: string
}

export interface Sede {
  id: string
  clinicaId: string
  nombre: string
  direccion: string | null
  telefono: string | null
  horario: Record<string, unknown> | null
  activo: boolean
  createdAt: string
  _count?: {
    usuarios: number
    citas: number
    historiales: number
    stockSedes: number
  }
}

export interface UserSede {
  sedeId: string
  nombre: string
  direccion: string | null
  rol: string | null
  activo?: boolean
}

export interface StockSedeEntry {
  id: string
  medicamentoId: string
  sedeId: string
  cantidad: number
  stockMinimo: number
  medicamento: {
    id: string
    nombre: string
    laboratorio: string
    presentacion: string
    precio: number
    activo: boolean
  }
}

export interface MovimientoStock {
  id: string
  medicamentoId: string
  sedeOrigenId: string
  sedeDestinoId: string
  cantidad: number
  motivo: string | null
  usuarioId: string | null
  createdAt: string
  medicamento: { id: string; nombre: string; presentacion?: string }
  sedeOrigen: { id: string; nombre: string }
  sedeDestino: { id: string; nombre: string }
  usuario?: { id: string; nombre: string } | null
}
