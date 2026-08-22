import { apiClient } from "@/lib/api-client"
import type { Sede, UserSede } from "@/types/api"

interface AssignUserInput { usuarioId: string; rol?: string }

export const sedesService = {
  list: () => apiClient.get<Sede[]>("/sedes"),
  get: (id: string) => apiClient.get<Sede>(`/sedes/${id}`),
  create: (data: { nombre: string; direccion?: string; telefono?: string; horario?: Record<string, unknown> }) =>
    apiClient.post<Sede>("/sedes", data),
  update: (id: string, data: { nombre?: string; direccion?: string; telefono?: string; horario?: Record<string, unknown>; activo?: boolean }) =>
    apiClient.patch<Sede>(`/sedes/${id}`, data),
  delete: (id: string) => apiClient.delete(`/sedes/${id}`),
  assignUser: (sedeId: string, data: AssignUserInput) =>
    apiClient.post(`/sedes/${sedeId}/usuarios`, data),
  removeUser: (sedeId: string, usuarioId: string) =>
    apiClient.delete(`/sedes/${sedeId}/usuarios/${usuarioId}`),
  getUserSedes: (sedeId: string) =>
    apiClient.get<UserSede[]>(`/sedes/${sedeId}/usuarios`),
}
