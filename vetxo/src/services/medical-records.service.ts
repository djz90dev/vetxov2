import { apiClient } from "@/lib/api-client"
import type {
  HistorialAPI,
  VisitaAPI,
  TratamientoAPI,
  PrescripcionAPI,
  PaginatedResponse,
} from "@/types/api"

export interface HistorialFilters {
  page?: number
  limit?: number
  search?: string
  pacienteId?: string
}

export const medicalRecordsService = {
  // Historiales
  listHistoriales: (filters?: HistorialFilters) =>
    apiClient.get<PaginatedResponse<HistorialAPI>>("/medical-records", {
      params: filters,
    }),

  createHistorial: (data: { pacienteId: string }) =>
    apiClient.post<HistorialAPI>("/medical-records", data),

  getHistorial: (id: string) =>
    apiClient.get<HistorialAPI>(`/medical-records/${id}`),

  updateHistorial: (id: string, data: { pacienteNombre?: string; especie?: string; raza?: string }) =>
    apiClient.patch<HistorialAPI>(`/medical-records/${id}`, data),

  deleteHistorial: (id: string) =>
    apiClient.delete(`/medical-records/${id}`),

  // Visitas
  createVisita: (historialId: string, data: Partial<VisitaAPI>) =>
    apiClient.post<VisitaAPI>(
      `/medical-records/${historialId}/visits`,
      data
    ),

  updateVisita: (historialId: string, visitaId: string, data: Partial<VisitaAPI>) =>
    apiClient.patch<VisitaAPI>(
      `/medical-records/${historialId}/visits/${visitaId}`,
      data
    ),

  deleteVisita: (historialId: string, visitaId: string) =>
    apiClient.delete(`/medical-records/${historialId}/visits/${visitaId}`),

  // Tratamientos
  listTratamientos: (historialId: string, visitaId?: string) => {
    const params: Record<string, string> = {}
    if (visitaId) params.visitaId = visitaId
    return apiClient.get<TratamientoAPI[]>(
      `/medical-records/${historialId}/treatments`,
      { params }
    )
  },

  createTratamiento: (historialId: string, data: Partial<TratamientoAPI>) =>
    apiClient.post<TratamientoAPI>(
      `/medical-records/${historialId}/treatments`,
      data
    ),

  updateTratamiento: (
    historialId: string,
    tratamientoId: string,
    data: Partial<TratamientoAPI>
  ) =>
    apiClient.patch<TratamientoAPI>(
      `/medical-records/${historialId}/treatments/${tratamientoId}`,
      data
    ),

  deleteTratamiento: (historialId: string, tratamientoId: string) =>
    apiClient.delete(
      `/medical-records/${historialId}/treatments/${tratamientoId}`
    ),

  // Prescripciones
  listPrescripciones: (historialId: string, visitaId?: string) => {
    const params: Record<string, string> = {}
    if (visitaId) params.visitaId = visitaId
    return apiClient.get<PrescripcionAPI[]>(
      `/medical-records/${historialId}/prescriptions`,
      { params }
    )
  },

  getPrescripcion: (historialId: string, prescripcionId: string) =>
    apiClient.get<PrescripcionAPI>(
      `/medical-records/${historialId}/prescriptions/${prescripcionId}`
    ),

  createPrescripcion: (historialId: string, data: Partial<PrescripcionAPI>) =>
    apiClient.post<PrescripcionAPI>(
      `/medical-records/${historialId}/prescriptions`,
      data
    ),

  updatePrescripcion: (
    historialId: string,
    prescripcionId: string,
    data: Partial<PrescripcionAPI>
  ) =>
    apiClient.patch<PrescripcionAPI>(
      `/medical-records/${historialId}/prescriptions/${prescripcionId}`,
      data
    ),

  deletePrescripcion: (historialId: string, prescripcionId: string) =>
    apiClient.delete(
      `/medical-records/${historialId}/prescriptions/${prescripcionId}`
    ),
}
