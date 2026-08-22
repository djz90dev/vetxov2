import { apiClient } from "@/lib/api-client"

export interface ClinicaPublicInfo {
  nombre: string
  direccion: string
  telefono: string
  horario: Record<string, { inicio: string; fin: string; activo: boolean }>
  booking: { activo: boolean; duracionMinutos: number; autoConfirmar: boolean }
}

export interface SlotsResponse {
  fecha: string
  duracionMinutos: number
  slots: string[]
  horario: { inicio: string; fin: string } | null
}

export interface DuenoResponse {
  encontrado: boolean
  dueno: string | null
  telefono: string
  pacientes: Array<{ id: string; nombre: string; especie: string; raza: string }>
}

export interface CitaBookingResponse {
  id: string
  fecha: string
  hora: string
  paciente: { nombre: string; especie: string; raza: string }
  dueno: string
  motivo: string
  estado: string
  clinica: { nombre: string; direccion: string; telefono: string }
}

export interface BookingConfigResponse {
  slug: string
  link: string
  activo: boolean
  duracionMinutos: number
  autoConfirmar: boolean
  totalCitas: number
}

export const bookingService = {
  getClinica: (slug: string) =>
    apiClient.get<ClinicaPublicInfo>(`/public/clinicas/${slug}`),

  getSlots: (slug: string, fecha: string) =>
    apiClient.get<SlotsResponse>(`/public/clinicas/${slug}/slots`, { params: { fecha } }),

  buscarDueno: (slug: string, telefono: string) =>
    apiClient.get<DuenoResponse>(`/public/clinicas/${slug}/dueno`, { params: { telefono } }),

  crearCita: (data: {
    slug: string
    fecha: string
    hora: string
    telefono: string
    dueno: string
    pacienteNombre: string
    especie?: string
    raza?: string
    motivo: string
  }) => apiClient.post<CitaBookingResponse>("/public/citas", data),

  getConfig: () =>
    apiClient.get<BookingConfigResponse>("/booking-admin/config"),

  updateConfig: (data: { activo?: boolean; autoConfirmar?: boolean }) =>
    apiClient.patch("/booking-admin/config", data),

  regenerarSlug: () =>
    apiClient.post<{ slug: string }>("/booking-admin/regenerar-slug"),
}
