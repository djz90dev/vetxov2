"use client"

import { useState, useMemo } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { useClinicaPublica, useSlots, useBuscarDueno, useCrearCitaPublica } from "@/hooks/queries/use-booking"
import { Loader2, ChevronLeft, ChevronRight, CheckCircle2, Calendar, Clock, Phone, User, Dog, FileText } from "lucide-react"

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
const DIAS_CORTO = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"]
const DIAS_SEMANA = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]

function getDayName(date: Date) {
  return DIAS_SEMANA[date.getDay()]
}

interface MiniCalendarProps {
  horario: Record<string, { inicio: string; fin: string; activo: boolean }>
  selectedDate: string
  onSelect: (date: string) => void
}

function MiniCalendar({ horario, selectedDate, onSelect }: MiniCalendarProps) {
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return now.getMonth()
  })
  const [year, setYear] = useState(() => {
    const now = new Date()
    return now.getFullYear()
  })

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const maxDate = new Date(today)
  maxDate.setDate(maxDate.getDate() + 30)

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  function isDisabled(day: number) {
    const date = new Date(year, month, day)
    date.setHours(0, 0, 0, 0)
    if (date < today || date > maxDate) return true
    const dayName = getDayName(date)
    return !horario[dayName]?.activo
  }

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  const cannotGoBack = year === today.getFullYear() && month <= today.getMonth()
  const cannotGoForward = year === maxDate.getFullYear() && month >= maxDate.getMonth()

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth} disabled={cannotGoBack}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium">{MESES[month]} {year}</span>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth} disabled={cannotGoForward}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {DIAS_CORTO.map(d => (
          <span key={d} className="text-[10px] text-muted-foreground font-medium py-1">{d}</span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />
          const disabled = isDisabled(day)
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
          const selected = dateStr === selectedDate
          return (
            <button
              key={dateStr}
              disabled={disabled}
              onClick={() => onSelect(dateStr)}
              className={`text-xs rounded-md py-1 transition-colors ${
                selected
                  ? "bg-primary text-primary-foreground"
                  : disabled
                    ? "text-muted-foreground/30 cursor-not-allowed"
                    : "hover:bg-muted text-foreground"
              }`}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function BookingPage() {
  const params = useParams()
  const slug = params.slug as string

  const { data: clinica, isLoading: clinicaLoading, error: clinicaError } = useClinicaPublica(slug)
  const createCita = useCrearCitaPublica()

  const [step, setStep] = useState(0)
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedHora, setSelectedHora] = useState("")
  const [telefono, setTelefono] = useState("")
  const [buscoDueno, setBuscoDueno] = useState(false)
  const [form, setForm] = useState({
    dueno: "",
    pacienteNombre: "",
    especie: "perro",
    raza: "",
    motivo: "",
  })
  const [selectedPacienteId, setSelectedPacienteId] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const { data: slotsData, isLoading: slotsLoading } = useSlots(slug, selectedDate)
  const { data: duenoData, isLoading: duenoLoading } = useBuscarDueno(slug, buscoDueno ? telefono : "")

  const slots = slotsData?.slots ?? []
  const horario = clinica?.horario ?? {}

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today)
  maxDate.setDate(maxDate.getDate() + 30)

  function handleBuscarDueno() {
    if (telefono.length < 7) { toast.error("Ingresa un teléfono válido"); return }
    setBuscoDueno(true)
  }

  function handleConfirmar() {
    if (!form.motivo) { toast.error("Completa el motivo"); return }

    let pacienteNombre = form.pacienteNombre
    let especie = form.especie
    let raza = form.raza

    if (selectedPacienteId && duenoData?.encontrado) {
      const pac = duenoData.pacientes.find(p => p.id === selectedPacienteId)
      if (pac) {
        pacienteNombre = pac.nombre
        especie = pac.especie
        raza = pac.raza
      }
    }

    createCita.mutate(
      {
        slug,
        fecha: selectedDate,
        hora: selectedHora,
        telefono,
        dueno: duenoData?.encontrado ? duenoData.dueno! : form.dueno,
        pacienteNombre,
        especie,
        raza,
        motivo: form.motivo,
      },
      {
        onSuccess: () => {
          setDone(true)
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.message ?? "Error al agendar cita")
        },
      }
    )
  }

  if (clinicaLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (clinicaError || !clinica) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 text-muted-foreground p-4">
        <p className="text-lg">Clínica no encontrada</p>
        <p className="text-sm">Verifica el link o contacta a la clínica</p>
      </div>
    )
  }

  const steps = [
    { label: "Fecha", icon: Calendar },
    { label: "Hora", icon: Clock },
    { label: "Datos", icon: User },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto max-w-lg px-4 py-8">
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-6">
            {!done ? (
              <>
                <div className="text-center mb-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-3">
                    <Dog className="h-7 w-7" />
                  </div>
                  <h1 className="font-heading text-xl font-semibold">{clinica.nombre}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{clinica.direccion}</p>
                  <p className="text-sm text-muted-foreground">{clinica.telefono}</p>
                </div>

                <div className="flex items-center justify-center gap-1 mb-6">
                  {steps.map((s, i) => (
                    <div key={s.label} className="flex items-center gap-1">
                      <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] ${
                        i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-muted text-muted-foreground" : "bg-muted/50 text-muted-foreground/50"
                      }`}>
                        <s.icon className="h-3 w-3" />
                        {s.label}
                      </div>
                      {i < steps.length - 1 && (
                        <div className={`h-px w-4 ${i < step ? "bg-primary" : "bg-muted"}`} />
                      )}
                    </div>
                  ))}
                </div>

                <Separator className="mb-6" />

                {step === 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-medium">Selecciona una fecha</h2>
                    <MiniCalendar horario={horario} selectedDate={selectedDate} onSelect={(d) => { setSelectedDate(d); setSelectedHora("") }} />
                    <div className="flex justify-end pt-2">
                      <Button size="sm" disabled={!selectedDate} onClick={() => setStep(1)}>
                        Siguiente <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-medium">Elige un horario</h2>
                      <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setStep(0)}>
                        Cambiar fecha
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}
                    </p>
                    {slotsLoading ? (
                      <div className="flex h-20 items-center justify-center">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : slots.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-8 text-center">No hay horarios disponibles para este día</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {slots.map(h => (
                          <button
                            key={h}
                            onClick={() => setSelectedHora(h)}
                            className={`text-sm py-2 rounded-lg border transition-colors ${
                              selectedHora === h
                                ? "border-primary bg-primary/10 text-primary font-medium"
                                : "border-border/50 hover:border-muted-foreground/30"
                            }`}
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-between pt-2">
                      <Button variant="ghost" size="sm" onClick={() => setStep(0)}>
                        <ChevronLeft className="mr-1 h-4 w-4" /> Atrás
                      </Button>
                      <Button size="sm" disabled={!selectedHora} onClick={() => setStep(2)}>
                        Siguiente <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-medium">Tus datos</h2>

                    <div className="space-y-2">
                      <Label>Teléfono *</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            value={telefono}
                            onChange={(e) => { setTelefono(e.target.value); setBuscoDueno(false) }}
                            placeholder="999888777"
                            className="pl-8"
                          />
                        </div>
                        <Button variant="outline" size="sm" onClick={handleBuscarDueno} disabled={duenoLoading}>
                          {duenoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Buscar"}
                        </Button>
                      </div>
                    </div>

                    {duenoLoading && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> Buscando...
                      </div>
                    )}

                    {duenoData?.encontrado && !duenoLoading && (
                      <div className="rounded-lg border border-green-200 bg-green-50 dark:border-green-900/30 dark:bg-green-950/20 p-3 space-y-3">
                        <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span className="font-medium">{duenoData.dueno}</span>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">¿Cuál mascota?</Label>
                          {duenoData.pacientes.map(p => (
                            <button
                              key={p.id}
                              onClick={() => { setSelectedPacienteId(p.id); setForm(f => ({ ...f, pacienteNombre: p.nombre, especie: p.especie, raza: p.raza })) }}
                              className={`w-full text-left text-sm p-2 rounded-md border transition-colors ${
                                selectedPacienteId === p.id
                                  ? "border-green-400 bg-green-100 dark:border-green-700 dark:bg-green-900/30"
                                  : "border-border/50 hover:border-muted-foreground/30"
                              }`}
                            >
                              <span className="font-medium">{p.nombre}</span>
                              <span className="text-muted-foreground ml-2">{p.especie} · {p.raza}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {(!duenoData?.encontrado || buscoDueno) && !duenoLoading && (
                      <>
                        {duenoData && !duenoData.encontrado && (
                          <p className="text-xs text-muted-foreground">No encontramos este teléfono. Completa los datos para agendar.</p>
                        )}
                        <div className="space-y-2">
                          <Label>Tu nombre *</Label>
                          <div className="relative">
                            <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input value={form.dueno} onChange={(e) => setForm({ ...form, dueno: e.target.value })} placeholder="Juan Pérez" className="pl-8" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Nombre de la mascota *</Label>
                          <div className="relative">
                            <Dog className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input value={form.pacienteNombre} onChange={(e) => setForm({ ...form, pacienteNombre: e.target.value })} placeholder="Firulais" className="pl-8" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label>Especie</Label>
                            <select
                              value={form.especie}
                              onChange={(e) => setForm({ ...form, especie: e.target.value })}
                              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                            >
                              <option value="perro">Perro</option>
                              <option value="gato">Gato</option>
                              <option value="otro">Otro</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label>Raza</Label>
                            <Input value={form.raza} onChange={(e) => setForm({ ...form, raza: e.target.value })} placeholder="Golden" />
                          </div>
                        </div>
                      </>
                    )}

                    <div className="space-y-2">
                      <Label>Motivo de la cita *</Label>
                      <div className="relative">
                        <FileText className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                        <Input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Vacunación, revisión..." className="pl-8" />
                      </div>
                    </div>

                    <Separator />

                    <div className="rounded-lg bg-muted/50 p-3 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Fecha</span>
                        <span className="font-medium">{new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Hora</span>
                        <span className="font-medium">{selectedHora}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Mascota</span>
                        <span className="font-medium">{selectedPacienteId ? duenoData?.pacientes.find(p => p.id === selectedPacienteId)?.nombre : form.pacienteNombre}</span>
                      </div>
                    </div>

                    <div className="flex justify-between pt-2">
                      <Button variant="ghost" size="sm" onClick={() => setStep(1)} disabled={createCita.isPending}>
                        <ChevronLeft className="mr-1 h-4 w-4" /> Atrás
                      </Button>
                      <Button size="sm" onClick={handleConfirmar} disabled={createCita.isPending}>
                        {createCita.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Confirmar cita
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h2 className="font-heading text-xl font-semibold">¡Cita agendada!</h2>
                <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm text-left">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Clínica</span>
                    <span className="font-medium">{clinica.nombre}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fecha</span>
                    <span className="font-medium">{new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hora</span>
                    <span className="font-medium">{selectedHora}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Te esperamos en {clinica.direccion}. Si necesitas reprogramar, contacta a la clínica.</p>
                <Button variant="outline" size="sm" onClick={() => {
                  setStep(0)
                  setSelectedDate("")
                  setSelectedHora("")
                  setTelefono("")
                  setBuscoDueno(false)
                  setForm({ dueno: "", pacienteNombre: "", especie: "perro", raza: "", motivo: "" })
                  setSelectedPacienteId(null)
                  setDone(false)
                }}>
                  Agendar otra cita
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-[11px] text-muted-foreground mt-4">
          Powered by <span className="font-medium">Vetxo</span>
        </p>
      </div>
    </div>
  )
}
