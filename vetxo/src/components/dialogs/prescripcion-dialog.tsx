"use client"

import { useState } from "react"
import { Plus, Trash2, Loader2, Pill } from "lucide-react"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  DialogContent, DialogClose, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useMedications, useCreateMedication } from "@/hooks/queries/use-medications"
import { useUsers } from "@/hooks/queries/use-users"
import { useAuthStore } from "@/stores/auth-store"
import type { PrescripcionAPI } from "@/types/api"

const frequencyOptions = [
  { value: "Cada 8 horas", label: "Cada 8 horas" },
  { value: "Cada 12 horas", label: "Cada 12 horas" },
  { value: "Cada 24 horas", label: "Cada 24 horas" },
  { value: "Cada 48 horas", label: "Cada 48 horas" },
]

const routeOptions = [
  { value: "Oral", label: "Oral" },
  { value: "Tópico", label: "Tópico" },
  { value: "Inyectable", label: "Inyectable" },
  { value: "Subcutáneo", label: "Subcutáneo" },
]

export function PrescripcionDialog({
  initialData,
  onSave,
  onClose,
  loading,
  pacienteNombre,
  dueno,
  especie,
  raza,
  visitaId,
}: {
  initialData?: PrescripcionAPI
  onSave: (data: {
    fecha: string
    medicamentos: Array<{ medicamento: string; dosis: string; frecuencia: string; via: string; duracion: string }>
    indicaciones: string
    veterinarioNombre: string
    vigencia: string
    visitaId?: string
  }) => void
  onClose: () => void
  loading: boolean
  pacienteNombre: string
  dueno: string
  especie: string
  raza: string
  visitaId?: string
}) {
  const { data: medsRes } = useMedications()
  const meds = medsRes?.data?.data ?? []
  const { data: usersRes } = useUsers({ rol: "VETERINARIO", limit: 100 })
  const veterinarios = usersRes?.data?.data ?? []
  const currentUser = useAuthStore((s) => s.user)
  const initialMeds = initialData?.medicamentos?.map((m: any) => ({
    medicamentoId: meds.find((x) => x.nombre === m.medicamento)?.id ?? "",
    dosis: m.dosis ?? "",
    frecuencia: m.frecuencia ?? "Cada 12 horas",
    via: m.via ?? "Oral",
    duracion: m.duracion ?? "",
  })) ?? [{ medicamentoId: meds[0]?.id ?? "", dosis: "", frecuencia: "Cada 12 horas", via: "Oral", duracion: "" }]
  const [medicamentos, setMedicamentos] = useState(initialMeds)
  const [indicaciones, setIndicaciones] = useState(initialData?.indicaciones ?? "")
  const isVet = currentUser?.rol === "VETERINARIO"
  const defaultVetName = isVet ? (currentUser?.nombre ?? "") : ""
  const [veterinarioNombre, setVeterinarioNombre] = useState(initialData?.veterinarioNombre ?? defaultVetName)
  const [vigencia, setVigencia] = useState(initialData?.vigencia ?? "")
  const [showNewMed, setShowNewMed] = useState(false)
  const [newMedNombre, setNewMedNombre] = useState("")
  const [newMedLaboratorio, setNewMedLaboratorio] = useState("")
  const [newMedPresentacion, setNewMedPresentacion] = useState("")
  const createMedication = useCreateMedication()

  function assignNewMed(id: string) {
    setMedicamentos((prev) => {
      const idx = prev.findIndex((m) => !m.medicamentoId)
      if (idx >= 0) {
        return prev.map((m, i) => (i === idx ? { ...m, medicamentoId: id } : m))
      }
      return [
        ...prev,
        { medicamentoId: id, dosis: "", frecuencia: "Cada 12 horas", via: "Oral", duracion: "" },
      ]
    })
  }

  function handleQuickCreate() {
    createMedication.mutate(
      {
        nombre: newMedNombre.trim(),
        laboratorio: newMedLaboratorio.trim(),
        presentacion: newMedPresentacion.trim(),
        precio: 0,
        stock: 0,
        stockMinimo: 0,
      },
      {
        onSuccess: (res) => {
          toast.success(`${res.data.nombre} agregado al inventario`)
          assignNewMed(res.data.id)
          setNewMedNombre("")
          setNewMedLaboratorio("")
          setNewMedPresentacion("")
          setShowNewMed(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear medicamento")),
      }
    )
  }

  function updateMed(index: number, field: string, value: string) {
    setMedicamentos((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    )
  }

  function addMed() {
    setMedicamentos((prev) => [
      ...prev,
      { medicamentoId: meds[0]?.id ?? "", dosis: "", frecuencia: "Cada 12 horas", via: "Oral", duracion: "" },
    ])
  }

  function removeMed(index: number) {
    setMedicamentos((prev) => prev.filter((_, i) => i !== index))
  }

  const hasIncompleteMeds =
    medicamentos.length === 0 ||
    medicamentos.some((m) => !m.medicamentoId || !m.dosis.trim() || !m.duracion.trim())

  function handleSave() {
    const incomplete = medicamentos.filter(
      (m) => !m.medicamentoId || !m.dosis.trim() || !m.duracion.trim()
    )
    if (incomplete.length > 0) {
      toast.error(
        "Completa el medicamento, la dosis y la duración en todos los medicamentos"
      )
      return
    }
    onSave({
      fecha: new Date().toISOString(),
      medicamentos: medicamentos.map((m) => {
        const s = meds.find((x) => x.id === m.medicamentoId)
        return {
          medicamento: s?.nombre ?? "",
          dosis: m.dosis,
          frecuencia: m.frecuencia,
          via: m.via,
          duracion: m.duracion,
        }
      }),
      indicaciones,
      veterinarioNombre,
      vigencia,
      visitaId: visitaId || undefined,
    })
  }

  return (
    <DialogContent className="font-sans sm:max-w-[650px] max-h-[85vh] overflow-hidden grid-rows-[auto_minmax(0,1fr)_auto]">
      <DialogHeader>
        <DialogTitle>{initialData ? "Editar Prescripción" : "Nueva Prescripción"}</DialogTitle>
        <DialogDescription>{initialData ? "Actualiza la receta para" : "Genera una receta para"} {pacienteNombre}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-4 overflow-y-auto min-h-0 pr-1">
        <div className="rounded-lg border border-border/50 bg-muted/30 p-3 text-sm">
          <span className="font-medium">{pacienteNombre}</span>
          {especie || raza ? <span className="text-muted-foreground"> · {especie}{raza ? ` · ${raza}` : ""}</span> : null}
          <span className="text-muted-foreground"> — Dueño: {dueno}</span>
        </div>

        <div className="flex items-center justify-between">
          <Label className="text-base">Medicamentos</Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowNewMed((v) => !v)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Nuevo medicamento
            </Button>
            {meds.length > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={addMed}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Agregar
              </Button>
            )}
          </div>
        </div>

        {showNewMed && (
          <div className="space-y-3 rounded-lg border border-border/50 p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Agregar medicamento al inventario para usarlo en la receta
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Nombre *</Label>
                <Input
                  placeholder="Ej: Amoxicilina"
                  value={newMedNombre}
                  onChange={(e) => setNewMedNombre(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Presentación *</Label>
                <Input
                  placeholder="Ej: Tabletas 500mg"
                  value={newMedPresentacion}
                  onChange={(e) => setNewMedPresentacion(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Laboratorio *</Label>
                <Input
                  placeholder="Ej: Genfar"
                  value={newMedLaboratorio}
                  onChange={(e) => setNewMedLaboratorio(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewMed(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={
                  !newMedNombre.trim() ||
                  !newMedPresentacion.trim() ||
                  !newMedLaboratorio.trim() ||
                  createMedication.isPending
                }
                onClick={handleQuickCreate}
              >
                {createMedication.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                )}
                Crear
              </Button>
            </div>
          </div>
        )}

        {meds.length === 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-dashed border-muted-foreground/30 p-3 text-sm text-muted-foreground">
            <Pill className="h-4 w-4 shrink-0" />
            <span>No hay medicamentos registrados. Crea el primero para poder recetar.</span>
          </div>
        ) : (
          medicamentos.map((med, i) => {
            const selectedMed = meds.find((m) => m.id === med.medicamentoId)
            return (
              <div key={i} className="space-y-3 rounded-lg border border-border/50 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Medicamento #{i + 1}</p>
                  {medicamentos.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => removeMed(i)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Medicamento *</Label>
                    <Select value={med.medicamentoId} onValueChange={(v) => v && updateMed(i, "medicamentoId", v)}>
                      <SelectTrigger>
                        <span className="flex-1 text-left">
                          {selectedMed ? `${selectedMed.nombre}${selectedMed.presentacion ? ` — ${selectedMed.presentacion}` : ""}` : "Seleccionar"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {meds.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.nombre}{m.presentacion ? ` — ${m.presentacion}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Dosis *</Label>
                    <Input placeholder="Ej: 500mg" value={med.dosis} onChange={(e) => updateMed(i, "dosis", e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Frecuencia</Label>
                    <Select value={med.frecuencia} onValueChange={(v) => v && updateMed(i, "frecuencia", v)}>
                      <SelectTrigger><span className="flex-1 text-left">{med.frecuencia}</span></SelectTrigger>
                      <SelectContent>
                        {frequencyOptions.map((f) => (
                          <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Vía</Label>
                    <Select value={med.via} onValueChange={(v) => v && updateMed(i, "via", v)}>
                      <SelectTrigger><span className="flex-1 text-left">{med.via}</span></SelectTrigger>
                      <SelectContent>
                        {routeOptions.map((r) => (
                          <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Duración *</Label>
                    <Input placeholder="Ej: 7 días" value={med.duracion} onChange={(e) => updateMed(i, "duracion", e.target.value)} />
                  </div>
                </div>
              </div>
            )
          })
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Veterinario</Label>
            {isVet ? (
              <Input value={veterinarioNombre} readOnly className="bg-muted cursor-default" />
            ) : (
              <Select value={veterinarioNombre} onValueChange={(v) => v && setVeterinarioNombre(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar veterinario" />
                </SelectTrigger>
                <SelectContent>
                  {veterinarios.map((u: any) => (
                    <SelectItem key={u.id} value={u.nombre}>{u.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-2">
            <Label>Vigencia</Label>
            <Input placeholder="Ej: 30 días" value={vigencia} onChange={(e) => setVigencia(e.target.value)} />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Indicaciones generales</Label>
          <Textarea
            placeholder="Instrucciones de administración, contraindicaciones, etc."
            value={indicaciones}
            onChange={(e) => setIndicaciones(e.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
        <Button
          disabled={hasIncompleteMeds || loading}
          onClick={handleSave}
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initialData ? "Guardar Cambios" : "Guardar Prescripción"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
