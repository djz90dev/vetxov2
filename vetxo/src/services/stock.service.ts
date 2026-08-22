import { apiClient } from "@/lib/api-client"
import type { StockSedeEntry, MovimientoStock } from "@/types/api"

export const stockService = {
  getBySede: (sedeId: string) =>
    apiClient.get<StockSedeEntry[]>(`/stock/sede/${sedeId}`),

  getConsolidado: () =>
    apiClient.get<StockSedeEntry[]>("/stock/consolidado"),

  transferir: (data: {
    medicamentoId: string
    sedeOrigenId: string
    sedeDestinoId: string
    cantidad: number
    motivo?: string
  }) => apiClient.post<MovimientoStock>("/stock/transferir", data),

  ajustarStock: (sedeId: string, data: {
    medicamentoId: string
    cantidad: number
    motivo?: string
  }) => apiClient.post<MovimientoStock>(`/stock/${sedeId}/ajustar`, data),

  getMovimientos: (sedeId: string) =>
    apiClient.get<MovimientoStock[]>(`/stock/${sedeId}/movimientos`),
}
