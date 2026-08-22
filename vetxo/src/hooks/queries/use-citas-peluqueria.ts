import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { citasPeluqueriaService, type CitasPeluqueriaFilters } from "@/services/citas-peluqueria.service"

const QUERY_KEY = "citas-peluqueria"

export function useCitasPeluqueria(filters?: CitasPeluqueriaFilters) {
  return useQuery({
    queryKey: [QUERY_KEY, filters],
    queryFn: () => citasPeluqueriaService.list(filters),
  })
}

export function useCitaPeluqueria(id: string) {
  return useQuery({
    queryKey: [QUERY_KEY, id],
    queryFn: () => citasPeluqueriaService.getById(id),
    enabled: !!id,
  })
}

export function useCreateCitaPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: citasPeluqueriaService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useUpdateCitaPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      citasPeluqueriaService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}

export function useDeleteCitaPeluqueria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => citasPeluqueriaService.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  })
}
