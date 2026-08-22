import { apiClient } from "@/lib/api-client"
import type { PacienteAPI, PaginatedResponse } from "@/types/api"

export interface PatientsFilters {
  page?: number
  limit?: number
  search?: string
  especie?: string
  activo?: string
}

export interface OwnerInfo {
  dueno: string
  identificacion: string | null
  telefono: string | null
  email: string | null
  direccion: string | null
}

export const patientsService = {
  list: (filters?: PatientsFilters) =>
    apiClient.get<PaginatedResponse<PacienteAPI>>("/patients", {
      params: filters,
    }),

  getById: (id: string) => apiClient.get<PacienteAPI>(`/patients/${id}`),

  owners: () => apiClient.get<OwnerInfo[]>("/patients/owners"),

  create: (data: Partial<PacienteAPI>) =>
    apiClient.post<PacienteAPI>("/patients", data),

  update: (id: string, data: Partial<PacienteAPI>) =>
    apiClient.patch<PacienteAPI>(`/patients/${id}`, data),

  delete: (id: string) => apiClient.delete(`/patients/${id}`),
}
