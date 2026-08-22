import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  medicalRecordsService,
  type HistorialFilters,
} from "@/services/medical-records.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

const HISTORIAL_KEY = "historiales"

export function useHistoriales(filters?: HistorialFilters) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [HISTORIAL_KEY, activeSedeId, filters],
    queryFn: () => medicalRecordsService.listHistoriales(filters),
  })
}

export function useCreateHistorial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { pacienteId: string }) =>
      medicalRecordsService.createHistorial(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

export function useHistorial(id: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [HISTORIAL_KEY, id, activeSedeId],
    queryFn: () => medicalRecordsService.getHistorial(id),
    enabled: !!id,
  })
}

export function useUpdateHistorial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: Parameters<typeof medicalRecordsService.updateHistorial>[1]
    }) => medicalRecordsService.updateHistorial(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

export function useDeleteHistorial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => medicalRecordsService.deleteHistorial(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

// Visitas
const VISITA_KEY = "visitas"

export function useCreateVisita() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      data,
    }: {
      historialId: string
      data: Parameters<typeof medicalRecordsService.createVisita>[1]
    }) => medicalRecordsService.createVisita(historialId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

export function useUpdateVisita() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      visitaId,
      data,
    }: {
      historialId: string
      visitaId: string
      data: Parameters<typeof medicalRecordsService.updateVisita>[2]
    }) => medicalRecordsService.updateVisita(historialId, visitaId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

export function useDeleteVisita() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      visitaId,
    }: {
      historialId: string
      visitaId: string
    }) => medicalRecordsService.deleteVisita(historialId, visitaId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] }),
  })
}

// Tratamientos
const TRATAMIENTO_KEY = "tratamientos"

export function useTratamientos(historialId: string, visitaId?: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [TRATAMIENTO_KEY, activeSedeId, historialId, visitaId],
    queryFn: () => medicalRecordsService.listTratamientos(historialId, visitaId),
    enabled: !!historialId,
  })
}

export function useCreateTratamiento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      data,
    }: {
      historialId: string
      data: Parameters<typeof medicalRecordsService.createTratamiento>[1]
    }) => medicalRecordsService.createTratamiento(historialId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TRATAMIENTO_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}

export function useUpdateTratamiento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      tratamientoId,
      data,
    }: {
      historialId: string
      tratamientoId: string
      data: Parameters<typeof medicalRecordsService.updateTratamiento>[2]
    }) =>
      medicalRecordsService.updateTratamiento(historialId, tratamientoId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TRATAMIENTO_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}

export function useDeleteTratamiento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      tratamientoId,
    }: {
      historialId: string
      tratamientoId: string
    }) => medicalRecordsService.deleteTratamiento(historialId, tratamientoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TRATAMIENTO_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}

// Prescripciones
const PRESCRIPCION_KEY = "prescripciones"

export function usePrescripciones(historialId: string, visitaId?: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [PRESCRIPCION_KEY, activeSedeId, historialId, visitaId],
    queryFn: () => medicalRecordsService.listPrescripciones(historialId, visitaId),
    enabled: !!historialId,
  })
}

export function usePrescripcion(historialId: string, prescripcionId: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: [PRESCRIPCION_KEY, activeSedeId, historialId, prescripcionId],
    queryFn: () =>
      medicalRecordsService.getPrescripcion(historialId, prescripcionId),
    enabled: !!historialId && !!prescripcionId,
  })
}

export function useCreatePrescripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      data,
    }: {
      historialId: string
      data: Parameters<typeof medicalRecordsService.createPrescripcion>[1]
    }) => medicalRecordsService.createPrescripcion(historialId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PRESCRIPCION_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}

export function useUpdatePrescripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      prescripcionId,
      data,
    }: {
      historialId: string
      prescripcionId: string
      data: Parameters<typeof medicalRecordsService.updatePrescripcion>[2]
    }) =>
      medicalRecordsService.updatePrescripcion(
        historialId,
        prescripcionId,
        data
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PRESCRIPCION_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}

export function useDeletePrescripcion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      historialId,
      prescripcionId,
    }: {
      historialId: string
      prescripcionId: string
    }) =>
      medicalRecordsService.deletePrescripcion(historialId, prescripcionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PRESCRIPCION_KEY] })
      queryClient.invalidateQueries({ queryKey: [HISTORIAL_KEY] })
    },
  })
}
