export interface Paciente {
  id: string
  nombre: string
  especie: "perro" | "gato"
  raza: string
  sexo: "macho" | "hembra"
  fechaNacimiento: string
  peso: number
  color: string
  dueno: string
  telefono: string
  email: string
  direccion: string
  foto?: string
  createdAt: string
}

export interface Cita {
  id: string
  pacienteId: string
  pacienteNombre: string
  dueno: string
  fecha: string
  hora: string
  motivo: string
  estado: "confirmada" | "pendiente" | "cerrada" | "cancelada"
  notas?: string
  createdAt: string
}

export interface Historial {
  id: string
  pacienteId: string
  pacienteNombre: string
  especie: string
  raza: string
  visitas: Visita[]
  createdAt: string
}

export interface Visita {
  id: string
  fecha: string
  motivo: string
  diagnostico: string
  notas: string
  veterinario: string
}

export interface Tratamiento {
  id: string
  historialId: string
  medicamentoId: string
  medicamentoNombre: string
  dosis: string
  frecuencia: string
  duracion: string
  via: string
  notas: string
  inicio: string
  fin?: string
}

export interface Prescripcion {
  id: string
  historialId: string
  tratamientoId: string
  pacienteNombre: string
  dueno: string
  especie: string
  raza: string
  fecha: string
  medicamento: string
  dosis: string
  frecuencia: string
  duracion: string
  via: string
  indicaciones: string
  veterinario: string
  vigencia: string
}

export interface Medicamento {
  id: string
  nombre: string
  laboratorio: string
  stock: number
  stockMinimo: number
  precio: number
  expiracion: string
  descripcion: string
  presentacion: string
}

export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: "veterinario" | "admin"
  avatar?: string
  telefono: string
  colegiatura?: string
  activo: boolean
  ultimoAcceso: string
  createdAt: string
}

export interface Configuracion {
  horario: {
    [key: string]: { inicio: string; fin: string; activo: boolean }
  }
  notificaciones: {
    recordatorioCitas: boolean
    nuevoPaciente: boolean
    stockBajo: boolean
  }
  tema: "light" | "dark" | "system"
  nombreClinica: string
  direccion: string
  telefono: string
  email: string
  rif?: string
  website?: string
  logo?: string
  promedioTiempoPorPaciente: number
  recordatoriosWhatsapp: Record<string, { activo: boolean; plantilla: string }>
}
