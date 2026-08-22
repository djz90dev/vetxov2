import { apiClient } from "@/lib/api-client"
import type { RecordatorioAPI } from "@/types/api"

export const recordatoriosService = {
  list: (params?: { pacienteId?: string; estado?: string }) =>
    apiClient.get<RecordatorioAPI[]>("/recordatorios", { params }),

  cumplir: (id: string) =>
    apiClient.patch(`/recordatorios/${id}/cumplir`),
}
