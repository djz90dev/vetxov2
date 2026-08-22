"use client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sedesService } from "@/services/sedes.service"
import { useSedeStore } from "@/stores/sede-store"
import { useAuthStore } from "@/stores/auth-store"
import type { Sede, UserSede } from "@/types/api"

function syncSedeStore() {
  sedesService.list().then(({ data }) => {
    const mapped: UserSede[] = data
      .filter((s: Sede) => s.activo)
      .map((s: Sede) => ({
        sedeId: s.id,
        nombre: s.nombre,
        direccion: s.direccion,
        rol: null,
        activo: s.activo,
      }))
    useSedeStore.getState().setSedes(mapped)
    const user = useAuthStore.getState().user
    if (user) {
      useAuthStore.getState().updateUser({ ...user, sedes: mapped })
    }
  }).catch(() => {})
}

export function useSedes() {
  return useQuery({
    queryKey: ["sedes"],
    queryFn: () => sedesService.list().then(r => r.data),
  })
}

export function useSede(id: string | null) {
  return useQuery({
    queryKey: ["sedes", id],
    queryFn: () => sedesService.get(id!).then(r => r.data),
    enabled: !!id,
  })
}

export function useCreateSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { nombre: string; direccion?: string; telefono?: string }) =>
      sedesService.create(data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sedes"] })
      syncSedeStore()
    },
  })
}

export function useUpdateSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; nombre?: string; direccion?: string; telefono?: string; activo?: boolean }) =>
      sedesService.update(id, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sedes"] })
      syncSedeStore()
    },
  })
}

export function useDeleteSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => sedesService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sedes"] })
      syncSedeStore()
    },
  })
}

export function useSedeUsers(sedeId: string | null) {
  return useQuery({
    queryKey: ["sedes", sedeId, "usuarios"],
    queryFn: () => sedesService.getUserSedes(sedeId!).then(r => r.data),
    enabled: !!sedeId,
  })
}

export function useAssignUserToSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sedeId, usuarioId, rol }: { sedeId: string; usuarioId: string; rol?: string }) =>
      sedesService.assignUser(sedeId, { usuarioId, rol }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sedes"] }),
  })
}

export function useRemoveUserFromSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sedeId, usuarioId }: { sedeId: string; usuarioId: string }) =>
      sedesService.removeUser(sedeId, usuarioId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sedes"] }),
  })
}
