"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { hospitalizacionService } from "@/services/hospitalizacion.service"
import type { HospitalizacionFilters } from "@/services/hospitalizacion.service"
import { useActiveSedeId } from "@/hooks/use-active-sede"

export function useHospitalizaciones(params?: HospitalizacionFilters) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: ["hospitalizaciones", activeSedeId, params],
    queryFn: () => hospitalizacionService.list(params).then((r) => r.data),
  })
}

export function useHospitalizacionesActivas() {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: ["hospitalizaciones-activas", activeSedeId],
    queryFn: () => hospitalizacionService.listActivas().then((r) => r.data),
  })
}

export function useHospitalizacion(id: string) {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: ["hospitalizacion", id, activeSedeId],
    queryFn: () => hospitalizacionService.getById(id).then((r) => r.data),
    enabled: !!id,
  })
}

export function useCrearHospitalizacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof hospitalizacionService.create>[0]) =>
      hospitalizacionService.create(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hospitalizaciones"] })
      qc.invalidateQueries({ queryKey: ["hospitalizaciones-activas"] })
    },
  })
}

export function useUpdateHospitalizacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof hospitalizacionService.update>[1] }) =>
      hospitalizacionService.update(id, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizaciones"] })
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.id] })
      qc.invalidateQueries({ queryKey: ["hospitalizaciones-activas"] })
    },
  })
}

export function useEgresoHospitalizacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => hospitalizacionService.egreso(id).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["hospitalizaciones"] })
      qc.invalidateQueries({ queryKey: ["hospitalizacion", id] })
      qc.invalidateQueries({ queryKey: ["hospitalizaciones-activas"] })
    },
  })
}

export function useRegistrarConstantes() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ hospitalizacionId, data }: { hospitalizacionId: string; data: Parameters<typeof hospitalizacionService.registrarConstantes>[1] }) =>
      hospitalizacionService.registrarConstantes(hospitalizacionId, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.hospitalizacionId] })
    },
  })
}

export function useAdministrarMedicamento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ hospitalizacionId, data }: { hospitalizacionId: string; data: Parameters<typeof hospitalizacionService.administrarMedicamento>[1] }) =>
      hospitalizacionService.administrarMedicamento(hospitalizacionId, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.hospitalizacionId] })
    },
  })
}

export function useScheduleMedicacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ hospitalizacionId, data }: { hospitalizacionId: string; data: Parameters<typeof hospitalizacionService.scheduleMedicacion>[1] }) =>
      hospitalizacionService.scheduleMedicacion(hospitalizacionId, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.hospitalizacionId] })
    },
  })
}

export function useAgregarObservacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ hospitalizacionId, data }: { hospitalizacionId: string; data: Parameters<typeof hospitalizacionService.agregarObservacion>[1] }) =>
      hospitalizacionService.agregarObservacion(hospitalizacionId, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.hospitalizacionId] })
    },
  })
}

export function useOcupacionJaulas() {
  const activeSedeId = useActiveSedeId()
  return useQuery({
    queryKey: ["hospitalizaciones-jaulas", activeSedeId],
    queryFn: () => hospitalizacionService.getOcupacionJaulas().then((r) => r.data),
  })
}

export function useUpdateKardexItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ hospitalizacionId, kardexId, data }: { hospitalizacionId: string; kardexId: string; data: Parameters<typeof hospitalizacionService.updateKardexItem>[2] }) =>
      hospitalizacionService.updateKardexItem(hospitalizacionId, kardexId, data).then((r) => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["hospitalizacion", vars.hospitalizacionId] })
    },
  })
}
