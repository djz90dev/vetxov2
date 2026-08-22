import { apiClient } from "@/lib/api-client"
import type { ServicioPeluqueriaAPI, PaginatedResponse } from "@/types/api"

export interface PeluqueriaFilters {
  page?: number
  limit?: number
  search?: string
  activo?: string
}

export const peluqueriaService = {
  list: (filters?: PeluqueriaFilters) =>
    apiClient.get<PaginatedResponse<ServicioPeluqueriaAPI>>("/peluqueria", { params: filters }),
  getById: (id: string) =>
    apiClient.get<ServicioPeluqueriaAPI>(`/peluqueria/${id}`),
  create: (data: Record<string, unknown>) =>
    apiClient.post<ServicioPeluqueriaAPI>("/peluqueria", data),
  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch<ServicioPeluqueriaAPI>(`/peluqueria/${id}`, data),
  delete: (id: string) =>
    apiClient.delete(`/peluqueria/${id}`),
}
