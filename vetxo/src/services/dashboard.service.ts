import { apiClient } from "@/lib/api-client"
import type { DashboardStats } from "@/types/api"

export const dashboardService = {
  getStats: (params?: { hoy?: string }) =>
    apiClient.get<DashboardStats>("/dashboard/stats", { params }),
}
