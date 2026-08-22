"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  PawPrint, Calendar, Clock, AlertTriangle, TrendingUp,
  Syringe, Dog, Cat, ArrowRight, Loader2, Plus, Stethoscope, Pill, Settings, FileText,
} from "lucide-react"
import { PageContainer } from "@/components/layout/page-container"
import { formatTime12h } from "@/lib/utils"
import { useDashboardStats } from "@/hooks/queries/use-dashboard"
import { useAppointments } from "@/hooks/queries/use-appointments"
import { usePatients } from "@/hooks/queries/use-patients"
import { useMedications } from "@/hooks/queries/use-medications"
import { useAuthStore } from "@/stores/auth-store"
import { useSedeStore } from "@/stores/sede-store"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { AppointmentsChart } from "@/components/dashboard/appointments-chart"
import { SpeciesChart } from "@/components/dashboard/species-chart"
import { DayAppointments } from "@/components/dashboard/day-appointments"
import { WeekdayChart } from "@/components/dashboard/weekday-chart"
import { AnimatedCounter } from "@/components/dashboard/animated-counter"
import { Slideshow } from "@/components/dashboard/slideshow"

const statusStyles: Record<string, string> = {
  confirmada: "bg-chart-5/10 text-chart-5 border-chart-5/20",
  pendiente: "bg-chart-2/10 text-chart-2 border-chart-2/20",
  cerrada: "bg-muted text-muted-foreground border-border",
  cancelada: "bg-destructive/10 text-destructive border-destructive/20",
}

const statusLabels: Record<string, string> = {
  confirmada: "Confirmada",
  pendiente: "Pendiente",
  cerrada: "Cerrada",
  cancelada: "Cancelada",
}

const quickActions = [
  { label: "Nuevo Paciente", href: "/pacientes/nuevo", icon: Plus, desc: "Registrar una mascota" },
  { label: "Nueva Cita", href: "/citas", icon: Calendar, desc: "Agendar consulta" },
  { label: "Nueva Visita", href: "/historiales", icon: Stethoscope, desc: "Registrar visita" },
  { label: "Medicamentos", href: "/medicamentos", icon: Pill, desc: "Gestionar stock" },
]

export default function DashboardPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const user = useAuthStore((s) => s.user)
  const setupRequired = searchParams.get("setup") === "1"
  const { data: statsRes, isLoading: statsLoading } = useDashboardStats()
  const todayStr = (() => {
    const d = new Date()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${m}-${day}`
  })()
  const { data: citasRes } = useAppointments({ page: 1, limit: 5, fechaInicio: todayStr })
  const { data: pacientesRes } = usePatients({ page: 1, limit: 6 })
  const { data: stockRes } = useMedications({ stockBajo: true, page: 1, limit: 5 })

  const stats = statsRes?.data
  const citas = citasRes?.data?.data ?? []
  const pacientes = pacientesRes?.data?.data ?? []
  const stockBajo = stockRes?.data?.data ?? []
  const { canAccess } = usePlanFeatures()
  const { activeSedeId, sedes } = useSedeStore()
  const activeSede = sedes.find((s) => s.sedeId === activeSedeId)

  const statCards = [
    {
      title: "Total Pacientes",
      value: stats?.totalPacientes ?? 0,
      change: `+${stats?.pacientesEsteMes ?? 0} este mes`,
      icon: PawPrint,
      gradient: "from-primary/10 to-primary/5",
      color: "text-primary",
      bg: "bg-primary/10",
      bgImage: "images/two.png",
      prefix: "",
    },
    {
      title: "Citas Hoy",
      value: stats?.citasHoy ?? 0,
      change: `${stats?.citasPendientesHoy ?? 0} pendientes`,
      icon: Calendar,
      gradient: "from-primary/10 to-primary/5",
      color: "text-primary",
      bg: "bg-primary/10",
      bgImage: "images/one.png",
      prefix: "",
    },
    // {
    //   title: "Ingresos (hoy)",
    //   value: stats?.ingresosHoy ?? 0,
    //   change: `S/ ${(stats?.ingresosSemana ?? 0).toLocaleString("es-PE")} esta semana`,
    //   icon: TrendingUp,
    //   gradient: "from-emerald-500/10 to-emerald-500/5",
    //   color: "text-emerald-600 dark:text-emerald-400",
    //   bg: "bg-emerald-500/10",
    //   bgImage: "/images/ingresos.png",
    //   prefix: "S/ ",
    // },
    {
      title: "Historiales",
      value: stats?.totalHistoriales ?? 0,
      change: "Registros clínicos",
      icon: FileText,
      gradient: "from-primary/10 to-primary/5",
      color: "text-primary",
      bg: "bg-primary/10",
      bgImage: "images/four.png",
      prefix: "",
    },
    {
      title: "Stock Bajo",
      value: stats?.stockBajo ?? 0,
      change: "Medicamentos",
      icon: AlertTriangle,
      gradient: "from-destructive/10 to-destructive/5",
      color: "text-primary",
      bg: "bg-destructive/10",
      bgImage: "images/three.png",
      prefix: "",
    },
  ]

  return (
    <PageContainer noPadding className="space-y-0">
    <div className="grid grid-cols-[2.8fr_1.2fr] w-full">
      <div className="space-y-6 p-6">
        {setupRequired && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 lg:p-6">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-amber-500/10 p-2">
                <Settings className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-heading font-semibold">Completa la configuración de tu clínica</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Para empezar a usar Vetxo, necesitas agregar los datos de tu clínica en Configuraciones.
                </p>
                <Button
                  size="sm"
                  className="mt-3 gap-2"
                  onClick={() => router.push("/configuraciones")}
                >
                  <Settings className="h-4 w-4" />
                  Ir a Configuraciones
                </Button>
              </div>
            </div>
          </div>
        )}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border border-border/50 p-6 lg:p-8">
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none select-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 10c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5zm0 30c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5zM10 30c0 3-2 5-5 5s-5-2-5-5 2-5 5-5 5 2 5 5zm40 0c0 3 2 5 5 5s5-2 5-5-2-5-5-5-5 2-5 5z' fill='currentColor'/%3E%3C/svg%3E")`,
              backgroundSize: "60px 60px",
            }}
          />
          <div className="relative">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Bienvenido de nuevo, {user?.nombre?.split(" ")[0]  ?? "Usuario"}
            </h2>
            {canAccess("multiSede") && activeSede && (
              <p className="mt-1 text-sm text-muted-foreground">
                {activeSede.nombre}
              </p>
            )}
          </div>
        </div>

        {/* <div className="flex flex-wrap items-center gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon
            return (
              <Button
                key={action.label}
                variant="outline"
                size="sm"
                className="gap-2 border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all"
                onClick={() => router.push(action.href)}
              >
                <Icon className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">{action.desc}</span>
                <span className="sm:hidden">{action.label}</span>
              </Button>
            )
          })}
        </div> */}

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
          {statCards.map((stat) => {
            const Icon = stat.icon
            return (
              <Card
                key={stat.title}
                className="relative border-border/50 overflow-hidden pt-0 h-40"
                style={stat.bgImage ? { backgroundImage: `url(${stat.bgImage})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
              >
                {/* {stat.bgImage && (
                  <div className="absolute inset-0 bg-gradient-to-r from-white/50 to-transparent pointer-events-none" />
                )} */}
                <div className="relative">
                  <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4">
                    <CardTitle className="text-lg font-medium text-foreground">
                      {stat.title}
                    </CardTitle>
                    {/* <div className={`rounded-lg ${stat.bg} p-2.5`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} />
                    </div> */}
                  </CardHeader>
                  <CardContent className="pt-5">
                    {statsLoading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    ) : (
                      <>
                        <div className="text-5xl font-bold text-primary">
                          <AnimatedCounter value={stat.value} prefix={stat.prefix} />
                        </div>
                        {/* <p className="mt-2 text-sm text-foreground/70">
                          <TrendingUp className="mr-1 inline h-3.5 w-3.5 text-primary" />
                          {stat.change}
                        </p> */}
                      </>
                    )}
                  </CardContent>
                </div>
              </Card>
            )
          })}
        </div>

        {/* <div className="grid gap-4 lg:grid-cols-6">
          <div className="lg:col-span-3 space-y-6">
            <AppointmentsChart />
            <WeekdayChart />
          </div>
          <div className="lg:col-span-3 space-y-6">
            
            <SpeciesChart />
          </div>
        </div> */}

        <div className="grid gap-4 lg:grid-cols-7">
          <Card className="border-border/50 lg:col-span-4">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading">
                Próximas Citas
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => router.push("/citas")}
              >
                Ver todas
                <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {citas.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No hay citas próximas
                  </p>
                )}
                {citas.map((cita) => (
                  <div
                    key={cita.id}
                    className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border border-border">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {cita.paciente?.nombre?.[0] ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">
                          {cita.paciente?.nombre ?? "—"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cita.paciente?.dueno ?? "—"} — {cita.motivo}
                        </p>
                        {cita.veterinario?.nombre && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Stethoscope className="h-3 w-3" />
                            {cita.veterinario.nombre}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-muted-foreground">
                        {formatTime12h(cita.hora)}
                      </span>
                      <Badge
                        variant="outline"
                        className={`border text-xs ${statusStyles[cita.estado] ?? ""}`}
                      >
                        {statusLabels[cita.estado] ?? cita.estado}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading">
                Últimos Pacientes
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => router.push("/pacientes")}
              >
                Ver todos
                <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pacientes.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No hay pacientes registrados
                  </p>
                )}
                {pacientes.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 border-b border-border/50 pb-3 last:border-0 last:pb-0"
                  >
                    <Avatar className="h-9 w-9 border border-border">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {p.nombre[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.nombre}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.especie === "perro" ? "Perro" : "Gato"} · {p.raza}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.especie === "perro" ? (
                        <Dog className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <Cat className="h-3.5 w-3.5 text-primary" />
                      )}
                      <span className="text-xs text-muted-foreground">{p.dueno}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>

        </div>

        <Slideshow />

        {stockBajo.length > 0 && (
          <Card className="border-border/50 border-rose-500/20">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-rose-500/10 p-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                </div>
                <CardTitle className="text-sm font-heading">Stock Bajo</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => router.push("/medicamentos")}
              >
                Gestionar
                <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stockBajo.slice(0, 5).map((med: any) => (
                  <div
                    key={med.id}
                    className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{med.nombre}</p>
                      <p className="text-xs text-muted-foreground">{med.presentacion ?? ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{med.stock}</p>
                      <p className="text-[10px] text-muted-foreground">/{med.stockMinimo} mín</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      <div className="bg-[#162635]">
        <div className="h-80" style={{ backgroundColor: "#cfe2f3", backgroundImage: `url(/images/general-two.png)`, backgroundSize: "cover", backgroundPosition: "bottom", backgroundRepeat: "no-repeat" }}>
          
        </div>
          <section className="space-y-6 p-6">
          <DayAppointments />
          <SpeciesChart />
          <AppointmentsChart />
          <WeekdayChart />
        </section>
      </div>
    </div>
    </PageContainer>
  )
}
