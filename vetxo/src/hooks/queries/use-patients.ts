import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { patientsService, type PatientsFilters } from "@/services/patients.service"

const QUERY_KEY = "patients"

export function usePatients(filters?: PatientsFilters) {
  return useQuery({
    queryKey: [QUERY_KEY, filters],
    queryFn: () => patientsService.list(filters),
  })
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: [QUERY_KEY, id],
    queryFn: () => patientsService.getById(id),
    enabled: !!id,
  })
}

export function usePatientOwners() {
  return useQuery({
    queryKey: [QUERY_KEY, "owners"],
    queryFn: () => patientsService.owners(),
  })
}

export function useCreatePatient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: patientsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: ["historiales"] })
    },
  })
}

export function useUpdatePatient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof patientsService.update>[1] }) =>
      patientsService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: ["historiales"] })
    },
  })
}

export function useDeletePatient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => patientsService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: ["historiales"] })
    },
  })
}
