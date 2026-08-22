import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { notificacionesService } from "@/services/notificaciones.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

const NOTIF_KEY = ["notificaciones"]

export function useNotificaciones(noLeidas?: boolean) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [...NOTIF_KEY, activeSedeId, { noLeidas }],
    queryFn: () => notificacionesService.list(noLeidas),
    select: (res) => res.data,
  })
}

export function useContarNotificaciones() {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [...NOTIF_KEY, activeSedeId, "count"],
    queryFn: () => notificacionesService.contar(),
    select: (res) => res.data,
    refetchInterval: 60_000,
  })
}

export function useMarcarLeida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificacionesService.marcarLeida(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTIF_KEY }),
  })
}

export function useMarcarTodasLeidas() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => notificacionesService.marcarTodasLeidas(),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTIF_KEY }),
  })
}
