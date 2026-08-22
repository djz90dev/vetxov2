"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Syringe, Zap, Sparkles, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PlanConfig {
  name: string
  icon: React.ElementType
  monthly: number
  annual: number
  description: string
  features: string[]
  popular: boolean
  cta: string
  ctaHref: string
}

const plans: PlanConfig[] = [
  {
    name: "Free",
    icon: Syringe,
    monthly: 0,
    annual: 0,
    description: "Ideal para consultorios individuales que empiezan a digitalizar su gestión.",
    features: [
      "Hasta 10 pacientes",
      "Hasta 2 usuarios",
      "Gestión de citas",
      "Historiales clínicos",
      "Medicamentos e inventario",
      "Calculadoras clínicas",
      "Recordatorios por WhatsApp",
    ],
    popular: false,
    cta: "Comenzar gratis",
    ctaHref: "/registro",
  },
  {
    name: "Pro",
    icon: Zap,
    monthly: 29,
    annual: 290,
    description: "Para clínicas con varios veterinarios que necesitan control total del inventario y especialidades.",
    features: [
      "Hasta 100 pacientes",
      "Hasta 5 usuarios",
      "Todo lo del plan Free",
      "Tratamientos y prescripciones",
      "Dietas nutricionales",
      "Peluquería / Spa",
      "Hospitalización / Kardex",
      "Citas online (booking público)",
      "Recordatorios inteligentes",
    ],
    popular: false,
    cta: "Comenzar ahora",
    ctaHref: "/registro",
  },
  {
    name: "Stellar",
    icon: Sparkles,
    monthly: 59,
    annual: 590,
    description: "Para clínicas que quieren reportes y exportación para auditorías y control financiero.",
    features: [
      "Hasta 500 pacientes",
      "Hasta 15 usuarios",
      "Todo lo del plan Pro",
      "Exportación de historiales a PDF",
    ],
    popular: true,
    cta: "Comenzar ahora",
    ctaHref: "/registro",
  },
  {
    name: "Enterprise",
    icon: Building2,
    monthly: 99,
    annual: 990,
    description: "Para hospitales veterinarios y redes de clínicas con múltiples sedes.",
    features: [
      "Pacientes ilimitados",
      "Usuarios ilimitados",
      "Todo lo del plan Stellar",
      "API de integración",
      "Branding white-label",
      "Multi-sede",
    ],
    popular: false,
    cta: "Contactar",
    ctaHref: "#contact",
  },
]

function getPrice(plan: PlanConfig, annual: boolean) {
  if (plan.monthly === 0) return 0
  return annual ? plan.annual / 12 : plan.monthly
}

export function Pricing() {
  const [annual, setAnnual] = useState(false)

  return (
    <section id="pricing" className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-muted/20 to-background">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-primary/[0.02] blur-3xl" />
      </div>
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center mb-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
            Planes para cada etapa
          </h2>
          <p className="mt-4 text-muted-foreground">
            Escala tu plan a medida que tu clínica crece. Sin compromisos largos.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 mb-14">
          <span className={cn("text-sm", !annual && "font-medium text-foreground")}>Mensual</span>
          <button
            onClick={() => setAnnual(!annual)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors",
              annual ? "bg-primary" : "bg-border",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                annual && "translate-x-5",
              )}
            />
          </button>
          <span className={cn("text-sm", annual && "font-medium text-foreground")}>
            Anual <span className="text-primary text-xs font-medium">−20%</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {plans.map((plan) => {
            const price = getPrice(plan, annual)
            return (
              <div
                key={plan.name}
                className={cn(
                  "relative flex flex-col rounded-xl border bg-card p-6 transition-all",
                  plan.popular
                    ? "border-primary shadow-lg shadow-primary/10 scale-[1.02] md:scale-105"
                    : "border-border/50 hover:border-primary/30",
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-xs font-medium text-primary-foreground whitespace-nowrap">
                    Más popular
                  </div>
                )}
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <plan.icon className="h-[18px] w-[18px] text-primary" />
                  </div>
                  <span className="font-heading text-lg font-semibold">{plan.name}</span>
                </div>
                <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>
                <div className="mb-6">
                  {price === 0 ? (
                    <span className="text-3xl font-bold">Gratuito</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">S/ {price}</span>
                      <span className="text-sm text-muted-foreground">/mes</span>
                    </>
                  )}
                  {annual && price > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">Facturado anualmente</p>
                  )}
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href={plan.ctaHref} className="mt-auto">
                  <Button
                    variant={plan.popular ? "default" : "outline"}
                    className="w-full"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
