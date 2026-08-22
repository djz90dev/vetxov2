import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { inmunizacionesService } from "@/services/inmunizaciones.service"

const INMUNIZACIONES_KEY = "inmunizaciones"

export function useInmunizaciones(historialId: string) {
  return useQuery({
    queryKey: [INMUNIZACIONES_KEY, historialId],
    queryFn: () => inmunizacionesService.listByHistorial(historialId),
    enabled: !!historialId,
  })
}

export function useProximasInmunizaciones(dias?: number) {
  return useQuery({
    queryKey: [INMUNIZACIONES_KEY, "proximas", dias],
    queryFn: () => inmunizacionesService.getProximas({ dias }),
  })
}

export function useCreateInmunizacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      data,
    }: {
      historialId: string
      data: Parameters<typeof inmunizacionesService.create>[1]
    }) => inmunizacionesService.create(historialId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [INMUNIZACIONES_KEY] }),
  })
}

export function useDeleteInmunizacion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => inmunizacionesService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [INMUNIZACIONES_KEY] }),
  })
}