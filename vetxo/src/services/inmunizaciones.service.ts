import { apiClient } from "@/lib/api-client"
import type { InmunizacionAPI } from "@/types/api"

export const inmunizacionesService = {
  listByHistorial: (historialId: string) =>
    apiClient.get<InmunizacionAPI[]>(`/medical-records/${historialId}/inmunizaciones`),

  getProximas: (params?: { dias?: number }) =>
    apiClient.get<InmunizacionAPI[]>("/medical-records/inmunizaciones/proximas", { params }),

  create: (historialId: string, data: {
    tipo: string
    producto: string
    dosis?: string
    lote?: string
    fabricante?: string
    veterinarioNombre?: string
    proximaDosis?: string
    notas?: string
  }) => apiClient.post<InmunizacionAPI>(`/medical-records/${historialId}/inmunizaciones`, data),

  delete: (id: string) =>
    apiClient.delete(`/medical-records/inmunizaciones/${id}`),
}