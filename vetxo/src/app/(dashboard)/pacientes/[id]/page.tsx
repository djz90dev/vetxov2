"use client"

import { useState, useRef } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Calendar, FileText, Pencil, Trash2, Save, X, AlertTriangle, Loader2, RotateCcw, Eye, Camera, Apple, ExternalLink, History, ClipboardCheck, Scissors, Bed, MessageCircle } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { usePatient, useUpdatePatient, useDeletePatient } from "@/hooks/queries/use-patients"
import { useHistoriales, useHistorial, useTratamientos, usePrescripciones } from "@/hooks/queries/use-medical-records"
import { useDietas } from "@/hooks/queries/use-dietas"
import { useModulos } from "@/hooks/queries/use-modulos"
import { useClinicConfig } from "@/hooks/queries/use-clinic-config"
import { useHospitalizaciones } from "@/hooks/queries/use-hospitalizacion"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { WeightChart } from "@/components/weight-chart"
import { uploadService } from "@/services/upload.service"
import { EvaluacionNutricionalWizard } from "@/components/features/evaluacion-nutricional-wizard"
import { useCitasPeluqueria } from "@/hooks/queries/use-citas-peluqueria"
import { imageUrl } from "@/lib/image-url"
import type { PacienteAPI, VisitaAPI, TratamientoAPI, PrescripcionAPI } from "@/types/api"
import { TEMPLATES_POR_DEFECTO, resolveTemplate, openWhatsApp } from "@/lib/whatsapp-links"
import { PageContainer } from "@/components/layout/page-container"

export default function PacienteDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const { data: patientResp, isLoading, error } = usePatient(id)
  const patient = patientResp?.data
  const updateMutation = useUpdatePatient()
  const deleteMutation = useDeletePatient()
  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [form, setForm] = useState<PacienteAPI | null>(null)
  const [uploadingFoto, setUploadingFoto] = useState(false)
  const fotoInputRef = useRef<HTMLInputElement>(null)

  const { data: historialesRes } = useHistoriales(
    patient ? { pacienteId: patient.id, limit: 1 } : undefined,
  )
  const historialId = historialesRes?.data?.data?.[0]?.id ?? ""
  const { data: historialRes } = useHistorial(historialId)
  const { data: tratamientosRes } = useTratamientos(historialId)
  const { data: prescripcionesRes } = usePrescripciones(historialId)
  const { data: dietasRes } = useDietas({ pacienteId: id, limit: 10, incluirInactivos: "true" })
  const { data: hospRes } = useHospitalizaciones({ pacienteId: id, limit: 10 })
  const { data: citasPelRes } = useCitasPeluqueria({ pacienteId: id, limit: 50 })
  const citasPeluqueria = citasPelRes?.data?.data ?? []
  const { data: modulosRes } = useModulos()
  const { data: configRes } = useClinicConfig()
  const { canAccess } = usePlanFeatures()
  const modulosActivos: string[] = modulosRes?.data?.activos ?? []
  const peluqueriaVisible =
    modulosActivos.includes("peluqueria") && canAccess("peluqueria")
  const dietasVisible = modulosActivos.includes("dietas") && canAccess("dietas")
  const hospitalizacionVisible =
    modulosActivos.includes("hospitalizacion") && canAccess("hospitalizacion")
  const wspActivo = modulosRes?.data?.activos?.includes("recordatorios_whatsapp") ?? false
  const wspTemplates = configRes?.data?.recordatoriosWhatsapp ?? {}

  const visitas = historialRes?.data?.visitas ?? []
  const tratamientos = tratamientosRes?.data ?? []
  const prescripciones = prescripcionesRes?.data ?? []

  function initForm(p: PacienteAPI) {
    setForm({ ...p })
    setEditing(true)
  }

  async function handleFotoUpload(file: File) {
    setUploadingFoto(true)
    try {
      const res = await uploadService.foto(id, file)
      toast.success("Foto actualizada")
      window.location.reload()
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Error al subir la foto"))
    } finally {
      setUploadingFoto(false)
    }
  }

  function handleSave() {
    if (!form) return
    const dto = {
      nombre: form.nombre,
      especie: form.especie,
      raza: form.raza,
      sexo: form.sexo,
      fechaNacimiento: form.fechaNacimiento,
      peso: form.peso,
      color: form.color,
      esterilizado: form.esterilizado,
      dueno: form.dueno,
      identificacion: form.identificacion,
      telefono: form.telefono,
      email: form.email,
      direccion: form.direccion,
    }
    updateMutation.mutate(
      { id, data: dto },
      {
        onSuccess: () => {
          toast.success("Paciente actualizado")
          setEditing(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar paciente")),
      }
    )
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Paciente eliminado")
        router.push("/pacientes")
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar paciente")),
    })
  }

  function handleRestore() {
    updateMutation.mutate(
      { id, data: { activo: true } },
      {
        onSuccess: () => toast.success("Paciente habilitado"),
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al habilitar paciente")),
      }
    )
  }

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !patient) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-muted-foreground">
        <p className="text-lg">Paciente no encontrado</p>
        <Button variant="outline" size="sm" onClick={() => router.push("/pacientes")}>
          Volver a pacientes
        </Button>
      </div>
    )
  }

  const p = form ?? patient

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/pacientes")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-14 w-14 border-2 border-border relative">
            <AvatarImage src={imageUrl(patient.foto)} alt={patient.nombre} />
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
              {patient.nombre[0]}
            </AvatarFallback>
            <input
              ref={fotoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFotoUpload(file)
              }}
            />
            <button
              type="button"
              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              disabled={uploadingFoto}
              onClick={() => fotoInputRef.current?.click()}
            >
              {uploadingFoto ? <Loader2 className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
            </button>
          </Avatar>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-2xl font-semibold">{patient.nombre}</h2>
              <Badge
                variant="outline"
                className={
                  patient.activo
                    ? "border-primary/20 bg-primary/10 text-primary"
                    : "border-destructive/20 bg-destructive/10 text-destructive"
                }
              >
                {patient.activo ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {patient.especie === "perro" ? "Perro" : "Gato"} · {patient.raza} · {patient.sexo === "macho" ? "Macho" : "Hembra"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {wspActivo && patient?.telefono && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950"
              onClick={() => {
                const tpl = wspTemplates["personalizado"]?.plantilla ?? TEMPLATES_POR_DEFECTO["personalizado"]
                const msg = resolveTemplate(tpl, {
                  dueno: patient.dueno ?? "",
                  paciente: patient.nombre ?? "",
                  especie: patient.especie ?? "",
                  raza: patient.raza ?? "",
                  clinica: configRes?.data?.nombreClinica ?? "",
                  telefono: configRes?.data?.telefono ?? "",
                })
                openWhatsApp(patient.telefono, msg)
              }}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </Button>
          )}
          {editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => { setEditing(false); setForm(null) }}>
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Guardar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => initForm(patient)}>
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </Button>
              {patient.activo ? (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                  <DialogTrigger render={<Button variant="outline" size="sm" className="text-destructive" />}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Eliminar
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                          <AlertTriangle className="h-5 w-5 text-destructive" />
                        </div>
                        <DialogTitle>Eliminar Paciente</DialogTitle>
                      </div>
                      <DialogDescription>
                        ¿Estás seguro de que deseas eliminar a <strong>{patient.nombre}</strong>? Esta acción no se puede deshacer.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                        Cancelar
                      </Button>
                      <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                        {deleteMutation.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="mr-2 h-4 w-4" />
                        )}
                        Eliminar
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              ) : (
                <Button variant="outline" size="sm" onClick={handleRestore} disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="mr-2 h-4 w-4" />
                  )}
                  Habilitar
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Información</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {editing && form ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Nombre</Label>
                  <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Especie</Label>
                  <Select value={form.especie} onValueChange={(v) => setForm({ ...form, especie: v as "perro" | "gato" })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="perro">Perro</SelectItem>
                      <SelectItem value="gato">Gato</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Raza</Label>
                  <Input value={form.raza} onChange={(e) => setForm({ ...form, raza: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Sexo</Label>
                  <Select value={form.sexo} onValueChange={(v) => setForm({ ...form, sexo: v as "macho" | "hembra" })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="macho">Macho</SelectItem>
                      <SelectItem value="hembra">Hembra</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Fecha de Nacimiento</Label>
                  <Input value={form.fechaNacimiento} onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Peso (kg)</Label>
                  <Input type="number" value={form.peso} onChange={(e) => setForm({ ...form, peso: Number(e.target.value) })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Color</Label>
                  <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="flex items-center gap-2 py-1">
                  <input
                    id="edit-esterilizado"
                    type="checkbox"
                    checked={form.esterilizado}
                    onChange={(e) => setForm({ ...form, esterilizado: e.target.checked })}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <Label htmlFor="edit-esterilizado" className="text-xs cursor-pointer">Esterilizado / Castrado</Label>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nombre</span>
                  <span className="font-medium">{patient.nombre}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Especie</span>
                  <span className="font-medium">{patient.especie === "perro" ? "Perro" : "Gato"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Raza</span>
                  <span className="font-medium">{patient.raza}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sexo</span>
                  <span className="font-medium capitalize">{patient.sexo}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fecha Nac.</span>
                  <span className="font-medium">{new Date(patient.fechaNacimiento).toLocaleDateString("es-PE")}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Peso</span>
                  <span className="font-medium">{patient.peso ? `${patient.peso} kg` : "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Color</span>
                  <span className="font-medium">{patient.color}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Esterilizado</span>
                  <span className="font-medium">{patient.esterilizado ? "Sí" : "No"}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Dueño</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {editing && form ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Nombre</Label>
                  <Input value={form.dueno} onChange={(e) => setForm({ ...form, dueno: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Cédula / RIF</Label>
                  <Input value={form.identificacion ?? ""} onChange={(e) => setForm({ ...form, identificacion: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Teléfono</Label>
                  <Input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Email</Label>
                  <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Dirección</Label>
                  <Input value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} className="h-8" />
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nombre</span>
                  <span className="font-medium">{patient.dueno}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cédula / RIF</span>
                  <span className="font-medium">{patient.identificacion ?? "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Teléfono</span>
                  <span className="font-medium">{patient.telefono}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{patient.email}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dirección</span>
                  <span className="font-medium text-right max-w-[200px]">{patient.direccion}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Acciones Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" onClick={() => router.push(`/citas?patient=${patient.id}`)}>
              <Calendar className="mr-2 h-4 w-4" />
              Nueva Cita
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => router.push(historialId ? `/historiales/${historialId}` : `/historiales?patient=${patient.id}`)}>
              <FileText className="mr-2 h-4 w-4" />
              Ver Historial
            </Button>
            {hospitalizacionVisible && (
              <Button variant="outline" className="w-full justify-start" onClick={() => router.push(`/hospitalizaciones?pacienteId=${patient.id}`)}>
                <Bed className="mr-2 h-4 w-4" />
                Hospitalización
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="columns-1 lg:columns-2 gap-6 [&>*]:break-inside-avoid [&>*]:mb-6">
          {dietasVisible && (
          <Card className="border-border/50">
            <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-heading">Historial de Dietas</CardTitle>
          <div className="flex items-center gap-2">
            <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
              <DialogTrigger render={<Button variant="ghost" size="sm" className="h-7 text-xs gap-1" />}>
                <ClipboardCheck className="h-3 w-3" />
                Evaluar
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <EvaluacionNutricionalWizard onClose={() => setWizardOpen(false)} pacienteId={patient.id} />
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => router.push(`/dietas?pacienteId=${patient.id}`)}>
              Ver todas <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!dietasRes?.data?.data?.length ? (
            <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
              <Apple className="h-8 w-8" />
              <p className="text-sm">Sin dietas registradas</p>
              <Button variant="outline" size="sm" onClick={() => router.push(`/dietas?pacienteId=${patient.id}`)}>
                Nueva dieta
              </Button>
            </div>
          ) : (
            <div className="relative pl-6 space-y-0">
              <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
              {[...dietasRes.data.data].reverse().map((d, i) => (
                <div
                  key={d.id}
                  className="relative pb-4 last:pb-0 cursor-pointer group"
                  onClick={() => router.push(`/dietas/${d.id}`)}
                >
                  <div className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 ${
                    !d.activo
                      ? "border-muted-foreground/30 bg-background"
                      : i === dietasRes.data.data.length - 1
                        ? "border-primary bg-primary"
                        : "border-border bg-background group-hover:border-primary/50 transition-colors"
                  }`} />
                  <div className="rounded-lg border border-border/50 p-3 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{d.nombre}</p>
                        <p className="text-xs text-muted-foreground capitalize">{d.tipo.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!d.activo && (
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Inactiva</span>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(d.fechaInicio).toLocaleDateString("es-PE", { month: "short", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                    {(d.caloriasDiarias || d.frecuencia) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {d.caloriasDiarias && `${d.caloriasDiarias} kcal/día`}
                        {d.caloriasDiarias && d.frecuencia && " · "}
                        {d.frecuencia}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
          )}

          <WeightChart
            visitas={visitas}
            currentPeso={patient.peso}
            pacienteNombre={patient.nombre}
          />

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg font-heading">Historial de Visitas</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="visitas">
                <TabsList>
                  <TabsTrigger value="visitas">Visitas</TabsTrigger>
                  <TabsTrigger value="tratamientos">Tratamientos</TabsTrigger>
                  <TabsTrigger value="prescripciones">Prescripciones</TabsTrigger>
                </TabsList>
                <TabsContent value="visitas" className="mt-4">
                  {visitas.length === 0 ? (
                    <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                      No hay visitas registradas
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Motivo</TableHead>
                          <TableHead>Diagnóstico</TableHead>
                          <TableHead>Peso</TableHead>
                          <TableHead>Veterinario</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visitas.map((v: VisitaAPI) => (
                          <TableRow key={v.id}>
                            <TableCell className="text-sm">{new Date(v.fecha).toLocaleDateString("es")}</TableCell>
                            <TableCell className="text-sm">{v.motivo}</TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{v.diagnostico}</TableCell>
                            <TableCell className="text-sm">{v.peso ? `${v.peso} kg` : "—"}</TableCell>
                            <TableCell className="text-sm">{v.veterinarioNombre}</TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); router.push(`/historiales/${historialId}/visitas/${v.id}`) }}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>
                <TabsContent value="tratamientos">
                  {tratamientos.length === 0 ? (
                    <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                      No hay tratamientos registrados
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Medicamento</TableHead>
                          <TableHead>Dosis</TableHead>
                          <TableHead>Frecuencia</TableHead>
                          <TableHead>Inicio</TableHead>
                          <TableHead>Visita</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tratamientos.map((t: TratamientoAPI) => {
                          const v = t.visitaId ? visitas.find((x) => x.id === t.visitaId) : undefined
                          return (
                            <TableRow key={t.id}>
                              <TableCell className="text-sm font-medium">{t.medicamentoNombre}</TableCell>
                              <TableCell className="text-sm">{t.dosis}</TableCell>
                              <TableCell className="text-sm">{t.frecuencia}</TableCell>
                              <TableCell className="text-sm">{new Date(t.inicio).toLocaleDateString("es")}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{v ? new Date(v.fecha).toLocaleDateString("es") : "—"}</TableCell>
                              <TableCell>
                                <Badge variant={t.estado === "activo" ? "default" : "secondary"}>{t.estado}</Badge>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>
                <TabsContent value="prescripciones">
                  {prescripciones.length === 0 ? (
                    <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                      No hay prescripciones registradas
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Medicamentos</TableHead>
                          <TableHead>Veterinario</TableHead>
                          <TableHead>Visita</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {prescripciones.map((p: PrescripcionAPI) => {
                          const v = p.visitaId ? visitas.find((x) => x.id === p.visitaId) : undefined
                          return (
                            <TableRow key={p.id}>
                              <TableCell className="text-sm">{new Date(p.fecha).toLocaleDateString("es")}</TableCell>
                              <TableCell className="text-sm">{p.medicamentos?.length ?? 0} medicamento(s)</TableCell>
                              <TableCell className="text-sm">{p.veterinarioNombre}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{v ? new Date(v.fecha).toLocaleDateString("es") : "—"}</TableCell>
                              <TableCell>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/historiales/${historialId}/prescripciones/${p.id}`)}>
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {hospitalizacionVisible && (
          <Card className="border-border/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <Bed className="h-4 w-4" />
                Hospitalización
            {hospRes?.data?.some((h) => h.estado === "activa") && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
              </span>
            )}
          </CardTitle>
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => router.push(`/hospitalizaciones?pacienteId=${patient.id}`)}>
            Ver historial <ExternalLink className="h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent>
          {!hospRes?.data?.length ? (
            <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
              <Bed className="h-8 w-8" />
              <p className="text-sm">Sin hospitalizaciones registradas</p>
              <Button variant="outline" size="sm" onClick={() => router.push(`/hospitalizaciones?pacienteId=${patient.id}`)}>
                Hospitalizar
              </Button>
            </div>
          ) : (
            <div className="relative pl-6 space-y-0">
              <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
              {hospRes.data.map((h) => (
                <div
                  key={h.id}
                  className="relative pb-4 last:pb-0 cursor-pointer group"
                  onClick={() => router.push(`/hospitalizaciones/${h.id}`)}
                >
                  <div className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 ${
                    h.estado === "activa"
                      ? "border-red-500 bg-red-500"
                      : h.estado === "dada_de_alta"
                        ? "border-emerald-500 bg-emerald-500"
                        : "border-border bg-background group-hover:border-primary/50 transition-colors"
                  }`} />
                  <div className="rounded-lg border border-border/50 p-3 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{h.motivo}</p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                          h.estado === "activa"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                        }`}>
                          {h.estado === "activa" ? "Activa" : "Alta"}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(h.ingreso).toLocaleDateString("es", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {h.jaula && `📍 ${h.jaula} · `}
                      {h.diagnostico ?? h.motivo}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
          )}

      {peluqueriaVisible && (
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading">Historial de Peluquería / Spa</CardTitle>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => router.push(`/peluqueria`)}>
              Ver servicios <ExternalLink className="h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            {citasPeluqueria.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <Scissors className="h-8 w-8" />
                <p className="text-sm">Sin servicios de peluquería registrados</p>
                <Button variant="outline" size="sm" onClick={() => router.push("/peluqueria")}>
                  Agendar cita
                </Button>
              </div>
            ) : (
              <div className="relative pl-6 space-y-0">
                <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
                {citasPeluqueria.map((c) => {
                  const colorMap: Record<string, string> = {
                    completada: "border-green-500 bg-green-500",
                    confirmada: "border-blue-500 bg-blue-500",
                    pendiente: "border-amber-500 bg-amber-500",
                    cancelada: "border-muted-foreground/30 bg-background",
                  }
                  return (
                    <div key={c.id} className="relative pb-4 last:pb-0">
                      <div className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 ${
                        colorMap[c.estado] ?? "border-border bg-background"
                      }`} />
                      <div className="rounded-lg border border-border/50 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{c.servicio?.nombre ?? "Servicio"}</p>
                            <p className="text-xs text-muted-foreground">{c.paciente?.nombre} · {c.paciente?.dueno}</p>
                          </div>
                          <Badge className={`text-[10px] ${
                            c.estado === "completada" ? "bg-green-100 text-green-700" :
                            c.estado === "cancelada" ? "bg-muted text-muted-foreground" :
                            c.estado === "confirmada" ? "bg-blue-100 text-blue-700" :
                            "bg-amber-100 text-amber-700"
                          }`}>
                            {c.estado}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(c.fecha).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })} · {c.hora}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      </div>
    </PageContainer>
  )
}
