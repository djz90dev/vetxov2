import { useCurrentSubscription } from "@/hooks/queries/use-clinic-config"

export type PlanFeature =
  | "pacientes"
  | "citas"
  | "historiales"
  | "medicamentos"
  | "tratamientos"
  | "prescripciones"
  | "herramientas"
  | "dietas"
  | "peluqueria"
  | "hospitalizacion"
  | "citas_online"
  | "recordatorios_whatsapp"
  | "recordatorios"
  | "exportPdf"
  | "apiAccess"
  | "branding"
  | "multiSede"

export function usePlanFeatures() {
  const { data: subRes } = useCurrentSubscription()
  const plan = subRes?.data?.plan
  const features = (plan?.features ?? {}) as Record<string, boolean>
  const isUnlimited = plan?.maxPacientes === null && plan?.maxUsuarios === null

  return {
    planName: plan?.nombre ?? "Free",
    isUnlimited,
    canAccess: (feature: PlanFeature): boolean => {
      return features[feature] === true
    },
    getLimit: (resource: "maxPacientes" | "maxUsuarios"): number | null => {
      return plan?.[resource] ?? null
    },
  }
}
