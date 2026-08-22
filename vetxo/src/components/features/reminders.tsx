"use client"

import { Shield, Syringe, Calendar, ChevronRight, AlertCircle, Loader2, MessageCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
import { useRecordatorios } from "@/hooks/queries/use-recordatorios"
import { useModulos } from "@/hooks/queries/use-modulos"
import { useClinicConfig } from "@/hooks/queries/use-clinic-config"
import { TEMPLATES_POR_DEFECTO, resolveTemplate, openWhatsApp } from "@/lib/whatsapp-links"

interface RemindersProps {
  historialId: string
  telefono?: string
}

const iconMap = {
  vacuna: Shield,
  desparasitacion: Syringe,
  seguimiento: Calendar,
} as const

const labelMap = {
  vacuna: "Vacunación",
  desparasitacion: "Desparasitación",
  seguimiento: "Control",
} as const

const urgencyConfig = {
  vencido: { style: "border-destructive/30 bg-destructive/5", label: "Vencido", badge: "border-destructive/20 bg-destructive/10 text-destructive" },
  proximo: { style: "border-chart-2/30 bg-chart-2/5", label: "Próximo", badge: "border-chart-2/20 bg-chart-2/10 text-chart-2" },
  pendiente: { style: "border-border/50", label: "Programado", badge: "border-border bg-muted text-muted-foreground" },
} as const

function getUrgency(fechaProgramada: string): keyof typeof urgencyConfig {
  const diff = Math.ceil((new Date(fechaProgramada).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  if (diff < 0) return "vencido"
  if (diff <= 14) return "proximo"
  return "pendiente"
}

export function Reminders({ historialId, telefono }: RemindersProps) {
  const router = useRouter()
  const { data: recordatorios, isLoading } = useRecordatorios()
  const { data: modulosRes } = useModulos()
  const { data: configRes } = useClinicConfig()
  const wspActivo = modulosRes?.data?.activos?.includes("recordatorios_whatsapp") ?? false
  const wspTemplates = configRes?.data?.recordatoriosWhatsapp ?? {}

  if (isLoading) {
    return (
      <Card className="border-border/50">
        <CardContent className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  const reminders = (recordatorios ?? [])
    .map((r) => ({
      id: r.id,
      type: r.tipo as keyof typeof iconMap,
      title: labelMap[r.tipo as keyof typeof labelMap] ?? r.titulo,
      date: r.fechaProgramada,
      urgency: getUrgency(r.fechaProgramada) as keyof typeof urgencyConfig,
      visitaId: r.visita?.id ?? null,
      paciente: r.paciente,
    }))
    .filter((r) => r.urgency !== "pendiente")
    .slice(0, 3)

  if (reminders.length === 0) return null

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-heading">Recordatorios</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {reminders.map((r) => {
          const Icon = iconMap[r.type] ?? Calendar
          const cfg = urgencyConfig[r.urgency]
          return (
            <div key={r.id} className={`flex items-center gap-3 rounded-lg border p-3 ${cfg.style}`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium">{r.title}</p>
                  <Badge variant="outline" className={`h-5 text-[10px] px-1.5 ${cfg.badge}`}>
                    {cfg.label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {r.paciente.nombre} — {new Date(r.date).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              {r.visitaId && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => router.push(`/historiales/${historialId}/visitas/${r.visitaId}`)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {wspActivo && telefono && (r.type === "vacuna" || r.type === "desparasitacion") && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-emerald-600"
                  onClick={() => {
                    const key = r.type === "vacuna" ? "vacuna_proxima" : "post_consulta"
                    const tpl = wspTemplates[key]?.plantilla ?? TEMPLATES_POR_DEFECTO[key]
                    const msg = resolveTemplate(tpl, {
                      dueno: r.paciente.dueno ?? "",
                      paciente: r.paciente.nombre ?? "",
                      producto: r.title,
                      fecha: new Date(r.date).toLocaleDateString("es"),
                      especie: "",
                      raza: "",
                      clinica: configRes?.data?.nombreClinica ?? "",
                      telefono: configRes?.data?.telefono ?? "",
                    })
                    openWhatsApp(telefono, msg)
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
