"use client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { stockService } from "@/services/stock.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

export function useStockBySede(sedeId: string | null) {
  return useQuery({
    queryKey: ["stock", "sede", sedeId],
    queryFn: () => stockService.getBySede(sedeId!).then(r => r.data),
    enabled: !!sedeId,
  })
}

export function useStockConsolidado() {
  return useQuery({
    queryKey: ["stock", "consolidado"],
    queryFn: () => stockService.getConsolidado().then(r => r.data),
  })
}

export function useTransferStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: stockService.transferir,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock"] })
      qc.invalidateQueries({ queryKey: ["medications"] })
    },
  })
}

export function useAjustarStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sedeId, ...data }: { sedeId: string; medicamentoId: string; cantidad: number; motivo?: string }) =>
      stockService.ajustarStock(sedeId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock"] })
      qc.invalidateQueries({ queryKey: ["medications"] })
    },
  })
}

export function useStockMovimientos(sedeId: string | null) {
  return useQuery({
    queryKey: ["stock", "movimientos", sedeId],
    queryFn: () => stockService.getMovimientos(sedeId!).then(r => r.data),
    enabled: !!sedeId,
  })
}
