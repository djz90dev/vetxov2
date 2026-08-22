import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  clinicConfigService,
  plansService,
} from "@/services/clinic-config.service"
import { useAuthStore } from "@/stores/auth-store"

const CONFIG_KEY = "clinic-config"

export function useClinicConfig() {
  const clinicaId = useAuthStore((s) => s.user?.clinicaId)
  return useQuery({
    queryKey: [CONFIG_KEY, clinicaId],
    queryFn: () => clinicConfigService.get(),
    enabled: !!clinicaId,
  })
}

export function useUpdateClinicConfig() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: clinicConfigService.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CONFIG_KEY] })
      queryClient.invalidateQueries({ queryKey: ["booking-config"] })
    },
  })
}

export function useSetupClinic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: clinicConfigService.setup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CONFIG_KEY] })
      queryClient.invalidateQueries({ queryKey: ["subscription"] })
    },
  })
}

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: () => plansService.list(),
  })
}

export function useCurrentSubscription() {
  const clinicaId = useAuthStore((s) => s.user?.clinicaId)
  return useQuery({
    queryKey: ["subscription", "current", clinicaId],
    queryFn: () => plansService.getSubscription(),
    enabled: !!clinicaId,
  })
}

export function useSubscriptionUsage() {
  const clinicaId = useAuthStore((s) => s.user?.clinicaId)
  return useQuery({
    queryKey: ["subscription", "usage", clinicaId],
    queryFn: () => plansService.getUsage(),
    enabled: !!clinicaId,
  })
}

export function useChangePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, billingPeriod }: { planId: string; billingPeriod?: "monthly" | "annual" }) =>
      plansService.changePlan(planId, billingPeriod),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscription"] })
      queryClient.invalidateQueries({ queryKey: ["plans"] })
    },
  })
}
