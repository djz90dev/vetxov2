import { apiClient } from "@/lib/api-client"
import type { CitaAPI, PaginatedResponse } from "@/types/api"

export interface AppointmentsFilters {
  page?: number
  limit?: number
  fechaInicio?: string
  fechaFin?: string
  estado?: string
  veterinarioId?: string
  activo?: string
}

export const appointmentsService = {
  list: (filters?: AppointmentsFilters) => {
    const { fechaInicio, fechaFin, ...rest } = filters ?? {}
    const params = {
      ...rest,
      ...(fechaInicio ? { fechaDesde: fechaInicio } : {}),
      ...(fechaFin ? { fechaHasta: fechaFin } : {}),
    }
    return apiClient.get<PaginatedResponse<CitaAPI>>("/appointments", { params })
  },

  getById: (id: string) => apiClient.get<CitaAPI>(`/appointments/${id}`),

  create: (data: Partial<CitaAPI>) =>
    apiClient.post<CitaAPI>("/appointments", data),

  update: (id: string, data: Partial<CitaAPI>) =>
    apiClient.patch<CitaAPI>(`/appointments/${id}`, data),

  delete: (id: string) => apiClient.delete(`/appointments/${id}`),
}
