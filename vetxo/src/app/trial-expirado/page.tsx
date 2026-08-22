"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/auth-store"
import { usePlans, useCurrentSubscription } from "@/hooks/queries/use-clinic-config"
import { useSubscriptionUsage } from "@/hooks/queries/use-clinic-config"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { CreditCard, LogOut, Check, Loader2, ChevronLeft } from "lucide-react"
import { PayPalButton } from "@/components/payment/paypal-button"

export default function TrialExpiradoPage() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage)

  const { data: plansRes, isLoading: plansLoading } = usePlans()
  const { data: usageRes } = useSubscriptionUsage()
  const { data: subscriptionRes } = useCurrentSubscription()

  const plans = plansRes?.data ?? []
  const usage = usageRes?.data
  const subscription = subscriptionRes?.data
  const currentPlanName = subscription?.plan?.nombre ?? "Free"

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const selectedPlan = plans.find((p) => p.id === selectedPlanId)

  useEffect(() => {
    loadFromStorage()
  }, [loadFromStorage])

  useEffect(() => {
    if (!user) {
      router.replace("/login")
    }
  }, [user, router])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const planId = params.get("planId")
    if (planId) {
      setSelectedPlanId(planId)
    }
  }, [])

  const handlePaymentSuccess = () => {
    router.push("/dashboard")
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight">Vetxo</h1>
        <Button variant="ghost" onClick={logout}>
          <LogOut />
          Cerrar sesión
        </Button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
            <CreditCard className="size-8 text-primary" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">
            {selectedPlan ? "Completa tu pago" : "Actualiza tu plan"}
          </h2>
          <p className="max-w-lg text-muted-foreground">
            {selectedPlan
              ? `Vas a contratar ${selectedPlan.nombre} por $${selectedPlan.precioMensual}/mes. Paga con PayPal para activarlo.`
              : `Actualmente estás en el plan ${currentPlanName}. Elige un plan para desbloquear más funciones y límites.`
            }
          </p>
        </div>

        {selectedPlan ? (
          <div className="w-full max-w-md space-y-6">
            <Button variant="ghost" size="sm" onClick={() => setSelectedPlanId(null)}>
              <ChevronLeft />
              Volver a planes
            </Button>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{selectedPlan.nombre}</CardTitle>
                  {selectedPlan.nombre === "Pro" && <Badge>Recomendado</Badge>}
                </div>
                <CardDescription>{selectedPlan.descripcion}</CardDescription>
                <p className="text-3xl font-bold">
                  ${selectedPlan.precioMensual}
                  <span className="text-sm font-normal text-muted-foreground">/mes</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Check className="size-4 text-primary" />
                  <span>Pacientes: {selectedPlan.maxPacientes ?? "Ilimitados"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="size-4 text-primary" />
                  <span>Usuarios: {selectedPlan.maxUsuarios ?? "Ilimitados"}</span>
                </div>
              </CardContent>
            </Card>

            <PayPalButton
              planId={selectedPlan.id}
              amount={selectedPlan.precioMensual}
              onSuccess={handlePaymentSuccess}
            />
          </div>
        ) : (
          <>
            <Separator className="max-w-md" />

            {usage && (
              <Card className="w-full max-w-md">
                <CardHeader>
                  <CardTitle className="text-sm">Uso actual</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pacientes registrados</span>
                    <span className="font-medium">{usage.pacientes.current}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Usuarios activos</span>
                    <span className="font-medium">{usage.usuarios.current}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Medicamentos en inventario</span>
                    <span className="font-medium">{usage.medicamentos.current}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid w-full max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {plansLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i} className="flex flex-col">
                      <CardHeader>
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-8 w-32" />
                      </CardHeader>
                      <CardContent className="flex-1 space-y-3">
                        {Array.from({ length: 3 }).map((_, j) => (
                          <Skeleton key={j} className="h-4 w-full" />
                        ))}
                      </CardContent>
                      <CardFooter>
                        <Skeleton className="h-9 w-full" />
                      </CardFooter>
                    </Card>
                  ))
                : plans
                    ?.filter((p) => p.nombre !== "Free")
                    .map((plan) => (
                      <Card key={plan.id} className="flex flex-col">
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{plan.nombre}</CardTitle>
                            {plan.nombre === "Pro" && <Badge>Recomendado</Badge>}
                          </div>
                          <CardDescription>{plan.descripcion}</CardDescription>
                          <p className="text-3xl font-bold">
                            ${plan.precioMensual}
                            <span className="text-sm font-normal text-muted-foreground">/mes</span>
                          </p>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Check className="size-4 text-primary" />
                            <span>Pacientes: {plan.maxPacientes ?? "Ilimitados"}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Check className="size-4 text-primary" />
                            <span>Usuarios: {plan.maxUsuarios ?? "Ilimitados"}</span>
                          </div>
                          {plan.features &&
                            Object.entries(plan.features as Record<string, boolean>)
                              .filter(([, v]) => v)
                              .slice(0, 3)
                              .map(([key]) => (
                                <div key={key} className="flex items-center gap-2">
                                  <Check className="size-4 text-primary" />
                                  <span className="capitalize">{key.replace(/_/g, " ")}</span>
                                </div>
                              ))}
                        </CardContent>
                        <CardFooter>
                          <Button
                            className="w-full"
                            onClick={() => setSelectedPlanId(plan.id)}
                          >
                            {plan.nombre === currentPlanName ? "Plan actual" : `Seleccionar ${plan.nombre}`}
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
            </div>

            {!plansLoading && plans && (
              <p className="text-sm text-muted-foreground">
                ¿Necesitas ayuda?{" "}
                <a href="mailto:soporte@vetxo.com" className="text-primary hover:underline">
                  Contacta con soporte
                </a>
              </p>
            )}
          </>
        )}
      </main>
    </div>
  )
}
