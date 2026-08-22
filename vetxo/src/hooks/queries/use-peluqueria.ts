import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { peluqueriaService, type PeluqueriaFilters } from "@/services/peluqueria.service"

const QUERY_KEY = "peluqueria"

export function usePeluqueria(filters?: PeluqueriaFilters) {
  return useQuery({
    queryKey: [QUERY_KEY, filters],
    queryFn: () => peluqueriaService.list(filters),
  })
}

export function useServicioPeluqueria(id: string) {
  return useQuery({
    queryKey: [QUERY_KEY, id],
    queryFn: () => peluqueriaService.getById(id),
    enabled: !!id,
  })
}

export function useCreateServicioPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: peluqueriaService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useUpdateServicioPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof peluqueriaService.update>[1] }) =>
      peluqueriaService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useDeleteServicioPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => peluqueriaService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}
