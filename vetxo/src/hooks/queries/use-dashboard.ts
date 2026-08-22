import { useQuery } from "@tanstack/react-query"
import { dashboardService } from "@/services/dashboard.service"
import { useAuthStore } from "@/stores/auth-store"
import { useActiveSedeId } from "@/hooks/use-active-sede"

export function useDashboardStats() {
  const clinicaId = useAuthStore((s) => s.user?.clinicaId)
  const activeSedeId = useActiveSedeId()
  const hoy = (() => {
    const d = new Date()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${m}-${day}`
  })()
  return useQuery({
    queryKey: ["dashboard", "stats", clinicaId, activeSedeId, hoy],
    queryFn: () => dashboardService.getStats({ hoy }),
    enabled: !!clinicaId,
  })
}
