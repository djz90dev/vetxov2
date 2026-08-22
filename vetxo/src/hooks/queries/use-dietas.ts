import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { dietasService, type DietasFilters } from "@/services/dietas.service"

const QUERY_KEY = "dietas"

export function useDietas(filters?: DietasFilters) {
  return useQuery({
    queryKey: [QUERY_KEY, filters],
    queryFn: () => dietasService.list(filters),
  })
}

export function useDieta(id: string) {
  return useQuery({
    queryKey: [QUERY_KEY, id],
    queryFn: () => dietasService.getById(id),
    enabled: !!id,
  })
}

export function useCreateDieta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: dietasService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useUpdateDieta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof dietasService.update>[1] }) =>
      dietasService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useDeleteDieta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => dietasService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}
