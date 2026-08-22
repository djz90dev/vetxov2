import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  appointmentsService,
  type AppointmentsFilters,
} from "@/services/appointments.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

const QUERY_KEY = "appointments"
const DASHBOARD_STATS_KEY = "dashboard"

export function useAppointments(filters?: AppointmentsFilters) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [QUERY_KEY, activeSedeId, filters],
    queryFn: () => appointmentsService.list(filters),
    refetchInterval: 15000,
  })
}

export function useAppointment(id: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [QUERY_KEY, id, activeSedeId],
    queryFn: () => appointmentsService.getById(id),
    enabled: !!id,
  })
}

export function useCreateAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: appointmentsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [DASHBOARD_STATS_KEY] })
    },
  })
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: Parameters<typeof appointmentsService.update>[1]
    }) => appointmentsService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [DASHBOARD_STATS_KEY] })
    },
  })
}

export function useDeleteAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => appointmentsService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [DASHBOARD_STATS_KEY] })
    },
  })
}
