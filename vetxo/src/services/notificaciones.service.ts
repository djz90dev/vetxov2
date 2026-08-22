import { apiClient } from "@/lib/api-client"
import type { NotificacionAPI } from "@/types/api"

export const notificacionesService = {
  list: (noLeidas?: boolean) =>
    apiClient.get<NotificacionAPI[]>("/notificaciones", {
      params: noLeidas ? { noLeidas: "true" } : undefined,
    }),

  contar: () =>
    apiClient.get<number>("/notificaciones/contar"),

  marcarLeida: (id: string) =>
    apiClient.patch(`/notificaciones/${id}/leer`),

  marcarTodasLeidas: () =>
    apiClient.patch("/notificaciones/leer-todas"),
}
