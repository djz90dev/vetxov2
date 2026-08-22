import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { recordatoriosService } from "@/services/recordatorios.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

export function useRecordatorios(pacienteId?: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: ["recordatorios", activeSedeId, pacienteId],
    queryFn: () => recordatoriosService.list({ pacienteId, estado: "pendiente" }),
    select: (res) => res.data,
  })
}

export function useCumplirRecordatorio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => recordatoriosService.cumplir(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recordatorios"] })
    },
  })
}
