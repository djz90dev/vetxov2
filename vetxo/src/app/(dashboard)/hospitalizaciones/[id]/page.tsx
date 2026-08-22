"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { toast } from "sonner"
import { Loader2, Bed, Clock, Thermometer, Pill, StickyNote, CheckCircle2, XCircle, AlertTriangle, ArrowLeft, Syringe, FileDown } from "lucide-react"
import {
  useHospitalizacion,
  useUpdateHospitalizacion,
  useEgresoHospitalizacion,
  useRegistrarConstantes,
  useAdministrarMedicamento,
  useScheduleMedicacion,
  useAgregarObservacion,
  useUpdateKardexItem,
} from "@/hooks/queries/use-hospitalizacion"
import { useAuthStore } from "@/stores/auth-store"
import { exportHospitalizacionToPdf } from "@/lib/export-pdf"
import { PageContainer } from "@/components/layout/page-container"
import type { KardexItemAPI } from "@/types/api"

const tipoIcono: Record<string, React.ReactNode> = {
  constante_vital: <Thermometer className="h-4 w-4" />,
  medicamento: <Pill className="h-4 w-4" />,
  observacion: <StickyNote className="h-4 w-4" />,
  procedimiento: <Syringe className="h-4 w-4" />,
}

const tipoColor: Record<string, string> = {
  constante_vital: "border-blue-500 bg-blue-500",
  medicamento: "border-purple-500 bg-purple-500",
  observacion: "border-amber-500 bg-amber-500",
  procedimiento: "border-cyan-500 bg-cyan-500",
}

export default function KardexDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const userName = useAuthStore((s) => s.user?.nombre ?? "")

  const { data: h, isLoading, error } = useHospitalizacion(id)
  const egresoMutation = useEgresoHospitalizacion()
  const constantesMutation = useRegistrarConstantes()
  const medicamentoMutation = useAdministrarMedicamento()
  const scheduleMutation = useScheduleMedicacion()
  const observacionMutation = useAgregarObservacion()
  const updateKardexMutation = useUpdateKardexItem()

  const [editOpen, setEditOpen] = useState(false)
  const [constantesOpen, setConstantesOpen] = useState(false)
  const [medOpen, setMedOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [obsOpen, setObsOpen] = useState(false)
  const [egresoOpen, setEgresoOpen] = useState(false)
  const updateMutation = useUpdateHospitalizacion()
  const [editForm, setEditForm] = useState({ motivo: "", diagnostico: "", jaula: "", notas: "" })

  const [constForm, setConstForm] = useState({
    temperatura: 38.5, frecuenciaCardiaca: 120, frecuenciaRespiratoria: 30,
    peso: undefined as number | undefined, saturacionO2: undefined as number | undefined,
    observaciones: "",
  })
  const [medForm, setMedForm] = useState({
    descripcion: "", dosis: "", via: "oral", administradoPor: userName, observaciones: "",
  })
  const [scheduleForm, setScheduleForm] = useState({
    medicamentoNombre: "", dosis: "", via: "oral", frecuencia: "cada_8_horas",
    duracionDias: 3, administradoPor: userName,
  })
  const [obsForm, setObsForm] = useState({ descripcion: "", administradoPor: userName })

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !h) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-muted-foreground">
        <p className="text-lg">Hospitalización no encontrada</p>
        <Button variant="outline" size="sm" onClick={() => router.push("/hospitalizaciones")}>
          Volver
        </Button>
      </div>
    )
  }

  const kardexItems = h.kardex ?? []
  const pendientes = kardexItems.filter((k) => !k.completado && !k.skipped && k.tipo === "medicamento" && k.programadoPara)
  const completados = kardexItems.filter((k) => k.completado)
  const duracion = () => {
    const inicio = new Date(h.ingreso)
    const fin = h.egreso ? new Date(h.egreso) : new Date()
    const dias = Math.floor((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24))
    const horas = Math.floor(((fin.getTime() - inicio.getTime()) % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    return `${dias}d ${horas}h`
  }

  function handleEdit() {
    if (!editForm.motivo) { toast.error("El motivo es requerido"); return }
    updateMutation.mutate(
      { id, data: editForm },
      {
        onSuccess: () => { toast.success("Ingreso actualizado"); setEditOpen(false) },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar")),
      }
    )
  }

  function handleConstantes() {
    constantesMutation.mutate(
      { hospitalizacionId: id, data: constForm },
      {
        onSuccess: () => { toast.success("Constantes registradas"); setConstantesOpen(false) },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al registrar constantes")),
      }
    )
  }

  function handleMedicamento() {
    if (!medForm.descripcion || !medForm.dosis) { toast.error("Completa los campos"); return }
    medicamentoMutation.mutate(
      { hospitalizacionId: id, data: { ...medForm, completado: true } },
      {
        onSuccess: () => { toast.success("Medicamento administrado"); setMedOpen(false); setMedForm({ descripcion: "", dosis: "", via: "oral", administradoPor: userName, observaciones: "" }) },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al administrar")),
      }
    )
  }

  function handleSchedule() {
    if (!scheduleForm.medicamentoNombre || !scheduleForm.dosis) { toast.error("Completa los campos"); return }
    scheduleMutation.mutate(
      { hospitalizacionId: id, data: { ...scheduleForm, inicio: new Date().toISOString() } },
      {
        onSuccess: (items) => { toast.success(`${items.length} dosis programadas`); setScheduleOpen(false) },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al programar")),
      }
    )
  }

  function handleObservacion() {
    if (!obsForm.descripcion) { toast.error("Escribe la observación"); return }
    observacionMutation.mutate(
      { hospitalizacionId: id, data: obsForm },
      {
        onSuccess: () => { toast.success("Observación agregada"); setObsOpen(false); setObsForm({ descripcion: "", administradoPor: userName }) },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al agregar observación")),
      }
    )
  }

  function handleEgreso() {
    egresoMutation.mutate(id, {
      onSuccess: () => { toast.success("Paciente dado de alta"); setEgresoOpen(false) },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al dar de alta")),
    })
  }

  function handleToggleKardex(item: KardexItemAPI, completado: boolean) {
    updateKardexMutation.mutate({
      hospitalizacionId: id, kardexId: item.id,
      data: { completado, skipped: !completado },
    })
  }

  const esActiva = h.estado === "activa"

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/hospitalizaciones")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <Bed className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-xl font-semibold">{h.paciente?.nombre}</h2>
              <Badge className={esActiva ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"}>
                {esActiva ? "Hospitalizado" : "Alta"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {h.paciente?.especie} · {h.paciente?.raza} · {h.paciente?.dueno}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{duracion()}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditForm({
                motivo: h.motivo ?? "",
                diagnostico: h.diagnostico ?? "",
                jaula: h.jaula ?? "",
                notas: h.notas ?? "",
              })
              setEditOpen(true)
            }}
          >
            Editar Ingreso
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const items = h.kardex ?? []
              exportHospitalizacionToPdf({
                pacienteNombre: h.paciente?.nombre ?? "",
                especie: h.paciente?.especie ?? "",
                raza: h.paciente?.raza ?? "",
                dueno: h.paciente?.dueno ?? "",
                motivo: h.motivo,
                diagnostico: h.diagnostico,
                jaula: h.jaula,
                ingreso: h.ingreso,
                egreso: h.egreso,
                duracion: duracion(),
                estado: h.estado,
                veterinarioNombre: h.veterinario?.nombre,
                items: items.map((k) => ({
                  tipo: k.tipo,
                  descripcion: k.descripcion,
                  dosis: k.dosis,
                  via: k.via,
                  frecuencia: k.frecuencia,
                  administradoPor: k.administradoPor,
                  aplicadoEn: k.aplicadoEn,
                  constanteVital: k.constanteVital,
                  observaciones: k.observaciones,
                  completado: k.completado,
                })),
              })
            }}
          >
            <FileDown className="mr-2 h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Motivo</p>
              <p className="text-sm font-medium">{h.motivo}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Diagnóstico</p>
              <p className="text-sm">{h.diagnostico ?? "—"}</p>
            </div>
            {h.jaula && (
              <div>
                <p className="text-xs text-muted-foreground">Jaula</p>
                <p className="text-sm font-medium">{h.jaula}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Ingreso</p>
              <p className="text-sm">{new Date(h.ingreso).toLocaleString("es")}</p>
            </div>
            {h.egreso && (
              <div>
                <p className="text-xs text-muted-foreground">Egreso</p>
                <p className="text-sm">{new Date(h.egreso).toLocaleString("es")}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {esActiva && (
        <div className="flex flex-wrap gap-2">
          <Dialog open={constantesOpen} onOpenChange={setConstantesOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <Thermometer className="mr-2 h-4 w-4" /> Registrar Constantes
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader><DialogTitle>Constantes Vitales</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="space-y-2">
                  <Label>Temperatura (°C)</Label>
                  <Input type="number" step="0.1" value={constForm.temperatura}
                    onChange={(e) => setConstForm({ ...constForm, temperatura: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label>FC (lpm)</Label>
                  <Input type="number" value={constForm.frecuenciaCardiaca}
                    onChange={(e) => setConstForm({ ...constForm, frecuenciaCardiaca: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label>FR (rpm)</Label>
                  <Input type="number" value={constForm.frecuenciaRespiratoria}
                    onChange={(e) => setConstForm({ ...constForm, frecuenciaRespiratoria: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label>Peso (kg)</Label>
                  <Input type="number" step="0.1" value={constForm.peso ?? ""}
                    onChange={(e) => setConstForm({ ...constForm, peso: e.target.value ? parseFloat(e.target.value) : undefined })} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>SpO2 (%)</Label>
                  <Input type="number" value={constForm.saturacionO2 ?? ""}
                    onChange={(e) => setConstForm({ ...constForm, saturacionO2: e.target.value ? parseInt(e.target.value) : undefined })} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Observaciones</Label>
                  <Input value={constForm.observaciones}
                    onChange={(e) => setConstForm({ ...constForm, observaciones: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConstantesOpen(false)}>Cancelar</Button>
                <Button onClick={handleConstantes} disabled={constantesMutation.isPending}>
                  {constantesMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Registrar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={medOpen} onOpenChange={setMedOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <Pill className="mr-2 h-4 w-4" /> Administrar Medicamento
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader><DialogTitle>Administrar Medicamento</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Medicamento *</Label>
                  <Input value={medForm.descripcion} onChange={(e) => setMedForm({ ...medForm, descripcion: e.target.value })} placeholder="Ej: Amoxicilina" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Dosis *</Label>
                    <Input value={medForm.dosis} onChange={(e) => setMedForm({ ...medForm, dosis: e.target.value })} placeholder="50mg" />
                  </div>
                  <div className="space-y-2">
                    <Label>Vía</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                      value={medForm.via} onChange={(e) => setMedForm({ ...medForm, via: e.target.value })}>
                      <option value="oral">Oral</option>
                      <option value="iv">IV</option>
                      <option value="im">IM</option>
                      <option value="sc">SC</option>
                      <option value="topica">Tópica</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Observaciones</Label>
                  <Input value={medForm.observaciones} onChange={(e) => setMedForm({ ...medForm, observaciones: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setMedOpen(false)}>Cancelar</Button>
                <Button onClick={handleMedicamento} disabled={medicamentoMutation.isPending}>
                  {medicamentoMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Administrar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <Clock className="mr-2 h-4 w-4" /> Programar Medicación
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader><DialogTitle>Programar Tomas</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Medicamento *</Label>
                  <Input value={scheduleForm.medicamentoNombre} onChange={(e) => setScheduleForm({ ...scheduleForm, medicamentoNombre: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Dosis *</Label>
                    <Input value={scheduleForm.dosis} onChange={(e) => setScheduleForm({ ...scheduleForm, dosis: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Vía</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                      value={scheduleForm.via} onChange={(e) => setScheduleForm({ ...scheduleForm, via: e.target.value })}>
                      <option value="oral">Oral</option>
                      <option value="iv">IV</option>
                      <option value="im">IM</option>
                      <option value="sc">SC</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Frecuencia</Label>
                  <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={scheduleForm.frecuencia} onChange={(e) => setScheduleForm({ ...scheduleForm, frecuencia: e.target.value })}>
                    <option value="cada_4_horas">Cada 4 horas</option>
                    <option value="cada_6_horas">Cada 6 horas</option>
                    <option value="cada_8_horas">Cada 8 horas</option>
                    <option value="cada_12_horas">Cada 12 horas</option>
                    <option value="cada_24_horas">Cada 24 horas</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Duración (días)</Label>
                  <Input type="number" min={1} value={scheduleForm.duracionDias}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, duracionDias: parseInt(e.target.value) || 1 })} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setScheduleOpen(false)}>Cancelar</Button>
                <Button onClick={handleSchedule} disabled={scheduleMutation.isPending}>
                  {scheduleMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Programar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={obsOpen} onOpenChange={setObsOpen}>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>
              <StickyNote className="mr-2 h-4 w-4" /> Observación
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader><DialogTitle>Agregar Observación</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Observación *</Label>
                  <Input value={obsForm.descripcion} onChange={(e) => setObsForm({ ...obsForm, descripcion: e.target.value })} placeholder="Ej: Paciente alerta, come bien" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setObsOpen(false)}>Cancelar</Button>
                <Button onClick={handleObservacion} disabled={observacionMutation.isPending}>
                  {observacionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Agregar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="flex-1" />

          <Button variant="destructive" size="sm" onClick={() => setEgresoOpen(true)}>
            <CheckCircle2 className="mr-2 h-4 w-4" /> Dar de Alta
          </Button>
        </div>
      )}

      {pendientes.length > 0 && (
        <Card className="border-amber-500/20 dark:border-amber-500/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Próximas tomas ({pendientes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendientes.slice(0, 10).map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                  <div className="flex items-center gap-3">
                    <Pill className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-sm font-medium">{item.descripcion}</p>
                      <p className="text-xs text-muted-foreground">{item.dosis} · {item.via}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {item.programadoPara ? new Date(item.programadoPara).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }) : "—"}
                    </span>
                    {esActiva && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600"
                        onClick={() => handleToggleKardex(item, true)}>
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg font-heading">Kardex — Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {kardexItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              <Bed className="h-8 w-8" />
              <p className="text-sm">Sin registros en el kardex</p>
            </div>
          ) : (
            <div className="relative pl-8 space-y-0">
              <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border" />
              {kardexItems.map((item) => (
                <div key={item.id} className="relative pb-4 last:pb-0">
                  <div className={`absolute -left-[22px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-background ${tipoColor[item.tipo] ?? "border-border bg-background"}`} />
                  <div className={`rounded-lg border p-3 ${item.skipped ? "border-red-200 bg-red-50/50 dark:border-red-900/30 dark:bg-red-950/20" : "border-border/50"}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 flex-1 min-w-0">
                        <div className="mt-0.5 text-muted-foreground shrink-0">
                          {tipoIcono[item.tipo] ?? <StickyNote className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{item.descripcion}</p>
                          {item.tipo === "medicamento" && (
                            <p className="text-xs text-muted-foreground">
                              {item.dosis} · {item.via}
                              {item.frecuencia && ` · ${item.frecuencia.replace(/_/g, " ")}`}
                            </p>
                          )}
                          {item.tipo === "constante_vital" && item.constanteVital && (
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
                              <span>🌡 {item.constanteVital.temperatura}°C</span>
                              <span>💓 {item.constanteVital.frecuenciaCardiaca} lpm</span>
                              <span>🫁 {item.constanteVital.frecuenciaRespiratoria} rpm</span>
                              {item.constanteVital.peso && <span>⚖️ {item.constanteVital.peso} kg</span>}
                              {item.constanteVital.saturacionO2 && <span>🩸 SpO2: {item.constanteVital.saturacionO2}%</span>}
                            </div>
                          )}
                          {item.observaciones && (
                            <p className="text-xs text-muted-foreground mt-1 italic">{item.observaciones}</p>
                          )}
                          {item.administradoPor && (
                            <p className="text-xs text-muted-foreground mt-1">👨‍⚕️ {item.administradoPor}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                          {new Date(item.aplicadoEn).toLocaleDateString("es", { day: "numeric", month: "short" })}
                          {" "}
                          {new Date(item.aplicadoEn).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {item.skipped ? (
                          <Badge variant="outline" className="text-[10px] border-red-200 text-red-600 dark:border-red-800 dark:text-red-400">Saltado</Badge>
                        ) : item.completado ? (
                          <Badge variant="outline" className="text-[10px] border-emerald-200 text-emerald-600 dark:border-emerald-800 dark:text-emerald-400">✓</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] border-amber-200 text-amber-600 dark:border-amber-800 dark:text-amber-400">Pendiente</Badge>
                        )}
                        {esActiva && item.tipo === "medicamento" && !item.completado && (
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-emerald-600"
                              onClick={() => handleToggleKardex(item, true)}>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-red-600"
                              onClick={() => handleToggleKardex(item, false)}>
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Ingreso</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Motivo *</Label>
              <Input value={editForm.motivo} onChange={(e) => setEditForm({ ...editForm, motivo: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Diagnóstico</Label>
              <Input value={editForm.diagnostico} onChange={(e) => setEditForm({ ...editForm, diagnostico: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Jaula / Box</Label>
              <Input value={editForm.jaula} onChange={(e) => setEditForm({ ...editForm, jaula: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Notas</Label>
              <Input value={editForm.notas} onChange={(e) => setEditForm({ ...editForm, notas: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleEdit} disabled={updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={egresoOpen} onOpenChange={setEgresoOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Dar de Alta</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            ¿Confirmar egreso de <strong>{h.paciente?.nombre}</strong>?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEgresoOpen(false)}>Cancelar</Button>
            <Button onClick={handleEgreso} disabled={egresoMutation.isPending}>
              {egresoMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar Alta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
