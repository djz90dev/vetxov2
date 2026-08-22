"use client"

import { useMemo } from "react"
import { useRouter } from "next/navigation"
import { Stethoscope, Syringe, Pill, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { VisitaAPI, TratamientoAPI, PrescripcionAPI } from "@/types/api"

type TimelineEntry = {
  id: string
  date: string
  type: "visita" | "tratamiento" | "prescripcion"
  title: string
  description: string
  href: string
  icon: typeof Stethoscope
}

interface TimelineProps {
  historialId: string
  visitas: VisitaAPI[]
  tratamientos: TratamientoAPI[]
  prescripciones: PrescripcionAPI[]
}

export function Timeline({
  historialId,
  visitas,
  tratamientos,
  prescripciones,
}: TimelineProps) {
  const router = useRouter()

  const entries = useMemo(() => {
    const result: TimelineEntry[] = []

    visitas.forEach((v) => {
      result.push({
        id: v.id,
        date: v.fecha,
        type: "visita",
        title: v.motivo,
        description: v.diagnostico || "Sin diagnóstico registrado",
        href: `/historiales/${historialId}/visitas/${v.id}`,
        icon: Stethoscope,
      })
    })

    tratamientos.forEach((t) => {
      result.push({
        id: t.id,
        date: t.inicio,
        type: "tratamiento",
        title: t.medicamentoNombre,
        description: `${t.dosis} · ${t.frecuencia} · ${t.duracion}`,
        href: `/historiales/${historialId}/tratamientos/${t.id}`,
        icon: Syringe,
      })
    })

    prescripciones.forEach((p) => {
      result.push({
        id: p.id,
        date: p.fecha,
        type: "prescripcion",
        title: `Receta — ${p.medicamentos?.length ?? 0} medicamento${(p.medicamentos?.length ?? 0) !== 1 ? "s" : ""}`,
        description: p.medicamentos?.map((m) => m.medicamento).join(", ") ?? "",
        href: `/historiales/${historialId}/prescripciones/${p.id}`,
        icon: Pill,
      })
    })

    result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return result
  }, [visitas, tratamientos, prescripciones, historialId])

  if (entries.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        No hay eventos registrados en la línea de tiempo.
      </div>
    )
  }

  const typeColors: Record<string, { dot: string; line: string; bg: string }> = {
    visita: {
      dot: "bg-primary border-primary",
      line: "bg-primary/20",
      bg: "bg-primary/5",
    },
    tratamiento: {
      dot: "bg-chart-2 border-chart-2",
      line: "bg-chart-2/20",
      bg: "bg-chart-2/5",
    },
    prescripcion: {
      dot: "bg-chart-4 border-chart-4",
      line: "bg-chart-4/20",
      bg: "bg-chart-4/5",
    },
  }

  const typeLabels: Record<string, string> = {
    visita: "Visita",
    tratamiento: "Tratamiento",
    prescripcion: "Prescripción",
  }

  return (
    <div className="relative">
      {entries.map((entry, i) => {
        const colors = typeColors[entry.type]
        const Icon = entry.icon
        const isLast = i === entries.length - 1

        return (
          <div key={`${entry.type}-${entry.id}`} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast && (
              <div
                className={cn(
                  "absolute left-[15px] top-8 w-0.5 h-full -z-10",
                  colors.line,
                )}
              />
            )}
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2",
                colors.dot,
                colors.bg,
              )}
            >
              <Icon className="h-3.5 w-3.5 text-foreground" />
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/60">
                  {typeLabels[entry.type]}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(entry.date).toLocaleDateString("es-PE", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <p className="text-sm font-medium">{entry.title}</p>
              {entry.description && (
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                  {entry.description}
                </p>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="mt-1.5 h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => router.push(entry.href)}
              >
                Ver detalle
                <ChevronRight className="ml-0.5 h-3 w-3" />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
