import { useQuery } from "@tanstack/react-query"
import { auditService, type AuditFilters } from "@/services/audit.service"

const QUERY_KEY = "audit-logs"

export function useAuditLogs(filters?: AuditFilters) {
  return useQuery({
    queryKey: [QUERY_KEY, filters],
    queryFn: () => auditService.list(filters),
    refetchInterval: 10_000,
  })
}
