"use client"

import { useState, useEffect } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import {
  Plus,
  Syringe,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pen,
  Loader2,
  MessageCircle,
  UserPlus,
  Stethoscope,
  PawPrint,
} from "lucide-react"
import Link from "next/link"
import { format, parse } from "date-fns"
import { es } from "date-fns/locale"
import {
  useAppointments,
  useCreateAppointment,
  useUpdateAppointment,
  useDeleteAppointment,
} from "@/hooks/queries/use-appointments"
import { usePatients } from "@/hooks/queries/use-patients"
import { useUsers } from "@/hooks/queries/use-users"
import { useClinicConfig } from "@/hooks/queries/use-clinic-config"
import { useModulos } from "@/hooks/queries/use-modulos"
import type { CitaAPI } from "@/types/api"
import { TEMPLATES_POR_DEFECTO, resolveTemplate, openWhatsApp } from "@/lib/whatsapp-links"
import { PageContainer } from "@/components/layout/page-container"
import { formatTime12h } from "@/lib/utils"

const statusStyles: Record<string, string> = {
  confirmada:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-400",
  pendiente:
    "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-400",
  cerrada: "border-border bg-muted text-muted-foreground",
  cancelada:
    "border-red-500/20 bg-red-500/10 text-red-600 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-400",
}

const statusLabels: Record<string, string> = {
  confirmada: "Confirmada",
  pendiente: "Pendiente",
  cerrada: "Cerrada",
  cancelada: "Cancelada",
}

const DAY_KEYS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]

function getDayKey(date: Date): string {
  return DAY_KEYS[date.getDay()]
}

function generateTimeSlots(inicio: string, fin: string, duracionMin: number = 30): string[] {
  const [startH, startM] = inicio.split(":").map(Number)
  const [endH, endM] = fin.split(":").map(Number)
  const startTotal = startH * 60 + startM
  const endTotal = endH * 60 + endM
  const slots: string[] = []
  for (let m = startTotal; m + duracionMin <= endTotal; m += duracionMin) {
    const h = Math.floor(m / 60)
    const min = m % 60
    slots.push(`${h.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`)
  }
  return slots
}

export default function CitasPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date()
  )
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editingAppt, setEditingAppt] = useState<CitaAPI | null>(null)
  const [month, setMonth] = useState<Date>(new Date())

  const { data, isLoading } = useAppointments({ limit: 100 })
  const createMutation = useCreateAppointment()
  const updateMutation = useUpdateAppointment()
  const deleteMutation = useDeleteAppointment()
  const { data: configRes } = useClinicConfig()
  const horario = configRes?.data?.horario ?? {}
  const promedioTiempo = configRes?.data?.promedioTiempoPorPaciente ?? 30
  const { data: modulosRes } = useModulos()
  const wspActivo = modulosRes?.data?.activos?.includes("recordatorios_whatsapp") ?? false
  const wspTemplates = configRes?.data?.recordatoriosWhatsapp ?? {}

  const citas = data?.data?.data ?? []

  function getDateString(d: Date): string {
    return format(d, "yyyy-MM-dd")
  }

  const dayAppts = selectedDate
    ? citas.filter(
        (a) => a.fecha?.slice(0, 10) === getDateString(selectedDate)
      )
    : []

  const busyDays = citas.reduce((acc, a) => {
    if (a.fecha) acc.add(a.fecha.slice(0, 10))
    return acc
  }, new Set<string>())

  function handleEditAppt(data: { id: string } & Partial<CitaAPI>) {
    const { id, ...rest } = data
    updateMutation.mutate(
      { id, data: rest },
      {
        onSuccess: () => {
          toast.success("Cita actualizada correctamente")
          setEditOpen(false)
          setEditingAppt(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar la cita")),
      },
    )
  }

  function handleDeleteAppt(id: string) {
    deleteMutation.mutate(id, {
      onSuccess: () => toast.success("Cita cancelada"),
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al cancelar la cita")),
    })
  }

  function handleCreateAppt(data: {
    pacienteId: string
    pacienteNombre: string
    dueno: string
    motivo: string
    fecha: string
    hora: string
    estado: "confirmada" | "pendiente" | "cerrada" | "cancelada"
    veterinarioId?: string
  }) {
    createMutation.mutate(data, {
      onSuccess: () => {
        toast.success("Cita creada correctamente")
        setCreateOpen(false)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la cita")),
    })
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        {/* <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Citas
          </h2>
          <p className="text-xl text-muted-foreground">
            Gestiona las citas de la clínica
          </p>
        </div> */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Cita
          </DialogTrigger>
          {createOpen && (
            <CreateDialogContent
              preselectedDate={
                selectedDate ? getDateString(selectedDate) : ""
              }
              horario={horario}
              promedioTiempo={promedioTiempo}
              citas={citas}
              onSave={handleCreateAppt}
              loading={createMutation.isPending}
            />
          )}
        </Dialog>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          {editingAppt && (
            <EditDialogContent
              appointment={editingAppt}
              horario={horario}
              promedioTiempo={promedioTiempo}
              citas={citas}
              onSave={handleEditAppt}
              loading={updateMutation.isPending}
            />
          )}
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="border-border/50 lg:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <CardTitle className="text-xl font-heading tracking-tight">
                  {format(month, "MMMM", { locale: es })}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {format(month, "yyyy")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() =>
                    setMonth(
                      (m) =>
                        new Date(m.getFullYear(), m.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() =>
                    setMonth(
                      (m) =>
                        new Date(m.getFullYear(), m.getMonth() + 1, 1)
                    )
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ModernCalendar
              month={month}
              selectedDate={selectedDate}
              busyDays={busyDays}
              citas={citas}
              horario={horario}
              onSelectDate={setSelectedDate}
              getDateString={getDateString}
            />
            <div className="mt-5 flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span>Con citas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30" />
                <span>Disponible</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/10 border border-muted-foreground/20" />
                <span>Inactivo</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading">
              {selectedDate ? (
                <span className="capitalize">
                  {format(selectedDate, "EEEE, d 'de' MMMM yyyy", {
                    locale: es,
                  })}
                </span>
              ) : (
                "Selecciona un día"
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-3">
                {!selectedDate && (
                  <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                    Selecciona un día en el calendario para ver las citas
                  </div>
                )}
                {selectedDate && dayAppts.length === 0 && (
                  <div className="flex h-32 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
                    <span>No hay citas para este día</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateOpen(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Programar una cita
                    </Button>
                  </div>
                )}
                {dayAppts.length > 0 && (
                  <div className="space-y-2">
                    {dayAppts
                      .sort((a, b) => a.hora.localeCompare(b.hora))
                      .map((apt) => (
                        <div
                          key={apt.id}
                          className="group flex items-center justify-between rounded-lg border border-border/50 p-3 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-full ${
                                apt.estado === "pendiente"
                                  ? "bg-amber-500/10"
                                  : apt.estado === "cerrada"
                                    ? "bg-muted"
                                    : "bg-primary/10"
                              }`}
                            >
                              <Syringe
                                className={`h-4 w-4 ${
                                  apt.estado === "pendiente"
                                    ? "text-amber-500"
                                    : apt.estado === "cerrada"
                                      ? "text-muted-foreground"
                                      : "text-primary"
                                }`}
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium">
                                  {apt.paciente?.nombre ?? "—"}
                                </p>
                                <span className="text-xs text-muted-foreground">
                                  — {apt.paciente?.dueno ?? "—"}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {apt.motivo}
                              </p>
                              {apt.veterinario?.nombre && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Stethoscope className="h-3 w-3" />
                                  {apt.veterinario.nombre}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium">
                              {formatTime12h(apt.hora)}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-xs ${statusStyles[apt.estado] ?? ""}`}
                            >
                              {statusLabels[apt.estado] ?? apt.estado}
                            </Badge>
                            {wspActivo && apt.paciente?.telefono && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-emerald-500"
                                onClick={() => {
                                  const tpl = wspTemplates["cita_recordatorio"]?.plantilla ?? TEMPLATES_POR_DEFECTO["cita_recordatorio"]
                                  const msg = resolveTemplate(tpl, {
                                    dueno: apt.paciente?.dueno ?? "",
                                    paciente: apt.paciente?.nombre ?? "",
                                    especie: "",
                                    fecha: apt.fecha ? format(parse(apt.fecha.substring(0, 10), "yyyy-MM-dd", new Date()), "d 'de' MMMM", { locale: es }) : "",
                                    hora: apt.hora ?? "",
                                    motivo: apt.motivo ?? "",
                                    clinica: configRes?.data?.nombreClinica ?? "",
                                    telefono: configRes?.data?.telefono ?? "",
                                  })
                                  openWhatsApp(apt.paciente!.telefono!, msg)
                                }}
                                title="Enviar recordatorio WhatsApp"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-primary"
                              onClick={() => {
                                setEditingAppt(apt)
                                setEditOpen(true)
                              }}
                            >
                              <Pen className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive"
                              onClick={() => handleDeleteAppt(apt.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}

function CreateDialogContent({
  preselectedDate,
  horario,
  promedioTiempo = 30,
  citas,
  onSave,
  loading,
}: {
  preselectedDate: string
  horario: Record<string, { inicio: string; fin: string; activo: boolean }>
  promedioTiempo?: number
  citas: { fecha?: string; hora: string }[]
  onSave: (data: {
    pacienteId: string
    pacienteNombre: string
    dueno: string
    motivo: string
    fecha: string
    hora: string
    estado: "confirmada" | "pendiente" | "cerrada" | "cancelada"
    veterinarioId?: string
  }) => void
  loading: boolean
}) {
  const [pacienteId, setPacienteId] = useState("")
  const [pacienteNombre, setPacienteNombre] = useState("")
  const [dueno, setDueno] = useState("")
  const [estado, setEstado] = useState("pendiente")
  const [fecha, setFecha] = useState(preselectedDate)
  const [hora, setHora] = useState("")
  const [motivo, setMotivo] = useState("")
  const [veterinarioId, setVeterinarioId] = useState("")

  const { data: pacientesRes } = usePatients()
  const pacientes = pacientesRes?.data?.data ?? []
  const { data: usersRes } = useUsers({ rol: "VETERINARIO" })
  const veterinarios = usersRes?.data?.data ?? []

  const selectedDayKey = fecha ? getDayKey(new Date(fecha + "T12:00:00")) : null
  const dayConfig = selectedDayKey ? horario[selectedDayKey] : null
  const isDayInactive = dayConfig && !dayConfig.activo
  const timeSlots = dayConfig?.activo && dayConfig?.inicio && dayConfig?.fin
    ? generateTimeSlots(dayConfig.inicio, dayConfig.fin, promedioTiempo)
    : []

  const takenHours = new Set(
    citas
      .filter((a) => a.fecha?.slice(0, 10) === fecha)
      .map((a) => a.hora)
  )
  const todayStr = (() => {
    const d = new Date()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${m}-${day}`
  })()
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const isToday = fecha === todayStr
  const availableSlots = timeSlots.filter((slot) => {
    if (takenHours.has(slot)) return false
    if (isToday) {
      const [h, m] = slot.split(":").map(Number)
      if (h * 60 + m <= nowMin) return false
    }
    return true
  })

  useEffect(() => {
    setHora("")
  }, [fecha])

  return (
    <DialogContent className="font-sans sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>Nueva Cita</DialogTitle>
        <DialogDescription>
          Registra una nueva cita en el sistema
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        {/* Paciente */}
        <div className="space-y-2">
          <Label htmlFor="paciente">Paciente</Label>
          {pacientes.length === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-muted-foreground/30 p-3 text-sm text-muted-foreground">
              <PawPrint className="h-4 w-4 shrink-0" />
              <span>No hay pacientes registrados</span>
              <Link href="/pacientes/nuevo" className="ml-auto">
                <Button type="button" variant="outline" size="sm">
                  <PawPrint className="mr-1.5 h-3.5 w-3.5" />
                  Crear paciente
                </Button>
              </Link>
            </div>
          ) : (
            <Select
              value={pacienteId}
              onValueChange={(v) => {
                if (!v) return
                setPacienteId(v)
                const p = pacientes.find((p) => p.id === v)
                if (p) {
                  setPacienteNombre(p.nombre)
                  setDueno(p.dueno)
                }
              }}
            >
              <SelectTrigger>
                {pacienteId ? (
                  <SelectValue>
                    {pacientes.find((p) => p.id === pacienteId)?.nombre ?? pacienteId}
                  </SelectValue>
                ) : (
                  <SelectValue placeholder="Seleccionar paciente" />
                )}
              </SelectTrigger>
              <SelectContent>
                {pacientes.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nombre} ({p.dueno})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Estado */}
        <div className="space-y-2">
          <Label htmlFor="estado">Estado</Label>
          <Select
            value={estado}
            onValueChange={(v) => v && setEstado(v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendiente">Pendiente</SelectItem>
              <SelectItem value="confirmada">Confirmada</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Veterinario */}
        <div className="space-y-2">
          <Label htmlFor="veterinario">Veterinario</Label>
          {veterinarios.length === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-muted-foreground/30 p-3 text-sm text-muted-foreground">
              <Stethoscope className="h-4 w-4 shrink-0" />
              <span>No hay veterinarios registrados</span>
              <Link href="/usuarios/nuevo" className="ml-auto">
                <Button type="button" variant="outline" size="sm">
                  <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                  Crear veterinario
                </Button>
              </Link>
            </div>
          ) : (
            <Select
              value={veterinarioId}
              onValueChange={(v) => setVeterinarioId(v ?? "")}
            >
              <SelectTrigger>
                {veterinarioId ? (
                  <SelectValue>
                    {veterinarios.find((v) => v.id === veterinarioId)?.nombre ?? veterinarioId}
                  </SelectValue>
                ) : (
                  <SelectValue placeholder="Seleccionar veterinario (opcional)" />
                )}
              </SelectTrigger>
              <SelectContent>
                {veterinarios.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Fecha + Hora */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fecha">Fecha</Label>
            <Input
              id="fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hora">Hora</Label>
            {isDayInactive ? (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                Día no laboral
              </div>
            ) : availableSlots.length > 0 ? (
              <Select value={hora} onValueChange={(v) => v && setHora(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar hora">
                    {hora ? formatTime12h(hora) : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((slot) => {
                    const disabled = !availableSlots.includes(slot)
                    return (
                      <SelectItem key={slot} value={slot} disabled={disabled}>
                        {formatTime12h(slot)}
                        {disabled && " — Ocupado"}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            ) : timeSlots.length > 0 ? (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                No hay horarios disponibles
              </div>
            ) : (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                Selecciona una fecha
              </div>
            )}
          </div>
        </div>

        {/* Motivo */}
        <div className="space-y-2">
          <Label htmlFor="motivo">Motivo</Label>
          <Input
            id="motivo"
            placeholder="Describe el motivo de la cita"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          disabled={!pacienteId || !fecha || !hora || !motivo || loading || !!isDayInactive}
          onClick={() =>
            onSave({
              pacienteId,
              pacienteNombre,
              dueno,
              motivo,
              fecha: `${fecha}T00:00:00.000Z`,
              hora,
              estado: estado as "confirmada" | "pendiente" | "cerrada" | "cancelada",
              veterinarioId: veterinarioId || undefined,
            })
          }
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Guardar Cita
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

function EditDialogContent({
  appointment,
  horario,
  promedioTiempo = 30,
  citas,
  onSave,
  loading,
}: {
  appointment: CitaAPI
  horario: Record<string, { inicio: string; fin: string; activo: boolean }>
  promedioTiempo?: number
  citas: { fecha?: string; hora: string; id?: string }[]
  onSave: (data: { id: string } & Partial<CitaAPI>) => void
  loading: boolean
}) {
  const [fecha, setFecha] = useState(appointment.fecha.slice(0, 10))
  const [hora, setHora] = useState(appointment.hora)
  const [motivo, setMotivo] = useState(appointment.motivo)
  const [estado, setEstado] = useState(appointment.estado)
  const [notas, setNotas] = useState(appointment.notas ?? "")
  const [veterinarioId, setVeterinarioId] = useState(appointment.veterinarioId ?? "")

  const { data: usersRes } = useUsers({ rol: "VETERINARIO" })
  const veterinarios = usersRes?.data?.data ?? []

  const selectedDayKey = fecha ? getDayKey(new Date(fecha + "T12:00:00")) : null
  const dayConfig = selectedDayKey ? horario[selectedDayKey] : null
  const isDayInactive = dayConfig && !dayConfig.activo
  const timeSlots = dayConfig?.activo && dayConfig?.inicio && dayConfig?.fin
    ? generateTimeSlots(dayConfig.inicio, dayConfig.fin, promedioTiempo)
    : []

  const takenHours = new Set(
    citas
      .filter((a) => a.fecha?.slice(0, 10) === fecha && a.id !== appointment.id)
      .map((a) => a.hora)
  )
  const todayStr = (() => {
    const d = new Date()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${m}-${day}`
  })()
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const isToday = fecha === todayStr
  const availableSlots = timeSlots.filter((slot) => {
    if (takenHours.has(slot)) return false
    if (isToday) {
      const [h, m] = slot.split(":").map(Number)
      if (h * 60 + m <= nowMin) return false
    }
    return true
  })

  useEffect(() => {
    if (fecha !== appointment.fecha.slice(0, 10)) {
      setHora("")
    }
  }, [fecha, appointment.fecha])

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Editar Cita</DialogTitle>
        <DialogDescription>
          {appointment.paciente?.nombre ?? "—"} — {appointment.paciente?.dueno ?? "—"}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-fecha">Fecha</Label>
            <Input
              id="edit-fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-hora">Hora</Label>
            {isDayInactive ? (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                Día no laboral
              </div>
            ) : availableSlots.length > 0 || timeSlots.includes(hora) ? (
              <Select value={hora} onValueChange={(v) => v && setHora(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar hora">
                    {hora ? formatTime12h(hora) : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((slot) => {
                    const disabled = !availableSlots.includes(slot) && slot !== hora
                    return (
                      <SelectItem key={slot} value={slot} disabled={disabled}>
                        {formatTime12h(slot)}
                        {disabled && slot !== hora && " — Ocupado"}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            ) : timeSlots.length > 0 ? (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                No hay horarios disponibles
              </div>
            ) : (
              <div className="flex h-10 items-center rounded-md border border-dashed border-muted-foreground/30 px-3 text-sm text-muted-foreground">
                Selecciona una fecha
              </div>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-motivo">Motivo</Label>
          <Input
            id="edit-motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-estado">Estado</Label>
            <Select value={estado} onValueChange={(v) => v && setEstado(v as CitaAPI["estado"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="confirmada">Confirmada</SelectItem>
                <SelectItem value="cerrada">Cerrada</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-veterinario">Veterinario</Label>
            <Select value={veterinarioId} onValueChange={(v) => setVeterinarioId(v ?? "")}>
              <SelectTrigger>
                {veterinarioId ? (
                  <SelectValue>
                    {veterinarios.find((v) => v.id === veterinarioId)?.nombre ?? veterinarioId}
                  </SelectValue>
                ) : (
                  <SelectValue placeholder="Sin asignar" />
                )}
              </SelectTrigger>
              <SelectContent>
                {veterinarios.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-notas">Notas</Label>
          <Input
            id="edit-notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          disabled={!fecha || !hora || !motivo || loading}
          onClick={() =>
            onSave({
              id: appointment.id,
              fecha: `${fecha}T00:00:00.000Z`,
              hora,
              motivo,
              estado: estado as CitaAPI["estado"],
              notas: notas || undefined,
              veterinarioId: veterinarioId || undefined,
            })
          }
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Guardar Cambios
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

function ModernCalendar({
  month,
  selectedDate,
  busyDays,
  citas,
  horario,
  onSelectDate,
  getDateString,
}: {
  month: Date
  selectedDate: Date | undefined
  busyDays: Set<string>
  citas: { fecha?: string; hora: string }[]
  horario: Record<string, { inicio: string; fin: string; activo: boolean }>
  onSelectDate: (d: Date) => void
  getDateString: (d: Date) => string
}) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1)
  const lastDay = new Date(year, monthIndex + 1, 0)
  const startPad = firstDay.getDay()
  const daysInMonth = lastDay.getDate()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  function isSameDay(a: Date, b: Date) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    )
  }

  const weeks: (Date | null)[][] = []
  let cells: (Date | null)[] = []
  for (let i = 0; i < startPad; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(year, monthIndex, d))
    if (cells.length === 7) {
      weeks.push(cells)
      cells = []
    }
  }
  if (cells.length > 0) {
    while (cells.length < 7) cells.push(null)
    weeks.push(cells)
  }

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"].map((d) => (
          <div
            key={d}
            className="text-center text-xs font-medium text-muted-foreground/60 py-1"
          >
            {d}
          </div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="grid grid-cols-7 gap-1">
          {week.map((day, di) => {
            if (!day) return <div key={di} />
            const dateStr = getDateString(day)
            const isSelected = selectedDate && isSameDay(day, selectedDate)
            const isToday = isSameDay(day, today)
            const isPast = day < today
            const dayKey = getDayKey(day)
            const dayConfig = horario[dayKey]
            const isInactive = !isPast && dayConfig && !dayConfig.activo
            const apptCount = busyDays.has(dateStr)
              ? citas.filter((a) => a.fecha?.slice(0, 10) === dateStr).length
              : 0

            return (
              <button
                key={di}
                onClick={() => !isPast && !isInactive && onSelectDate(day)}
                className={`
                  relative flex flex-col items-center justify-center rounded-xl py-3 text-sm transition-all duration-150
                  ${isSelected
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105 font-semibold"
                    : isToday && !isSelected
                      ? "bg-primary/10 text-primary font-medium"
                      : isPast || isInactive
                        ? "text-muted-foreground/30 cursor-default"
                        : "text-foreground hover:bg-muted hover:scale-105"
                  }
                `}
              >
                <span className="text-sm leading-none">
                  {day.getDate()}
                </span>
                {apptCount > 0 && !isSelected && (
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {Array.from({ length: Math.min(apptCount, 4) }).map(
                      (_, i) => (
                        <span
                          key={i}
                          className={`h-1 w-1 rounded-full ${
                            isPast
                              ? "bg-muted-foreground/20"
                              : "bg-primary"
                          }`}
                        />
                      )
                    )}
                  </div>
                )}
                {apptCount > 0 && isSelected && (
                  <span className="text-[10px] leading-none mt-1 text-primary-foreground/70">
                    {apptCount} cita{apptCount !== 1 ? "s" : ""}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
