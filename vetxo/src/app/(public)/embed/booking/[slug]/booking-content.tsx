"use client"

import { useState, useRef, useEffect } from "react"
import { useClinicaPublica, useSlots, useBuscarDueno, useCrearCitaPublica } from "@/hooks/queries/use-booking"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Loader2, ChevronLeft, ChevronRight, CheckCircle2, Calendar, Clock, Phone, User, Dog, FileText } from "lucide-react"

const DIAS_SEMANA = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
const DIAS_CORTO = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"]

function MiniCalendar({ horario, selectedDate, onSelect }: any) {
  const [month, setMonth] = useState(() => new Date().getMonth())
  const [year, setYear] = useState(() => new Date().getFullYear())
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 30)

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { if (month === 0) { setYear(y => y - 1); setMonth(11) } else setMonth(m => m - 1) }} disabled={year === today.getFullYear() && month <= today.getMonth()}>
          <ChevronLeft className="h-3 w-3" />
        </Button>
        <span className="text-xs font-medium">{MESES[month]} {year}</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { if (month === 11) { setYear(y => y + 1); setMonth(0) } else setMonth(m => m + 1) }} disabled={year === maxDate.getFullYear() && month >= maxDate.getMonth()}>
          <ChevronRight className="h-3 w-3" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {DIAS_CORTO.map(d => <span key={d} className="text-[9px] text-muted-foreground py-0.5">{d}</span>)}
        {cells.map((day, i) => {
          if (day === null) return <div key={i} />
          const date = new Date(year, month, day); date.setHours(0, 0, 0, 0)
          const disabled = date < today || date > maxDate || !horario[DIAS_SEMANA[date.getDay()]]?.activo
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
          return (
            <button key={dateStr} disabled={disabled} onClick={() => onSelect(dateStr)}
              className={`text-[10px] rounded py-0.5 transition-colors ${dateStr === selectedDate ? "bg-primary text-primary-foreground" : disabled ? "text-muted-foreground/20 cursor-not-allowed" : "hover:bg-muted"}`}>
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function BookingContent({ slug }: { slug: string }) {
  const { data: clinica, isLoading } = useClinicaPublica(slug)
  const createCita = useCrearCitaPublica()
  const [step, setStep] = useState(0)
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedHora, setSelectedHora] = useState("")
  const [telefono, setTelefono] = useState("")
  const [buscoDueno, setBuscoDueno] = useState(false)
  const [form, setForm] = useState({ dueno: "", pacienteNombre: "", especie: "perro", raza: "", motivo: "" })
  const [selectedPacienteId, setSelectedPacienteId] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const { data: slotsData, isLoading: slotsLoading } = useSlots(slug, selectedDate)
  const { data: duenoData, isLoading: duenoLoading } = useBuscarDueno(slug, buscoDueno ? telefono : "")
  const slots = slotsData?.slots ?? []

  useEffect(() => {
    if (containerRef.current) {
      const height = containerRef.current.scrollHeight
      window.parent.postMessage({ type: "resize", height }, "*")
    }
  }, [step, done, slotsLoading, duenoLoading])

  if (isLoading) return <div className="flex items-center justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
  if (!clinica) return <div className="p-4 text-sm text-muted-foreground text-center">Clínica no encontrada</div>

  return (
    <div ref={containerRef} className="p-4">
      {!done ? (
        <div className="space-y-4">
          <div className="text-center">
            <h2 className="font-semibold text-base">{clinica.nombre}</h2>
            <p className="text-xs text-muted-foreground">{clinica.direccion}</p>
          </div>

          {step === 0 && (
            <div className="space-y-3">
              <p className="text-xs font-medium">Selecciona fecha</p>
              <MiniCalendar horario={clinica.horario} selectedDate={selectedDate} onSelect={(d: string) => { setSelectedDate(d); setSelectedHora("") }} />
              <Button size="sm" className="w-full h-8 text-xs" disabled={!selectedDate} onClick={() => setStep(1)}>Siguiente</Button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">Elige horario</p>
                <button className="text-[10px] text-muted-foreground" onClick={() => setStep(0)}>Cambiar</button>
              </div>
              <p className="text-[10px] text-muted-foreground">{new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}</p>
              {slotsLoading ? (
                <div className="flex justify-center p-4"><Loader2 className="h-4 w-4 animate-spin" /></div>
              ) : slots.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Sin horarios disponibles</p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {slots.map(h => (
                    <button key={h} onClick={() => setSelectedHora(h)}
                      className={`text-xs py-1.5 rounded border transition-colors ${selectedHora === h ? "border-primary bg-primary/10 text-primary font-medium" : "border-border/50"}`}>
                      {h}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 text-xs flex-1" onClick={() => setStep(0)}>Atrás</Button>
                <Button size="sm" className="h-8 text-xs flex-1" disabled={!selectedHora} onClick={() => setStep(2)}>Siguiente</Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-xs font-medium">Tus datos</p>

              <div className="flex gap-2">
                <Input value={telefono} onChange={(e) => { setTelefono(e.target.value); setBuscoDueno(false) }} placeholder="Teléfono" className="h-8 text-xs flex-1" />
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { if (telefono.length < 7) { toast.error("Teléfono inválido"); return }; setBuscoDueno(true) }} disabled={duenoLoading}>
                  {duenoLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Buscar"}
                </Button>
              </div>

              {duenoData?.encontrado && !duenoLoading && (
                <div className="p-2 rounded border border-green-200 bg-green-50 dark:border-green-900/30 dark:bg-green-950/20 space-y-2">
                  <p className="text-xs font-medium text-green-700 dark:text-green-400">✔ {duenoData.dueno}</p>
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground">Mascota:</p>
                    {duenoData.pacientes.map(p => (
                      <button key={p.id} onClick={() => { setSelectedPacienteId(p.id); setForm(f => ({ ...f, pacienteNombre: p.nombre, especie: p.especie, raza: p.raza })) }}
                        className={`w-full text-left text-xs p-1.5 rounded border transition-colors ${selectedPacienteId === p.id ? "border-green-400 bg-green-100" : "border-border/50"}`}>
                        {p.nombre} — {p.especie} · {p.raza}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(!duenoData?.encontrado || buscoDueno) && !duenoLoading && (
                <>
                  <Input value={form.dueno} onChange={(e) => setForm({ ...form, dueno: e.target.value })} placeholder="Tu nombre" className="h-8 text-xs" />
                  <Input value={form.pacienteNombre} onChange={(e) => setForm({ ...form, pacienteNombre: e.target.value })} placeholder="Nombre de la mascota" className="h-8 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={form.especie} onChange={(e) => setForm({ ...form, especie: e.target.value })} className="h-8 text-xs rounded-md border border-input bg-transparent px-2">
                      <option value="perro">Perro</option><option value="gato">Gato</option><option value="otro">Otro</option>
                    </select>
                    <Input value={form.raza} onChange={(e) => setForm({ ...form, raza: e.target.value })} placeholder="Raza" className="h-8 text-xs" />
                  </div>
                </>
              )}

              <Input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Motivo de la cita" className="h-8 text-xs" />

              <Separator />

              <div className="text-xs space-y-0.5 text-muted-foreground">
                <p>{new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })} a las {selectedHora}</p>
                <p className="font-medium text-foreground">{duenoData?.encontrado ? duenoData.dueno : form.dueno} · {selectedPacienteId ? duenoData?.pacientes.find(p => p.id === selectedPacienteId)?.nombre : form.pacienteNombre}</p>
              </div>

              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 text-xs flex-1" onClick={() => setStep(1)} disabled={createCita.isPending}>Atrás</Button>
                <Button size="sm" className="h-8 text-xs flex-1" onClick={() => {
                  if (!form.motivo) { toast.error("Completa el motivo"); return }
                  const pac = selectedPacienteId ? duenoData?.pacientes.find(p => p.id === selectedPacienteId) : null
                  createCita.mutate({
                    slug, fecha: selectedDate, hora: selectedHora, telefono,
                    dueno: duenoData?.encontrado ? duenoData.dueno! : form.dueno,
                    pacienteNombre: pac?.nombre ?? form.pacienteNombre,
                    especie: pac?.especie ?? form.especie,
                    raza: pac?.raza ?? form.raza,
                    motivo: form.motivo,
                  }, { onSuccess: () => setDone(true), onError: (err: any) => toast.error(err?.response?.data?.message ?? "Error") })
                }} disabled={createCita.isPending}>
                  {createCita.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Confirmar"}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-6 space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600 mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="font-semibold text-sm">¡Cita agendada!</p>
          <p className="text-xs text-muted-foreground">{new Date(selectedDate + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })} a las {selectedHora}</p>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { setStep(0); setSelectedDate(""); setSelectedHora(""); setTelefono(""); setBuscoDueno(false); setForm({ dueno: "", pacienteNombre: "", especie: "perro", raza: "", motivo: "" }); setSelectedPacienteId(null); setDone(false) }}>
            Nueva cita
          </Button>
        </div>
      )}
    </div>
  )
}
