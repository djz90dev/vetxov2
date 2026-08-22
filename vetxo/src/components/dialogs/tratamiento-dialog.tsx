"use client"

import { useState } from "react"
import { Loader2, Plus, Pill } from "lucide-react"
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
import type { TratamientoAPI } from "@/types/api"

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

export function TratamientoDialog({
  initialData,
  onSave,
  onClose,
  loading,
  visitaId,
}: {
  initialData?: TratamientoAPI
  onSave: (data: {
    medicamentoId: string
    medicamentoNombre: string
    dosis: string
    frecuencia: string
    duracion: string
    via?: string
    notas?: string
    inicio: string
    fin?: string
    visitaId?: string
  }) => void
  onClose: () => void
  loading: boolean
  visitaId?: string
}) {
  const { data: medsRes } = useMedications()
  const meds = medsRes?.data?.data ?? []
  const initialMedId = initialData?.medicamentoId || meds.find((m) => m.nombre === initialData?.medicamentoNombre && !initialData?.medicamentoId)?.id || ""
  const [medicamentoId, setMedicamentoId] = useState(initialMedId || (meds[0]?.id ?? ""))
  const [dosis, setDosis] = useState(initialData?.dosis ?? "")
  const [frecuencia, setFrecuencia] = useState(initialData?.frecuencia ?? "Cada 12 horas")
  const [via, setVia] = useState(initialData?.via ?? "Oral")
  const [duracion, setDuracion] = useState(initialData?.duracion ?? "")
  const [inicio, setInicio] = useState(initialData?.inicio ?? new Date().toISOString().split("T")[0])
  const [fin, setFin] = useState(initialData?.fin ?? "")
  const [notas, setNotas] = useState(initialData?.notas ?? "")
  const selectedMed = meds.find((m) => m.id === medicamentoId)
  const [showNewMed, setShowNewMed] = useState(false)
  const [newMedNombre, setNewMedNombre] = useState("")
  const [newMedLaboratorio, setNewMedLaboratorio] = useState("")
  const [newMedPresentacion, setNewMedPresentacion] = useState("")
  const createMedication = useCreateMedication()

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
          setMedicamentoId(res.data.id)
          setNewMedNombre("")
          setNewMedLaboratorio("")
          setNewMedPresentacion("")
          setShowNewMed(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear medicamento")),
      }
    )
  }

  return (
    <DialogContent className="font-sans sm:max-w-[600px]">
      <DialogHeader>
        <DialogTitle>{initialData ? "Editar Tratamiento" : "Nuevo Tratamiento"}</DialogTitle>
        <DialogDescription>{initialData ? "Actualiza los datos del tratamiento" : "Asigna un tratamiento al historial del paciente"}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Medicamento *</Label>
              <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setShowNewMed((v) => !v)}>
                <Plus className="mr-1 h-3 w-3" />
                Nuevo
              </Button>
            </div>
            {meds.length === 0 ? (
              <div className="flex items-center gap-2 rounded-md border border-dashed border-muted-foreground/30 p-3 text-sm text-muted-foreground">
                <Pill className="h-4 w-4 shrink-0" />
                <span>No hay medicamentos. Crea el primero.</span>
              </div>
            ) : (
              <Select value={medicamentoId} onValueChange={(v) => v && setMedicamentoId(v)}>
                <SelectTrigger>
                  <SelectValue>
                    {selectedMed ? `${selectedMed.nombre}${selectedMed.presentacion ? ` — ${selectedMed.presentacion}` : ""}` : ""}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {meds.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nombre}{m.presentacion ? ` — ${m.presentacion}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-2">
            <Label>Dosis</Label>
            <Input placeholder="Ej: 500mg, 1 tableta" value={dosis} onChange={(e) => setDosis(e.target.value)} />
          </div>
        </div>
        {showNewMed && (
          <div className="space-y-3 rounded-lg border border-border/50 p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Agregar medicamento al inventario para usarlo en el tratamiento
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
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Frecuencia</Label>
            <Select value={frecuencia} onValueChange={(v) => v && setFrecuencia(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {frequencyOptions.map((f) => (
                  <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Vía</Label>
            <Select value={via} onValueChange={(v) => v && setVia(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {routeOptions.map((r) => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Duración</Label>
            <Input placeholder="Ej: 7 días" value={duracion} onChange={(e) => setDuracion(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Fecha de inicio</Label>
            <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Fecha de fin</Label>
            <Input type="date" value={fin} onChange={(e) => setFin(e.target.value)} />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Notas</Label>
          <Textarea
            placeholder="Instrucciones adicionales, contraindicaciones, etc."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
        <Button
          disabled={!medicamentoId || !dosis || !duracion || loading}
          onClick={() =>
            onSave({
              medicamentoId,
              medicamentoNombre: selectedMed?.nombre ?? "",
              dosis,
              frecuencia,
              via,
              duracion,
              inicio,
              fin: fin || undefined,
              notas: notas || undefined,
              visitaId: visitaId || undefined,
            })
          }
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initialData ? "Guardar Cambios" : "Guardar Tratamiento"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
