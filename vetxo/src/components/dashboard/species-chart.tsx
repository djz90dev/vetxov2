"use client"

import { useMemo } from "react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dog, Cat } from "lucide-react"
import { usePatients } from "@/hooks/queries/use-patients"

const CHART_COLORS = [
  { main: "#622ed7", bg: "rgba(108,45,201,0.12)" },
  { main: "#ece4ff", bg: "rgba(236,228,255,0.3)" },
]

export function SpeciesChart() {
  const { data: pacientesRes } = usePatients({ page: 1, limit: 100 })

  const chartData = useMemo(() => {
    const pacientes = pacientesRes?.data?.data ?? []
    const perros = pacientes.filter((p) => p.especie?.toLowerCase() === "perro").length
    const gatos = pacientes.filter((p) => p.especie?.toLowerCase() === "gato").length
    return [
      { name: "Perros", value: perros, icon: Dog, color: CHART_COLORS[0] },
      { name: "Gatos", value: gatos, icon: Cat, color: CHART_COLORS[1] },
    ]
  }, [pacientesRes])

  const total = chartData[0].value + chartData[1].value
  const hasData = total > 0

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-heading">Pacientes por Especie</CardTitle>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No hay pacientes registrados
          </p>
        ) : (
        <div className="flex items-center gap-4">
          <div className="h-32 w-32 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={32}
                  outerRadius={52}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {chartData.map((d) => (
                    <Cell key={d.name} fill={d.color.main} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {chartData.map((d) => (
              <div key={d.name} className="flex items-center gap-2.5">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-md"
                  style={{ backgroundColor: d.color.bg }}
                >
                  <d.icon className="h-3.5 w-3.5" style={{ color: d.color.main }} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{d.name}</p>
                  <p className="text-sm font-semibold">{d.value} <span className="text-xs font-normal text-muted-foreground">({Math.round((d.value / total) * 100)}%)</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
        )}
      </CardContent>
    </Card>
  )
}
