"use client"

import { useState } from "react"
import { Plus, Loader2 } from "lucide-react"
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
import { useUsers } from "@/hooks/queries/use-users"
import { useAuthStore } from "@/stores/auth-store"
import type { VisitaAPI, TipoVisita } from "@/types/api"

const tipoOptions: { value: TipoVisita; label: string }[] = [
  { value: "VACUNACION", label: "Vacunación" },
  { value: "DESPARASITACION", label: "Desparasitación" },
  { value: "CONTROL", label: "Control" },
  { value: "REVISION", label: "Revisión" },
  { value: "CIRUGIA", label: "Cirugía" },
  { value: "OTRO", label: "Otro" },
]

export function VisitaDialog({
  initialData,
  onSave,
  onClose,
  loading,
}: {
  initialData?: VisitaAPI
  onSave: (data: {
    fecha: string
    tipo: TipoVisita
    motivo: string
    diagnostico: string
    precio?: number
    peso?: number
    hallazgos?: string
    notas: string
    veterinarioNombre: string
    inmunizacion?: {
      producto: string
      dosis?: string
      lote?: string
      fabricante?: string
      proximaDosis?: string
    }
  }) => void
  onClose: () => void
  loading: boolean
}) {
  const { data: usersRes } = useUsers({ rol: "VETERINARIO", limit: 100 })
  const veterinarios = usersRes?.data?.data ?? []
  const currentUser = useAuthStore((s) => s.user)
  const isVet = currentUser?.rol === "VETERINARIO"
  const defaultVetName = isVet ? (currentUser?.nombre ?? "") : ""

  const [fecha, setFecha] = useState(initialData?.fecha?.slice(0, 10) ?? new Date().toISOString().split("T")[0])
  const [tipo, setTipo] = useState<TipoVisita>(initialData?.tipo ?? "OTRO")
  const [motivo, setMotivo] = useState(initialData?.motivo ?? "")
  const [diagnostico, setDiagnostico] = useState(initialData?.diagnostico ?? "")
  const [peso, setPeso] = useState(initialData?.peso?.toString() ?? "")
  const [hallazgos, setHallazgos] = useState(initialData?.hallazgos ?? "")
  const [notas, setNotas] = useState(initialData?.notas ?? "")
  const [veterinarioNombre, setVeterinarioNombre] = useState(initialData?.veterinarioNombre ?? defaultVetName)

  const [inmProducto, setInmProducto] = useState(initialData?.inmunizaciones?.[0]?.producto ?? "")
  const [inmDosis, setInmDosis] = useState(initialData?.inmunizaciones?.[0]?.dosis ?? "")
  const [inmLote, setInmLote] = useState(initialData?.inmunizaciones?.[0]?.lote ?? "")
  const [inmFabricante, setInmFabricante] = useState(initialData?.inmunizaciones?.[0]?.fabricante ?? "")
  const [inmProximaDosis, setInmProximaDosis] = useState(initialData?.inmunizaciones?.[0]?.proximaDosis?.slice(0, 10) ?? "")

  const isInmunizacion = tipo === "VACUNACION" || tipo === "DESPARASITACION"

  function quickSelect(dias: number) {
    const d = new Date()
    d.setDate(d.getDate() + dias)
    setInmProximaDosis(d.toISOString().split("T")[0])
  }

  return (
    <DialogContent className="font-sans sm:max-w-[600px]">
      <DialogHeader>
        <DialogTitle>{initialData ? "Editar Visita" : "Nueva Visita"}</DialogTitle>
        <DialogDescription>
          {initialData ? "Actualiza los datos de la visita" : "Registra una nueva visita en el historial del paciente"}
        </DialogDescription>
      </DialogHeader>
        <div className="grid gap-4 py-4 overflow-y-auto max-h-[65vh] pr-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Fecha</Label>
              <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tipo de visita</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoVisita)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tipoOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Motivo</Label>
            <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej: Vacunación anual" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Peso (kg)</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                placeholder="0.0"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
              />
            </div>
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
        </div>
        <div className="space-y-2">
          <Label>Hallazgos Clínicos</Label>
          <Textarea
            placeholder="Mucosas, temperatura, hallazgos del examen físico..."
            value={hallazgos}
            onChange={(e) => setHallazgos(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Diagnóstico</Label>
          <Textarea
            placeholder="Diagnóstico del paciente..."
            value={diagnostico}
            onChange={(e) => setDiagnostico(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Notas adicionales</Label>
          <Textarea
            placeholder="Notas, observaciones, recomendaciones..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
        </div>
        {isInmunizacion && (
          <div className="space-y-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-800 dark:bg-blue-950/20">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                <Plus className="h-3 w-3" />
              </div>
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                {tipo === "VACUNACION" ? "Registro de Vacuna" : "Registro de Desparasitación"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Producto *</Label>
                <Input placeholder="Ej: Nobivac DHPPi" value={inmProducto} onChange={(e) => setInmProducto(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Dosis</Label>
                <Input placeholder="Ej: 1 ml" value={inmDosis} onChange={(e) => setInmDosis(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Lote</Label>
                <Input placeholder="Ej: LOT-12345" value={inmLote} onChange={(e) => setInmLote(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Fabricante</Label>
                <Input placeholder="Ej: MSD Animal Health" value={inmFabricante} onChange={(e) => setInmFabricante(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Próxima dosis</Label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={inmProximaDosis}
                  onChange={(e) => setInmProximaDosis(e.target.value)}
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="sm" className="text-xs h-9 shrink-0" onClick={() => quickSelect(90)}>+3m</Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-9 shrink-0" onClick={() => quickSelect(180)}>+6m</Button>
                <Button type="button" variant="outline" size="sm" className="text-xs h-9 shrink-0" onClick={() => quickSelect(365)}>+1a</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          disabled={!fecha || !motivo || loading || (isInmunizacion && !inmProducto)}
          onClick={() => {
            const payload: any = {
              fecha: `${fecha}T00:00:00.000Z`,
              tipo,
              motivo,
              diagnostico,
              peso: peso ? parseFloat(peso) : undefined,
              hallazgos: hallazgos || undefined,
              notas,
              veterinarioNombre,
            }
            if (isInmunizacion && inmProducto) {
              payload.inmunizacion = {
                producto: inmProducto,
                dosis: inmDosis || undefined,
                lote: inmLote || undefined,
                fabricante: inmFabricante || undefined,
                proximaDosis: inmProximaDosis ? `${inmProximaDosis}T00:00:00.000Z` : undefined,
              }
            }
            onSave(payload)
          }}
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initialData ? "Guardar Cambios" : "Guardar Visita"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
