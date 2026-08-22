import { apiClient } from "@/lib/api-client"
import type { DietaAPI, PaginatedResponse } from "@/types/api"

export interface DietasFilters {
  page?: number
  limit?: number
  search?: string
  pacienteId?: string
  tipo?: string
  esPlantilla?: string
  incluirInactivos?: string
}

export const dietasService = {
  list: (filters?: DietasFilters) =>
    apiClient.get<PaginatedResponse<DietaAPI>>("/dietas", { params: filters }),
  getById: (id: string) =>
    apiClient.get<DietaAPI>(`/dietas/${id}`),
  create: (data: Record<string, unknown>) =>
    apiClient.post<DietaAPI>("/dietas", data),
  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch<DietaAPI>(`/dietas/${id}`, data),
  delete: (id: string) =>
    apiClient.delete(`/dietas/${id}`),
}
