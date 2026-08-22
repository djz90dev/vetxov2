"use client"

import { useMemo } from "react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { VisitaAPI } from "@/types/api"

function parsePesoFromNotas(notas: string): number | null {
  const match = notas.match(/^\[Peso:\s*([\d.]+)\]/)
  return match ? parseFloat(match[1]) : null
}

interface WeightChartProps {
  visitas: VisitaAPI[]
  currentPeso: number
  pacienteNombre: string
}

export function WeightChart({ visitas, currentPeso }: WeightChartProps) {
  const data = useMemo(() => {
    const points: { fecha: string; peso: number; label: string; ts: number }[] = []

    const weightedVisitas = visitas
      .map((v) => ({ visita: v, peso: parsePesoFromNotas(v.notas ?? "") }))
      .filter((v): v is { visita: VisitaAPI; peso: number } => v.peso !== null)
      .sort((a, b) => new Date(a.visita.fecha).getTime() - new Date(b.visita.fecha).getTime())

    for (const { visita, peso } of weightedVisitas) {
      const d = new Date(visita.fecha)
      points.push({
        fecha: d.toLocaleDateString("es", { day: "numeric", month: "short" }),
        peso,
        label: visita.motivo,
        ts: d.getTime(),
      })
    }

    if (currentPeso > 0) {
      const lastTs = points.length > 0 ? points[points.length - 1].ts : Date.now()
      points.push({
        fecha: "Hoy",
        peso: currentPeso,
        label: "Actual",
        ts: lastTs + 1,
      })
    }

    return points
  }, [visitas, currentPeso])

  const allPesos = data.map((d) => d.peso)
  const hasData = allPesos.length > 0

  if (!hasData) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-sm font-heading">Evolución de Peso</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-6 text-center text-sm text-muted-foreground">
            No hay registro de peso disponible. Registra el peso durante las visitas.
          </p>
        </CardContent>
      </Card>
    )
  }

  const minVal = Math.min(...allPesos)
  const maxVal = Math.max(...allPesos)
  const range = maxVal - minVal || 1
  const padding = range * 0.2
  const yMin = Math.max(0, Math.floor(minVal - padding))
  const yMax = Math.ceil(maxVal + padding)

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-1">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-heading">Evolución de Peso</CardTitle>
          <span className="text-lg font-bold text-primary">{currentPeso > 0 ? `${currentPeso} kg` : "—"}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 24, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="fecha"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[yMin, yMax]}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}`}
                width={35}
              />
              <Tooltip
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 8,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--popover))",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
                labelStyle={{ fontWeight: 600, marginBottom: 4 }}
                formatter={(value: unknown) => [`${Number(value).toFixed(1)} kg`, "Peso"]}
              />
              <Area
                type="linear"
                dataKey="peso"
                stroke="hsl(var(--primary))"
                strokeWidth={2.5}
                fill="url(#weightGradient)"
                dot={{ r: 5, fill: "hsl(var(--primary))", strokeWidth: 2, stroke: "hsl(var(--background))" }}
                activeDot={{ r: 7, fill: "hsl(var(--primary))", strokeWidth: 2, stroke: "hsl(var(--background))" }}
              >
                <LabelList
                  dataKey="peso"
                  position="top"
                  offset={8}
                  fontSize={11}
                  fontWeight={600}
                  fill="hsl(var(--primary))"
                  formatter={(v: unknown) => `${Number(v).toFixed(1)} kg`}
                />
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
