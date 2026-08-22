import { apiClient } from "@/lib/api-client"
import type { MedicamentoAPI, PaginatedResponse } from "@/types/api"

export interface MedicationsFilters {
  page?: number
  limit?: number
  search?: string
  stockBajo?: boolean
  activo?: string
}

export const medicationsService = {
  list: (filters?: MedicationsFilters) =>
    apiClient.get<PaginatedResponse<MedicamentoAPI>>("/medications", {
      params: filters,
    }),

  getById: (id: string) => apiClient.get<MedicamentoAPI>(`/medications/${id}`),

  create: (data: Partial<MedicamentoAPI>) =>
    apiClient.post<MedicamentoAPI>("/medications", data),

  update: (id: string, data: Partial<MedicamentoAPI>) =>
    apiClient.patch<MedicamentoAPI>(`/medications/${id}`, data),

  delete: (id: string) => apiClient.delete(`/medications/${id}`),
}
