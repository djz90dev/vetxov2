import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  medicationsService,
  type MedicationsFilters,
} from "@/services/medications.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

const QUERY_KEY = "medications"

export function useMedications(filters?: MedicationsFilters) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [QUERY_KEY, activeSedeId, filters],
    queryFn: () => medicationsService.list(filters),
  })
}

export function useMedication(id: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [QUERY_KEY, id, activeSedeId],
    queryFn: () => medicationsService.getById(id),
    enabled: !!id,
  })
}

export function useCreateMedication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: medicationsService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useUpdateMedication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: Parameters<typeof medicationsService.update>[1]
    }) => medicationsService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useDeleteMedication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => medicationsService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}
