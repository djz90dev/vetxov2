import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { clinicConfigService } from "@/services/clinic-config.service"
import { useAuthStore } from "@/stores/auth-store"

export function useModulos() {
  const clinicaId = useAuthStore((s) => s.user?.clinicaId)
  return useQuery({
    queryKey: ["modulos", clinicaId],
    queryFn: () => clinicConfigService.getModulos(),
    enabled: !!clinicaId,
  })
}

export function useUpdatePlugins() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pluginsActivos: string[]) =>
      clinicConfigService.update({ pluginsActivos }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["modulos"] })
      queryClient.invalidateQueries({ queryKey: ["clinic-config"] })
      queryClient.invalidateQueries({ queryKey: ["dietas"] })
      queryClient.invalidateQueries({ queryKey: ["patients"] })
    },
  })
}
