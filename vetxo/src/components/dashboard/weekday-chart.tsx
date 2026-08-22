"use client"

import { useMemo } from "react"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAppointments } from "@/hooks/queries/use-appointments"

const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]

export function WeekdayChart() {
  const { data: citasRes } = useAppointments({ page: 1, limit: 100 })

  const chartData = useMemo(() => {
    const citas = citasRes?.data?.data ?? []
    const dayCount = [0, 0, 0, 0, 0, 0, 0]
    let total = 0

    citas.forEach((c) => {
      if (c.fecha) {
        const d = new Date(c.fecha)
        dayCount[d.getDay()]++
        total++
      }
    })

    if (total === 0) return []

    const maxVal = Math.max(...dayCount, 1)
    return dayNames.map((name, i) => ({
      day: name,
      citas: dayCount[i],
      pct: Math.round((dayCount[i] / maxVal) * 100),
    }))
  }, [citasRes])

  if (chartData.length === 0) return null

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-heading">Citas por Día de la Semana</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value} cita${Number(value) !== 1 ? "s" : ""}`, "Total"]}
              />
              <Bar
                dataKey="citas"
                fill="#622ed7"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
