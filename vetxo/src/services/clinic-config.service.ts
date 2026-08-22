import { apiClient } from "@/lib/api-client"
import type { Configuracion } from "@/types"
import type { Plan, SubscriptionCurrent, UsageResponse, UserRol } from "@/types/api"
import type { PluginDefinition } from "@/lib/plugins.config"

interface ClinicConfigAPI {
  id: string
  clinicaId: string
  horario: Configuracion["horario"]
  notificaciones: Configuracion["notificaciones"]
  nombreClinica: string
  direccion: string
  telefono: string
  email: string
  rif?: string
  website?: string
  logo?: string
  promedioTiempoPorPaciente: number
  recordatoriosWhatsapp: Record<string, { activo: boolean; plantilla: string }>
  createdAt: string
  updatedAt: string
}

export interface SetupClinicInput {
  nombreClinica?: string
  direccion?: string
  telefono?: string
  email?: string
  rif?: string
  website?: string
}

export interface ModulosResponse {
  activos: string[]
  disponibles: (PluginDefinition & { activo: boolean; disponible: boolean })[]
}

export interface SetupClinicResponse {
  config: ClinicConfigAPI
  user: {
    id: string
    nombre: string
    email: string
    rol: UserRol
    clinicaId: string
    clinicaNombre: string
  }
  setupRequired: boolean
  accessToken: string
  refreshToken: string
}

export const clinicConfigService = {
  get: () => apiClient.get<ClinicConfigAPI>("/clinic-config"),

  update: (data: Partial<ClinicConfigAPI> & { pluginsActivos?: string[] }) =>
    apiClient.patch<ClinicConfigAPI>("/clinic-config", data),

  setup: (data: SetupClinicInput) =>
    apiClient.post<SetupClinicResponse>("/clinic-config/setup", data),

  getModulos: () => apiClient.get<ModulosResponse>("/clinic-config/modulos"),
}

export const plansService = {
  list: () => apiClient.get<Plan[]>("/plans"),

  getSubscription: () =>
    apiClient.get<SubscriptionCurrent>("/subscription/current"),

  getUsage: () =>
    apiClient.get<UsageResponse>("/subscription/usage"),

  changePlan: (planId: string, billingPeriod?: "monthly" | "annual") =>
    apiClient.patch("/subscription/upgrade", { planId, billingPeriod }),

  createPayPalOrder: (amount: number, planId: string, currency?: string) =>
    apiClient.post("/subscription/paypal/create-order", { amount, planId, currency }),

  capturePayPalOrder: (orderId: string, planId: string) =>
    apiClient.post("/subscription/paypal/capture-order", { orderId, planId }),

}
