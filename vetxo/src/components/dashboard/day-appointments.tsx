"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, CalendarDays, Syringe, Scissors } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAppointments } from "@/hooks/queries/use-appointments"
import { useCitasPeluqueria } from "@/hooks/queries/use-citas-peluqueria"
import { formatTime12h } from "@/lib/utils"

const dayNames = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

const statusStyles: Record<string, string> = {
  confirmada: "bg-chart-5/10 text-chart-5 border-chart-5/20",
  pendiente: "bg-chart-2/10 text-chart-2 border-chart-2/20",
  cerrada: "bg-muted text-muted-foreground border-border",
  cancelada: "bg-destructive/10 text-destructive border-destructive/20",
  completada: "bg-green-100 text-green-700 border-green-200",
}

const statusLabels: Record<string, string> = {
  confirmada: "Confirmada",
  pendiente: "Pendiente",
  cerrada: "Cerrada",
  cancelada: "Cancelada",
  completada: "Completada",
}

interface DayItem {
  id: string
  tipo: "medica" | "peluqueria"
  pacienteNombre: string
  dueno: string
  descripcion: string
  hora: string
  estado: string
}

export function DayAppointments() {
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const { data: citasRes } = useAppointments({ page: 1, limit: 100 })
  const { data: pelRes } = useCitasPeluqueria({ limit: 100 })

  const citas = citasRes?.data?.data ?? []
  const pelCitas = pelRes?.data?.data ?? []
  const dayStr = selectedDate.toLocaleDateString("en-CA")

  const dayCitas: DayItem[] = useMemo(() => {
    const items: DayItem[] = []
    citas.filter((c) => (c.fecha ?? "").slice(0, 10) === dayStr).forEach((c) => {
      items.push({
        id: c.id, tipo: "medica",
        pacienteNombre: c.paciente?.nombre ?? "—",
        dueno: c.paciente?.dueno ?? "",
        descripcion: c.motivo,
        hora: c.hora, estado: c.estado,
      })
    })
    pelCitas.filter((c) => (c.fecha ?? "").slice(0, 10) === dayStr).forEach((c) => {
      items.push({
        id: c.id, tipo: "peluqueria",
        pacienteNombre: c.paciente?.nombre ?? "—",
        dueno: c.paciente?.dueno ?? "",
        descripcion: c.servicio?.nombre ?? "Peluquería",
        hora: c.hora, estado: c.estado,
      })
    })
    items.sort((a, b) => a.hora.localeCompare(b.hora))
    return items
  }, [citas, pelCitas, dayStr])

  const datesWithCitas = useMemo(() => {
    const set = new Set<string>()
    citas.forEach((c) => { const d = (c.fecha ?? "").slice(0, 10); if (d) set.add(d) })
    pelCitas.forEach((c) => { const d = (c.fecha ?? "").slice(0, 10); if (d) set.add(d) })
    return set
  }, [citas, pelCitas])

  function goToDate(d: Date) { setSelectedDate(d) }

  function prevDay() { setSelectedDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)) }

  function nextDay() { setSelectedDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) }

  const isToday = dayStr === new Date().toLocaleDateString("en-CA")
  const dayName = dayNames[selectedDate.getDay()]
  const monthName = monthNames[selectedDate.getMonth()]

  const year = selectedDate.getFullYear()
  const month = selectedDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayStr = new Date().toLocaleDateString("en-CA")

  const calendarDays = useMemo(() => {
    const days: { date: Date; day: number; hasCita: boolean; isCurrentMonth: boolean }[] = []
    for (let i = 0; i < firstDayOfMonth; i++) {
      const d = new Date(year, month, -firstDayOfMonth + i + 1)
      days.push({ date: d, day: d.getDate(), hasCita: false, isCurrentMonth: false })
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i)
      days.push({ date: d, day: i, hasCita: datesWithCitas.has(d.toLocaleDateString("en-CA")), isCurrentMonth: true })
    }
    const remaining = 7 - (days.length % 7)
    if (remaining < 7) {
      for (let i = 1; i <= remaining; i++) {
        const d = new Date(year, month + 1, i)
        days.push({ date: d, day: d.getDate(), hasCita: false, isCurrentMonth: false })
      }
    }
    return days
  }, [year, month, firstDayOfMonth, daysInMonth, datesWithCitas])

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-heading">Citas del Día</CardTitle>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => setSelectedDate(new Date())}>
            <CalendarDays className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={prevDay}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center">
            <p className="text-sm font-semibold">{dayName}{isToday ? " (Hoy)" : ""}</p>
            <p className="text-xs text-muted-foreground">{selectedDate.getDate()} de {monthName} {selectedDate.getFullYear()}</p>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={nextDay}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-3">
          <div className="grid grid-cols-7 gap-0 text-center">
            {["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"].map((d) => (
              <span key={d} className="text-[10px] font-medium text-muted-foreground/50 py-1">{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0">
            {calendarDays.map((d, i) => {
              const ds = d.date.toLocaleDateString("en-CA")
              const isSelected = ds === dayStr
              const isTodayDay = ds === todayStr
              return (
                <button
                  key={i} type="button" onClick={() => goToDate(d.date)}
                  className={cn(
                    "relative flex flex-col items-center justify-center py-1 text-xs transition-colors rounded-sm",
                    !d.isCurrentMonth && "text-muted-foreground/20",
                    d.isCurrentMonth && !isSelected && "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                    isSelected && "bg-primary text-primary-foreground font-medium",
                  )}
                >
                  <span>{d.day}</span>
                  {d.hasCita && d.isCurrentMonth && (
                    <span className={cn("mt-px h-1 w-1 rounded-full", isSelected ? "bg-primary-foreground" : "bg-primary")} />
                  )}
                  {isTodayDay && !isSelected && (
                    <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-sidebar-foreground/40" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {dayCitas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No hay citas para este día</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {dayCitas.map((item) => (
              <div key={`${item.tipo}-${item.id}`} className="flex items-center gap-3 rounded-lg border border-border/50 p-2.5">
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarFallback className={cn(
                    item.tipo === "peluqueria" ? "bg-amber-100 text-amber-700" : "bg-primary/10 text-primary",
                    "text-[10px]",
                  )}>
                    {item.tipo === "peluqueria" ? <Scissors className="h-3.5 w-3.5" /> : <Syringe className="h-3.5 w-3.5" />}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.pacienteNombre}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {item.tipo === "peluqueria" && <Scissors className="h-3 w-3 inline mr-1" />}
                    {item.descripcion}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-medium">{formatTime12h(item.hora)}</p>
                  <Badge variant="outline" className={`mt-0.5 border text-[10px] h-5 px-1.5 ${statusStyles[item.estado] ?? ""}`}>
                    {statusLabels[item.estado] ?? item.estado}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
