import { apiClient } from "@/lib/api-client"
import type { AuditLog, PaginatedResponse } from "@/types/api"

export interface AuditFilters {
  page?: number
  limit?: number
  entidad?: string
  accion?: string
  usuarioId?: string
  desde?: string
  hasta?: string
}

export const auditService = {
  list: (filters?: AuditFilters) =>
    apiClient.get<PaginatedResponse<AuditLog>>("/audit", { params: filters }),
}
