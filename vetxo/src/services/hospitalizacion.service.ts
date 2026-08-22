import { apiClient } from "@/lib/api-client"
import type { HospitalizacionAPI, KardexItemAPI, PaginatedResponse } from "@/types/api"

export interface HospitalizacionFilters {
  estado?: string
  pacienteId?: string
  veterinarioId?: string
  jaula?: string
  search?: string
  fechaDesde?: string
  fechaHasta?: string
  page?: number
  limit?: number
}

export interface OcupacionJaulasResponse {
  ocupadas: number
  activas: number
  sinJaula: number
  jaulas: Array<{
    id: string
    jaula: string
    ingreso: string
    paciente: { id: string; nombre: string; especie: string; raza: string }
    motivo: string
  }>
  sinJaulaPacientes: Array<{
    id: string
    jaula: string | null
    ingreso: string
    paciente: { id: string; nombre: string; especie: string; raza: string }
    motivo: string
  }>
}

export const hospitalizacionService = {
  list: (filters?: HospitalizacionFilters) =>
    apiClient.get<PaginatedResponse<HospitalizacionAPI>>("/hospitalizaciones", {
      params: filters,
    }),

  listActivas: () =>
    apiClient.get<HospitalizacionAPI[]>("/hospitalizaciones/activas"),

  getById: (id: string) =>
    apiClient.get<HospitalizacionAPI>(`/hospitalizaciones/${id}`),

  create: (data: {
    pacienteId: string
    ingreso: string
    motivo: string
    diagnostico?: string
    jaula?: string
    notas?: string
    veterinarioId?: string
  }) => apiClient.post<HospitalizacionAPI>("/hospitalizaciones", data),

  update: (id: string, data: Partial<{
    motivo: string
    diagnostico: string
    jaula: string
    notas: string
    veterinarioId: string
  }>) => apiClient.patch<HospitalizacionAPI>(`/hospitalizaciones/${id}`, data),

  egreso: (id: string) =>
    apiClient.post<HospitalizacionAPI>(`/hospitalizaciones/${id}/egreso`),

  registrarConstantes: (id: string, data: {
    temperatura: number
    frecuenciaCardiaca: number
    frecuenciaRespiratoria: number
    peso?: number
    saturacionO2?: number
    observaciones?: string
    aplicadoEn?: string
  }) => apiClient.post<KardexItemAPI>(`/hospitalizaciones/${id}/constantes`, data),

  administrarMedicamento: (id: string, data: {
    descripcion: string
    dosis: string
    via: string
    frecuencia?: string
    administradoPor: string
    aplicadoEn?: string
    completado?: boolean
    observaciones?: string
  }) => apiClient.post<KardexItemAPI>(`/hospitalizaciones/${id}/medicamento`, data),

  scheduleMedicacion: (id: string, data: {
    medicamentoNombre: string
    dosis: string
    via: string
    frecuencia: string
    inicio: string
    duracionDias: number
    administradoPor?: string
  }) => apiClient.post<KardexItemAPI[]>(`/hospitalizaciones/${id}/schedule`, data),

  agregarObservacion: (id: string, data: {
    descripcion: string
    administradoPor?: string
    aplicadoEn?: string
  }) => apiClient.post<KardexItemAPI>(`/hospitalizaciones/${id}/observaciones`, data),

  updateKardexItem: (hospitalizacionId: string, kardexId: string, data: {
    completado?: boolean
    skipped?: boolean
    observaciones?: string
  }) => apiClient.patch<KardexItemAPI>(
    `/hospitalizaciones/${hospitalizacionId}/kardex/${kardexId}`,
    data,
  ),

  getOcupacionJaulas: () =>
    apiClient.get<OcupacionJaulasResponse>("/hospitalizaciones/jaulas"),
}
