"use client"

import { useState, useEffect } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { useDieta, useUpdateDieta, useDeleteDieta, useCreateDieta } from "@/hooks/queries/use-dietas"
import { exportDietaToPdf } from "@/lib/export-dieta-pdf"
import { toast } from "sonner"
import { ArrowLeft, Apple, Loader2, Pencil, Trash2, FileDown, FileStack, Calendar, Bell } from "lucide-react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogTrigger, DialogClose,
} from "@/components/ui/dialog"
import { PageContainer } from "@/components/layout/page-container"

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

export default function DietaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: res, isLoading } = useDieta(id)
  const updateMutation = useUpdateDieta()
  const deleteMutation = useDeleteDieta()
  const createMutation = useCreateDieta()
  const dieta = res?.data

  const [editing, setEditing] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({})

  useEffect(() => {
    if (dieta) {
      setForm({
        nombre: dieta.nombre,
        tipo: dieta.tipo,
        pesoActual: dieta.pesoActual?.toString() ?? "",
        pesoIdeal: dieta.pesoIdeal?.toString() ?? "",
        caloriasDiarias: dieta.caloriasDiarias?.toString() ?? "",
        proteinasG: dieta.proteinasG?.toString() ?? "",
        grasasG: dieta.grasasG?.toString() ?? "",
        carbohidratosG: dieta.carbohidratosG?.toString() ?? "",
        frecuencia: dieta.frecuencia ?? "",
        alimentoRecomendado: dieta.alimentoRecomendado ?? "",
        notas: dieta.notas ?? "",
        fechaProximaEvaluacion: dieta.fechaProximaEvaluacion ?? "",
      })
    }
  }, [dieta])

  function handleSave() {
    const payload: Record<string, unknown> = {
      nombre: form.nombre,
      tipo: form.tipo,
    }
    if (form.pesoActual) payload.pesoActual = parseFloat(form.pesoActual)
    if (form.pesoIdeal) payload.pesoIdeal = parseFloat(form.pesoIdeal)
    if (form.caloriasDiarias) payload.caloriasDiarias = parseFloat(form.caloriasDiarias)
    if (form.proteinasG) payload.proteinasG = parseFloat(form.proteinasG)
    if (form.grasasG) payload.grasasG = parseFloat(form.grasasG)
    if (form.carbohidratosG) payload.carbohidratosG = parseFloat(form.carbohidratosG)
    if (form.frecuencia) payload.frecuencia = form.frecuencia
    if (form.alimentoRecomendado) payload.alimentoRecomendado = form.alimentoRecomendado
    if (form.notas) payload.notas = form.notas
    if (form.fechaProximaEvaluacion) payload.fechaProximaEvaluacion = form.fechaProximaEvaluacion

    updateMutation.mutate({ id, data: payload }, {
      onSuccess: () => {
        toast.success("Dieta actualizada")
        setEditing(false)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar")),
    })
  }

  async function handleDownloadPdf() {
    if (!dieta) return
    setDownloadingPdf(true)
    try {
      await exportDietaToPdf({
        nombre: dieta.nombre,
        tipo: dieta.tipo,
        pacienteNombre: dieta.paciente?.nombre ?? "—",
        especie: dieta.paciente?.especie ?? "—",
        raza: dieta.paciente?.raza ?? "—",
        dueno: dieta.paciente?.dueno ?? "—",
        pesoActual: dieta.pesoActual,
        pesoIdeal: dieta.pesoIdeal,
        caloriasDiarias: dieta.caloriasDiarias,
        proteinasG: dieta.proteinasG,
        grasasG: dieta.grasasG,
        carbohidratosG: dieta.carbohidratosG,
        frecuencia: dieta.frecuencia,
        alimentoRecomendado: dieta.alimentoRecomendado,
        notas: dieta.notas,
        fechaInicio: dieta.fechaInicio,
        fechaFin: dieta.fechaFin,
      })
    } catch {
      toast.error("Error al generar PDF")
    } finally {
      setDownloadingPdf(false)
    }
  }

  function handleSaveAsTemplate() {
    if (!dieta) return
    createMutation.mutate({
      nombre: dieta.nombre,
      tipo: dieta.tipo,
      pesoActual: dieta.pesoActual ?? undefined,
      pesoIdeal: dieta.pesoIdeal ?? undefined,
      caloriasDiarias: dieta.caloriasDiarias ?? undefined,
      proteinasG: dieta.proteinasG ?? undefined,
      grasasG: dieta.grasasG ?? undefined,
      carbohidratosG: dieta.carbohidratosG ?? undefined,
      frecuencia: dieta.frecuencia ?? undefined,
      alimentoRecomendado: dieta.alimentoRecomendado ?? undefined,
      notas: dieta.notas ?? undefined,
      esPlantilla: true,
    } as Record<string, unknown>, {
      onSuccess: () => toast.success("Plantilla guardada"),
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al guardar plantilla")),
    })
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Dieta eliminada")
        router.push("/dietas")
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar")),
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!dieta) {
    return <p className="text-sm text-muted-foreground">Dieta no encontrada</p>
  }

  const Field = ({ label, value }: { label: string; value: string | number | null }) => (
    <div>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-medium">{value ?? "—"}</p>
    </div>
  )

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dietas")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Apple className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-semibold tracking-tight">{dieta.nombre}</h1>
              <p className="text-xs text-muted-foreground">
                {dieta.esPlantilla
                  ? "Plantilla"
                  : dieta.paciente
                    ? `${dieta.paciente.nombre} — ${dieta.paciente.dueno}`
                    : "—"
                }
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Guardar
              </Button>
            </>
          ) : (
            <>
              {dieta.paciente && (
                <Button variant="outline" onClick={handleDownloadPdf} disabled={downloadingPdf}>
                  {downloadingPdf ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileDown className="h-4 w-4 mr-2" />}
                  PDF
                </Button>
              )}
              {!dieta.esPlantilla && (
                <Button variant="outline" onClick={handleSaveAsTemplate} disabled={createMutation.isPending}>
                  <FileStack className="h-4 w-4 mr-2" />
                  Plantilla
                </Button>
              )}
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4 mr-2" />
                Editar
              </Button>
              <Dialog>
                <DialogTrigger render={<Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>} />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Eliminar dieta</DialogTitle>
                    <DialogDescription>
                      ¿Estás seguro? Esta acción no se puede deshacer.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-end gap-3 pt-4">
                    <DialogClose render={<Button variant="outline">Cancelar</Button>} />
                    <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                      {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Eliminar
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Información</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="grid gap-2">
                  <Label>Nombre</Label>
                  <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Tipo</Label>
                  <Select value={form.tipo ?? ""} onValueChange={(v) => setForm({ ...form, tipo: v ?? "" })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TIPOS_DIETA).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Frecuencia</Label>
                  <Input value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Alimento recomendado</Label>
                  <Input value={form.alimentoRecomendado} onChange={(e) => setForm({ ...form, alimentoRecomendado: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Notas</Label>
                  <textarea
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    value={form.notas}
                    onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  />
                </div>
              </>
            ) : (
              <>
                <Field label="Tipo" value={TIPOS_DIETA[dieta.tipo] ?? dieta.tipo} />
                <Field label="Frecuencia" value={dieta.frecuencia} />
                <Field label="Alimento recomendado" value={dieta.alimentoRecomendado} />
                <Field label="Notas" value={dieta.notas} />
                <Field label="Fecha inicio" value={new Date(dieta.fechaInicio).toLocaleDateString()} />
                <Field label="Fecha fin" value={dieta.fechaFin ? new Date(dieta.fechaFin).toLocaleDateString() : "—"} />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Peso</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="grid gap-2">
                  <Label>Peso actual (kg)</Label>
                  <Input type="number" step="0.1" value={form.pesoActual} onChange={(e) => setForm({ ...form, pesoActual: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Peso ideal (kg)</Label>
                  <Input type="number" step="0.1" value={form.pesoIdeal} onChange={(e) => setForm({ ...form, pesoIdeal: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <Field label="Peso actual" value={dieta.pesoActual ? `${dieta.pesoActual} kg` : null} />
                <Field label="Peso ideal" value={dieta.pesoIdeal ? `${dieta.pesoIdeal} kg` : null} />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Composición nutricional</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="grid gap-2">
                  <Label>Calorías/día</Label>
                  <Input type="number" value={form.caloriasDiarias} onChange={(e) => setForm({ ...form, caloriasDiarias: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Proteínas (g)</Label>
                  <Input type="number" step="0.1" value={form.proteinasG} onChange={(e) => setForm({ ...form, proteinasG: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Grasas (g)</Label>
                  <Input type="number" step="0.1" value={form.grasasG} onChange={(e) => setForm({ ...form, grasasG: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Carbohidratos (g)</Label>
                  <Input type="number" step="0.1" value={form.carbohidratosG} onChange={(e) => setForm({ ...form, carbohidratosG: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <Field label="Calorías/día" value={dieta.caloriasDiarias ? `${dieta.caloriasDiarias} kcal` : null} />
                <Field label="Proteínas" value={dieta.proteinasG ? `${dieta.proteinasG} g` : null} />
                <Field label="Grasas" value={dieta.grasasG ? `${dieta.grasasG} g` : null} />
                <Field label="Carbohidratos" value={dieta.carbohidratosG ? `${dieta.carbohidratosG} g` : null} />
              </>
            )}
          </CardContent>
        </Card>

        <Card className={dieta.fechaProximaEvaluacion ? "border-primary/20" : ""}>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Bell className="h-4 w-4 text-muted-foreground" />
              Re-evaluación
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label>Programar re-evaluación</Label>
                </div>
                <Input
                  type="date"
                  value={form.fechaProximaEvaluacion ? form.fechaProximaEvaluacion.split("T")[0] : ""}
                  onChange={(e) => setForm({ ...form, fechaProximaEvaluacion: e.target.value ? new Date(e.target.value).toISOString() : "" })}
                />
              </div>
            ) : dieta.fechaProximaEvaluacion ? (
              <>
                <div className="rounded-lg bg-primary/5 border border-primary/10 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Próxima evaluación</span>
                    <Badge variant={(() => {
                      const days = Math.ceil((new Date(dieta.fechaProximaEvaluacion).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                      if (days <= 0) return "destructive"
                      if (days <= 7) return "secondary"
                      return "outline"
                    })()}>
                      {(() => {
                        const days = Math.ceil((new Date(dieta.fechaProximaEvaluacion).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                        if (days <= 0) return "Vencida"
                        if (days === 1) return "Mañana"
                        return `${days} días`
                      })()}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium">
                    {new Date(dieta.fechaProximaEvaluacion).toLocaleDateString("es-PE", {
                      day: "numeric", month: "long", year: "numeric",
                    })}
                  </p>
                  {dieta.paciente && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => {
                        const fecha = new Date(dieta.fechaProximaEvaluacion!)
                        const fechaStr = fecha.toISOString().split("T")[0]
                        router.push(`/citas?patient=${dieta.paciente!.id}&date=${fechaStr}&reason=Re-evaluación nutricional: ${dieta.nombre}`)
                      }}
                    >
                      <Calendar className="h-3 w-3 mr-2" />
                      Agendar cita de re-evaluación
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-2">
                Sin re-evaluación programada
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
