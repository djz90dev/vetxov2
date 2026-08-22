"use client"

import { useState, useEffect, useCallback } from "react"
import {
  ChevronLeft, ChevronRight, PawPrint, Calendar, FileText, Pill,
  BarChart3, Search, Clock, AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Slide {
  id: string
  label: string
  icon: React.ElementType
  caption: string
  description: string
  content: React.ReactNode
}

const slides: Slide[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart3,
    caption: "Panel principal con métricas en tiempo real",
    description:
      "Visualiza de un vistazo las estadísticas clave de tu clínica: pacientes activos, citas del día, próximas atenciones y alertas de inventario. Los gráficos semanales te ayudan a identificar tendencias.",
    content: (
      <div className="p-4 md:p-6 space-y-3">
        <div className="grid grid-cols-4 gap-3">
          {[
            { value: "128", label: "Pacientes", color: "text-primary" },
            { value: "24", label: "Citas Hoy", color: "text-chart-4" },
            { value: "12", label: "Próximas", color: "text-chart-2" },
            { value: "3", label: "Stock Bajo", color: "text-destructive" },
          ].map((s) => (
            <div key={s.label} className="h-20 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm flex items-center justify-center">
              <div className="text-center">
                <div className={cn("text-lg font-bold", s.color)}>{s.value}</div>
                <div className="text-[10px] text-muted-foreground">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="col-span-2 h-36 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm flex flex-col items-center justify-center gap-2 p-4">
            <div className="flex items-end gap-2 h-16 w-full justify-center">
              {[40, 65, 45, 80, 55, 70, 90].map((h, i) => (
                <div key={i} style={{ height: `${h}%` }} className="w-6 rounded-t bg-primary/40" />
              ))}
            </div>
            <span className="text-[10px] text-muted-foreground">Citas de la semana</span>
          </div>
          <div className="h-36 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm flex flex-col items-center justify-center gap-2 p-4">
            <div className="grid grid-cols-7 gap-1">
              {["DO", "LU", "MA", "MI", "JU", "VI", "SA"].map((d, i) => (
                <div key={d} className="flex flex-col items-center">
                  <span className="text-[8px] text-muted-foreground">{d}</span>
                  <span className={cn("text-xs", [2, 5, 0, 3, 1, 0, 4][i] > 0 ? "text-primary font-medium" : "text-muted-foreground/30")}>
                    {[2, 5, 0, 3, 1, 0, 4][i] > 0 ? [2, 5, 0, 3, 1, 0, 4][i] : "—"}
                  </span>
                </div>
              ))}
            </div>
            <span className="text-[10px] text-muted-foreground">Vista rápida</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground border-t border-border/30 pt-3">
          <span className="flex items-center gap-1.5"><PawPrint className="h-3 w-3" /> Pacientes</span>
          <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Citas</span>
          <span className="flex items-center gap-1.5"><FileText className="h-3 w-3" /> Historiales</span>
        </div>
      </div>
    ),
  },
  {
    id: "pacientes",
    label: "Pacientes",
    icon: PawPrint,
    caption: "Gestión completa de pacientes",
    description:
      "Registra, busca y filtra pacientes por especie, raza o propietario. Accede rápidamente al historial clínico completo de cada mascota desde una interfaz clara y ordenada.",
    content: (
      <div className="p-4 md:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <div className="h-9 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm pl-9 pr-3 flex items-center text-xs text-muted-foreground">
              Buscar paciente...
            </div>
          </div>
          <div className="flex gap-1">
            {["Todos", "Perros", "Gatos"].map((t) => (
              <div key={t} className={cn("h-9 px-3 rounded-lg border text-xs flex items-center", t === "Todos" ? "bg-primary text-primary-foreground border-primary" : "bg-white dark:bg-card border-border/30 text-muted-foreground")}>
                {t}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border/30 bg-white dark:bg-card overflow-hidden shadow-sm">
          {[
            { name: "Luna", especie: "Perro", raza: "Golden", dueno: "María García" },
            { name: "Simba", especie: "Gato", raza: "Persa", dueno: "Carlos López" },
            { name: "Max", especie: "Perro", raza: "Pastor Alemán", dueno: "Ana Torres" },
            { name: "Bella", especie: "Perro", raza: "Poodle", dueno: "Pedro Sánchez" },
          ].map((p, i) => (
            <div key={i} className={cn("flex items-center gap-3 px-4 py-2.5", i > 0 && "border-t border-border/20")}>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                {p.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.especie} · {p.raza}</p>
              </div>
              <span className="text-xs text-muted-foreground">{p.dueno}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "citas",
    label: "Citas",
    icon: Calendar,
    caption: "Agenda interactiva con calendario",
    description:
      "Calendarización visual con vista mensual y detalle por día. Cada cita muestra hora, paciente, motivo y estado. Navegación rápida para una gestión eficiente del tiempo.",
    content: (
      <div className="p-4 md:p-6 space-y-3">
        <div className="grid grid-cols-7 gap-1 rounded-lg border border-border/30 bg-white dark:bg-card shadow-sm p-3">
          {["DO", "LU", "MA", "MI", "JU", "VI", "SA"].map((d) => (
            <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">{d}</div>
          ))}
          {Array.from({ length: 31 }, (_, i) => {
            const day = i + 1
            const hasCitas = [3, 7, 12, 15, 18, 22, 25, 28].includes(day)
            const isToday = day === 15
            return (
              <div key={day} className={cn(
                "text-center text-xs py-1.5 rounded-md",
                isToday && "bg-primary text-primary-foreground font-bold",
                hasCitas && !isToday && "text-foreground font-medium",
                !hasCitas && !isToday && "text-muted-foreground/30",
              )}>
                {day}
                {hasCitas && !isToday && <div className="mx-auto mt-0.5 h-1 w-1 rounded-full bg-primary" />}
              </div>
            )
          })}
        </div>
        <div className="rounded-lg border border-border/30 bg-white dark:bg-card shadow-sm divide-y divide-border/20">
          {[
            { hora: "09:00", paciente: "Luna", motivo: "Vacunación", estado: "confirmada" },
            { hora: "10:30", paciente: "Simba", motivo: "Revisión general", estado: "pendiente" },
            { hora: "11:00", paciente: "Max", motivo: "Desparasitación", estado: "confirmada" },
            { hora: "15:30", paciente: "Bella", motivo: "Control", estado: "pendiente" },
          ].map((c, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-sm font-medium w-12">{c.hora}</span>
              <span className="text-sm flex-1">{c.paciente} — {c.motivo}</span>
              <span className={cn(
                "text-[10px] font-medium px-2 py-0.5 rounded-full",
                c.estado === "confirmada" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
              )}>
                {c.estado === "confirmada" ? "Confirmada" : "Pendiente"}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "historiales",
    label: "Historiales",
    icon: FileText,
    caption: "Historial clínico con línea de tiempo",
    description:
      "Cada visita, tratamiento y prescripción queda registrado y ordenado cronológicamente. Accede a diagnósticos, notas del veterinario y recetas desde un solo lugar.",
    content: (
      <div className="p-4 md:p-6 space-y-3">
        <div className="flex items-center gap-3 rounded-lg border border-border/30 bg-white dark:bg-card shadow-sm p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <PawPrint className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold">Luna</p>
            <p className="text-xs text-muted-foreground">Perro · Golden Retriever · Dueño: María García</p>
          </div>
          <div className="hidden sm:flex gap-1">
            {["Historial", "Tratamientos", "Recetas"].map((t, i) => (
              <div key={t} className={cn(
                "px-3 py-1.5 rounded-lg text-[10px] font-medium",
                i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}>
                {t}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border/30 bg-white dark:bg-card shadow-sm divide-y divide-border/20">
          {[
            { fecha: "15/06/2026", motivo: "Vacunación", diag: "Saludable — Vacuna aplicada", vet: "Dra. Torres" },
            { fecha: "02/05/2026", motivo: "Revisión", diag: "Infección ótica — tratamiento recetado", vet: "Dr. López" },
            { fecha: "10/03/2026", motivo: "Control", diag: "Peso saludable, continuar dieta", vet: "Dra. Torres" },
          ].map((v, i) => (
            <div key={i} className="px-4 py-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-primary">{v.fecha}</span>
                <span className="text-[10px] text-muted-foreground">{v.vet}</span>
              </div>
              <p className="text-sm font-medium">{v.motivo}</p>
              <p className="text-xs text-muted-foreground">{v.diag}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "medicamentos",
    label: "Medicamentos",
    icon: Pill,
    caption: "Control de inventario con alertas inteligentes",
    description:
      "Administra tu farmacia veterinaria con control de stock, precios y laboratorios. Alertas automáticas cuando un medicamento está por debajo del mínimo para que nunca falte lo esencial.",
    content: (
      <div className="p-4 md:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <div className="h-9 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm pl-9 pr-3 flex items-center text-xs text-muted-foreground">
              Buscar medicamento...
            </div>
          </div>
          <div className="h-9 px-3 rounded-lg bg-white dark:bg-card border border-border/30 shadow-sm flex items-center text-xs text-muted-foreground gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
            Stock bajo
          </div>
        </div>
        <div className="rounded-lg border border-border/30 bg-white dark:bg-card overflow-hidden shadow-sm">
          <div className="grid grid-cols-5 gap-2 px-4 py-2 text-[10px] font-medium text-muted-foreground bg-muted/50">
            <span>Medicamento</span>
            <span>Presentación</span>
            <span>Laboratorio</span>
            <span>Stock</span>
            <span>Precio</span>
          </div>
          {[
            { name: "Amoxicilina", pres: "500mg", lab: "Farmvet", stock: 45, precio: "S/ 25" },
            { name: "Carprofeno", pres: "100mg", lab: "Vetpharma", stock: 2, precio: "S/ 48" },
            { name: "Meloxicam", pres: "Suspensión", lab: "Agrovet", stock: 18, precio: "S/ 32" },
            { name: "Doxiciclina", pres: "200mg", lab: "Farmvet", stock: 0, precio: "S/ 38" },
          ].map((m, i) => (
            <div key={i} className={cn("grid grid-cols-5 gap-2 px-4 py-2.5", i > 0 && "border-t border-border/20")}>
              <span className="text-sm font-medium">{m.name}</span>
              <span className="text-sm text-muted-foreground">{m.pres}</span>
              <span className="text-sm text-muted-foreground">{m.lab}</span>
              <span className={cn("text-sm font-medium", m.stock <= 3 ? "text-destructive" : "text-muted-foreground")}>
                {m.stock}
              </span>
              <span className="text-sm text-muted-foreground">{m.precio}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
]

export function Slideshow() {
  const [current, setCurrent] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const next = useCallback(() => setCurrent((p) => (p + 1) % slides.length), [])
  const prev = useCallback(() => setCurrent((p) => (p - 1 + slides.length) % slides.length), [])

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(next, 6000)
    return () => clearInterval(timer)
  }, [next, isPaused])

  const slide = slides[current]

  return (
    <div
      className="rounded-xl border border-border/50 bg-card shadow-xl shadow-primary/5 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-500 shadow-sm" />
          <div className="h-3 w-3 rounded-full bg-yellow-500 shadow-sm" />
          <div className="h-3 w-3 rounded-full bg-green-500 shadow-sm" />
          <span className="ml-2 text-xs text-muted-foreground">Vetxo — {slide.label}</span>
        </div>
        <div className="flex items-center gap-2">
          {slides.map((s, i) => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                onClick={() => setCurrent(i)}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
                  i === current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-3 relative">
          <div className="relative min-h-[300px]">
            {slides.map((s, i) => (
              <div
                key={s.id}
                className={cn(
                  "transition-opacity duration-500 absolute inset-0",
                  i === current ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0",
                )}
              >
                {s.content}
              </div>
            ))}
          </div>

          <button
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 dark:bg-card/90 border border-border shadow-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 dark:bg-card/90 border border-border shadow-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="md:col-span-2 border-t md:border-t-0 md:border-l border-border/50 bg-muted/20 p-6 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary mb-3 w-fit">
            <slide.icon className="h-3.5 w-3.5" />
            {slide.label}
          </div>
          <h3 className="font-heading text-lg font-semibold mb-2">{slide.caption}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{slide.description}</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5 border-t border-border/50 px-4 py-2.5">
        {slides.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setCurrent(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === current ? "w-6 bg-primary" : "w-1.5 bg-border hover:bg-muted-foreground/50",
            )}
          />
        ))}
      </div>
    </div>
  )
}
