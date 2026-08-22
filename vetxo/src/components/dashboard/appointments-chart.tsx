"use client"

import { useMemo } from "react"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAppointments } from "@/hooks/queries/use-appointments"

const dayLabels: Record<string, string> = {
  "0": "Dom", "1": "Lun", "2": "Mar", "3": "Mié",
  "4": "Jue", "5": "Vie", "6": "Sáb",
}

export function AppointmentsChart() {
  const { data: citasRes } = useAppointments({ page: 1, limit: 100 })

  const chartData = useMemo(() => {
    const citas = citasRes?.data?.data ?? []
    const dayMap: Record<string, number> = {}

    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      dayMap[key] = 0
    }

    citas.forEach((c) => {
      const dateKey = c.fecha?.slice(0, 10)
      if (dateKey && dateKey in dayMap) {
        dayMap[dateKey]++
      }
    })

    return Object.entries(dayMap).map(([date, count]) => {
      const d = new Date(date)
      return {
        date,
        label: `${dayLabels[d.getDay().toString()]}`,
        citas: count,
      }
    })
  }, [citasRes])

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-heading">Tendencia de Citas</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#622ed7" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#622ed7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#d0d5dd" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #d0d5dd",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
              />
              <Area
                type="monotone"
                dataKey="citas"
                stroke="#622ed7"
                strokeWidth={2}
                fill="url(#areaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
