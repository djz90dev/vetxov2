import { apiClient } from "@/lib/api-client"
import type { CitaPeluqueriaAPI, PaginatedResponse } from "@/types/api"

export interface CitasPeluqueriaFilters {
  page?: number
  limit?: number
  pacienteId?: string
  servicioId?: string
  estado?: string
  fecha?: string
}

export const citasPeluqueriaService = {
  list: (filters?: CitasPeluqueriaFilters) =>
    apiClient.get<PaginatedResponse<CitaPeluqueriaAPI>>("/peluqueria/citas", { params: filters }),

  getById: (id: string) =>
    apiClient.get<CitaPeluqueriaAPI>(`/peluqueria/citas/${id}`),

  create: (data: Record<string, unknown>) =>
    apiClient.post<CitaPeluqueriaAPI>("/peluqueria/citas", data),

  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch<CitaPeluqueriaAPI>(`/peluqueria/citas/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/peluqueria/citas/${id}`),
}
