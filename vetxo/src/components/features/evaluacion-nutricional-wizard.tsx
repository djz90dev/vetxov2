"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { usePatients } from "@/hooks/queries/use-patients"
import { useCreateDieta } from "@/hooks/queries/use-dietas"
import { Apple, ArrowLeft, ArrowRight, Loader2, Check, Search } from "lucide-react"
import type { PacienteAPI } from "@/types/api"

interface Props {
  onClose: () => void
  pacienteId?: string
}

type Step = "paciente" | "evaluacion" | "recomendacion" | "confirmar"

const CONDICIONES = [
  { key: "renal", label: "Enfermedad renal", dietaSugerida: "renal" },
  { key: "hepatico", label: "Enfermedad hepática", dietaSugerida: "hepatico" },
  { key: "diabetes", label: "Diabetes", dietaSugerida: "diabetico" },
  { key: "alergia", label: "Alergias alimentarias", dietaSugerida: "alergia" },
  { key: "gastrointestinal", label: "Problemas gastrointestinales", dietaSugerida: "gastrointestinal" },
  { key: "obesidad", label: "Sobrepeso / Obesidad", dietaSugerida: "perdida_peso" },
  { key: "bajo_peso", label: "Bajo peso / Desnutrición", dietaSugerida: "ganancia_peso" },
]

const BCS_LEVELS = [
  { value: 1, label: "1 - Emaciado" },
  { value: 2, label: "2 - Muy delgado" },
  { value: 3, label: "3 - Delgado" },
  { value: 4, label: "4 - Ideal" },
  { value: 5, label: "5 - Ideal" },
  { value: 6, label: "6 - Sobrepeso leve" },
  { value: 7, label: "7 - Sobrepeso" },
  { value: 8, label: "8 - Obeso" },
  { value: 9, label: "9 - Obesidad severa" },
]

const TIPOS_DIETA: Record<string, string> = {
  mantenimiento: "Mantenimiento",
  perdida_peso: "Pérdida de peso",
  ganancia_peso: "Ganancia de peso",
  renal: "Renal",
  hepatico: "Hepático",
  diabetico: "Diabético",
  alergia: "Alergia alimentaria",
  gastrointestinal: "Gastrointestinal",
  otro: "Otro",
}

const STEPS = ["paciente", "evaluacion", "recomendacion", "confirmar"] as const

export function EvaluacionNutricionalWizard({ onClose, pacienteId: preselectedId }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<Step>(preselectedId ? "evaluacion" : "paciente")
  const [search, setSearch] = useState("")

  const { data: pacientesData } = usePatients({ limit: 50, activo: "true", search: search || undefined })
  const pacientes = pacientesData?.data?.data ?? []

  const [selectedPaciente, setSelectedPaciente] = useState<PacienteAPI | null>(null)
  const [bcs, setBcs] = useState<number>(5)
  const [condiciones, setCondiciones] = useState<string[]>([])
  const [pesoActual, setPesoActual] = useState("")
  const [pesoIdeal, setPesoIdeal] = useState("")

  const [dietaNombre, setDietaNombre] = useState("")
  const [dietaFrecuencia, setDietaFrecuencia] = useState("")
  const [dietaAlimento, setDietaAlimento] = useState("")
  const [dietaNotas, setDietaNotas] = useState("")
  const [programarReevaluacion, setProgramarReevaluacion] = useState(true)

  const createMutation = useCreateDieta()
  const p = selectedPaciente

  function toggleCondicion(key: string) {
    setCondiciones((prev) => prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key])
  }

  function sugerirTipoDieta(): string {
    if (condiciones.length === 0) return "mantenimiento"
    const prioridad: Record<string, number> = { renal: 1, hepatico: 1, diabetes: 2, alergia: 3, gastrointestinal: 3, obesidad: 4, bajo_peso: 4 }
    const mejor = [...condiciones].sort((a, b) => (prioridad[a] ?? 5) - (prioridad[b] ?? 5))
    return CONDICIONES.find((c) => c.key === mejor[0])?.dietaSugerida ?? "mantenimiento"
  }

  function sugerirCalorias(): number | null {
    if (!p?.peso) return null
    return Math.round(p.peso * (p.especie === "perro" ? 95 : 70))
  }

  function generarNombreSugerido(): string {
    const tipo = sugerirTipoDieta()
    const tipoLabel = TIPOS_DIETA[tipo] ?? tipo
    const suffix = condiciones.length
      ? ` (${condiciones.map((c) => CONDICIONES.find((cc) => cc.key === c)?.label ?? c).join(", ")})`
      : ""
    return `Dieta ${tipoLabel}${suffix}`
  }

  function handleGenerarRecomendacion() {
    setDietaNombre(generarNombreSugerido())
    const cat = bcs <= 3 ? "bajo_peso" : bcs >= 6 ? "obesidad" : "ideal"
    if (cat === "obesidad" && !condiciones.includes("obesidad")) setCondiciones((prev) => [...prev, "obesidad"])
    if (cat === "bajo_peso" && !condiciones.includes("bajo_peso")) setCondiciones((prev) => [...prev, "bajo_peso"])
    setStep("recomendacion")
  }

  function handleCreate() {
    if (!p || !dietaNombre) return
    const payload: Record<string, unknown> = {
      nombre: dietaNombre, tipo: sugerirTipoDieta(), pacienteId: p.id,
      pesoActual: pesoActual ? parseFloat(pesoActual) : undefined,
      pesoIdeal: pesoIdeal ? parseFloat(pesoIdeal) : undefined,
      frecuencia: dietaFrecuencia || undefined,
      alimentoRecomendado: dietaAlimento || undefined,
      notas: [dietaNotas, `Evaluación nutricional — BCS: ${bcs}/9`, condiciones.length && `Condiciones: ${condiciones.map((c) => CONDICIONES.find((cc) => cc.key === c)?.label ?? c).join(", ")}`].filter(Boolean).join("\n"),
    }
    if (sugerirCalorias()) payload.caloriasDiarias = sugerirCalorias()
    if (programarReevaluacion) {
      const fecha = new Date(); fecha.setDate(fecha.getDate() + 30)
      payload.fechaProximaEvaluacion = fecha.toISOString()
    }
    createMutation.mutate(payload as Record<string, unknown>, {
      onSuccess: (res: { data: { id: string } }) => {
        toast.success("Dieta creada desde evaluación nutricional")
        onClose()
        router.push(`/dietas/${res.data.id}`)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la dieta")),
    })
  }

  const currentIdx = STEPS.indexOf(step)
  const isFirst = step === "paciente"
  const isLast = step === "confirmar"

  function goBack() {
    if (step === "evaluacion" && !preselectedId) setStep("paciente")
    else if (step === "recomendacion") setStep("evaluacion")
    else if (step === "confirmar") setStep("recomendacion")
    else onClose()
  }

  function goForward() {
    if (step === "paciente") { setPesoActual(selectedPaciente?.peso?.toString() ?? ""); setStep("evaluacion") }
    else if (step === "evaluacion") handleGenerarRecomendacion()
    else if (step === "recomendacion") setStep("confirmar")
    else handleCreate()
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
            <Apple className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle>Evaluación Nutricional</DialogTitle>
            <DialogDescription>
              {["Selecciona el paciente a evaluar", "Completa la evaluación del paciente", "Revisa y ajusta la recomendación", "Confirma la creación de la dieta"][currentIdx]}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-0 py-1">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
              i <= currentIdx
                ? "bg-primary text-primary-foreground ring-2 ring-primary/20"
                : "bg-muted text-muted-foreground"
            }`}>
              {i < currentIdx ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 w-10 sm:w-14 mx-1.5 rounded-full transition-colors ${i < currentIdx ? "bg-primary" : "bg-border"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      {step === "paciente" && (
        <div className="grid gap-3 py-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar paciente..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto">
            {pacientes.map((pac) => (
              <div key={pac.id}
                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                  selectedPaciente?.id === pac.id ? "border-primary bg-primary/5" : "border-border/50 hover:bg-muted/50"
                }`}
                onClick={() => setSelectedPaciente(pac)}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{pac.nombre}</p>
                  <p className="text-xs text-muted-foreground">{pac.especie === "perro" ? "Perro" : "Gato"} · {pac.raza} · {pac.dueno}</p>
                </div>
                {selectedPaciente?.id === pac.id && <Check className="h-4 w-4 text-primary shrink-0" />}
              </div>
            ))}
            {!pacientes.length && <p className="text-xs text-center text-muted-foreground py-4">No se encontraron pacientes</p>}
          </div>
        </div>
      )}

      {step === "evaluacion" && (
        <div className="grid gap-4 py-2">
          {p && (
            <div className="rounded-lg border border-border/50 bg-muted/30 p-3 text-sm">
              <span className="font-medium">{p.nombre}</span>
              <span className="text-muted-foreground"> · {p.especie === "perro" ? "Perro" : "Gato"} · {p.raza}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Peso actual (kg)</Label>
              <Input type="number" step="0.1" value={pesoActual} onChange={(e) => setPesoActual(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Peso ideal (kg)</Label>
              <Input type="number" step="0.1" value={pesoIdeal} onChange={(e) => setPesoIdeal(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Condición Corporal (BCS 1-9)</Label>
            <Select value={bcs.toString()} onValueChange={(v) => setBcs(Number(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {BCS_LEVELS.map((l) => (
                  <SelectItem key={l.value} value={l.value.toString()}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Condiciones preexistentes</Label>
            <div className="grid grid-cols-2 gap-2">
              {CONDICIONES.map((c) => (
                <label key={c.key} className="flex items-center gap-2 rounded-lg border border-border/50 p-2.5 cursor-pointer hover:bg-muted/50 text-sm">
                  <Checkbox checked={condiciones.includes(c.key)} onCheckedChange={() => toggleCondicion(c.key)} />
                  {c.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === "recomendacion" && (
        <div className="grid gap-4 py-2">
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge>{TIPOS_DIETA[sugerirTipoDieta()] ?? sugerirTipoDieta()}</Badge>
              {programarReevaluacion && <Badge variant="outline">Re-evaluación en 30 días</Badge>}
            </div>
            <p className="text-sm font-medium">{dietaNombre || generarNombreSugerido()}</p>
            {sugerirCalorias() && <p className="text-sm text-muted-foreground">{sugerirCalorias()} kcal/día sugeridas</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={dietaNombre} onChange={(e) => setDietaNombre(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Frecuencia</Label>
              <Input value={dietaFrecuencia} onChange={(e) => setDietaFrecuencia(e.target.value)} placeholder="Ej: 3-4 raciones" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Alimento recomendado</Label>
              <Input value={dietaAlimento} onChange={(e) => setDietaAlimento(e.target.value)} placeholder="Marca / tipo" />
            </div>
            <div className="space-y-2">
              <Label>Notas</Label>
              <textarea className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring" value={dietaNotas} onChange={(e) => setDietaNotas(e.target.value)} placeholder="Instrucciones o notas..." />
            </div>
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-border/50 p-3 cursor-pointer hover:bg-muted/50">
            <Checkbox id="reevaluar" checked={programarReevaluacion} onCheckedChange={(v) => setProgramarReevaluacion(v === true)} />
            <span className="text-sm cursor-pointer">Programar re-evaluación en 30 días</span>
          </label>
        </div>
      )}

      {step === "confirmar" && p && (
        <div className="py-2">
          <div className="rounded-lg border border-border/50 divide-y divide-border/25 text-sm">
            {[
              ["Paciente", p.nombre],
              ["Dieta", dietaNombre],
              ["Tipo", TIPOS_DIETA[sugerirTipoDieta()] ?? sugerirTipoDieta()],
              ...(sugerirCalorias() ? [["Calorías", `${sugerirCalorias()} kcal/día`] as const] : []),
              ...(pesoActual ? [["Peso actual", `${pesoActual} kg`] as const] : []),
              ...(pesoIdeal ? [["Peso ideal", `${pesoIdeal} kg`] as const] : []),
              ["BCS", `${bcs}/9`],
              ...(condiciones.length ? [["Condiciones", condiciones.map((c) => CONDICIONES.find((cc) => cc.key === c)?.label ?? c).join(", ")] as const] : []),
              ...(programarReevaluacion ? [["Re-evaluación", new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString("es-PE")] as const] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between px-4 py-2.5">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-medium text-right max-w-[55%]">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <DialogFooter>
        {isFirst ? (
          <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
        ) : (
          <Button variant="outline" onClick={goBack}><ArrowLeft className="h-4 w-4 mr-1" />Atrás</Button>
        )}
        <Button onClick={goForward} disabled={(step === "paciente" && !selectedPaciente) || createMutation.isPending}>
          {createMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isLast ? (
            "Crear Dieta"
          ) : (
            <>Siguiente <ArrowRight className="h-4 w-4 ml-1" /></>
          )}
        </Button>
      </DialogFooter>
    </>
  )
}
