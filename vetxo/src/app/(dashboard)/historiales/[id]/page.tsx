"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import {
  ArrowLeft, Plus, Printer, Download, MessageCircle,
  Pencil, Trash2, AlertTriangle, Eye, Loader2, Syringe, Pill,
  Search, ArrowUpDown, ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  useHistorial, useCreateVisita, useUpdateVisita, useDeleteVisita,
  useCreateTratamiento, useUpdateTratamiento, useDeleteTratamiento,
  useCreatePrescripcion, useUpdatePrescripcion, useDeletePrescripcion,
} from "@/hooks/queries/use-medical-records"
import { VisitaDialog } from "@/components/dialogs/visita-dialog"
import { TratamientoDialog } from "@/components/dialogs/tratamiento-dialog"
import { PrescripcionDialog } from "@/components/dialogs/prescripcion-dialog"
import { useModulos } from "@/hooks/queries/use-modulos"
import { useClinicConfig } from "@/hooks/queries/use-clinic-config"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { useInmunizaciones } from "@/hooks/queries/use-inmunizaciones"
import { useSortable } from "@/hooks/use-sortable"
import { EmptyState } from "@/components/ui/empty-state"
import { Timeline } from "@/components/features/timeline"
import { Reminders } from "@/components/features/reminders"
import { exportHistorialToPdf } from "@/lib/export-pdf"
import type { VisitaAPI, TratamientoAPI, PrescripcionAPI, InmunizacionAPI, TipoVisita } from "@/types/api"
import { TEMPLATES_POR_DEFECTO, resolveTemplate, openWhatsApp } from "@/lib/whatsapp-links"
import { PageContainer } from "@/components/layout/page-container"

export default function HistorialDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = (params.id as string) ?? ""
  const [createOpen, setCreateOpen] = useState(false)
  const [editVisita, setEditVisita] = useState<VisitaAPI | null>(null)
  const [deleteVisita, setDeleteVisita] = useState<VisitaAPI | null>(null)
  const [tratamientoOpen, setTratamientoOpen] = useState(false)
  const [prescripcionOpen, setPrescripcionOpen] = useState(false)
  const [selectedVisitaId, setSelectedVisitaId] = useState<string | null>(null)
  const [editTratamiento, setEditTratamiento] = useState<TratamientoAPI | null>(null)
  const [editPrescripcion, setEditPrescripcion] = useState<PrescripcionAPI | null>(null)
  const [deleteTratamiento, setDeleteTratamiento] = useState<TratamientoAPI | null>(null)
  const [deletePrescripcion, setDeletePrescripcion] = useState<PrescripcionAPI | null>(null)

  const { data: historialRes, isLoading } = useHistorial(id)
  const historial = historialRes?.data
  const { data: modulosRes } = useModulos()
  const { data: configRes } = useClinicConfig()
  const { canAccess } = usePlanFeatures()
  const wspActivo = modulosRes?.data?.activos?.includes("recordatorios_whatsapp") ?? false
  const wspTemplates = configRes?.data?.recordatoriosWhatsapp ?? {}
  const createVisita = useCreateVisita()
  const updateVisita = useUpdateVisita()
  const deleteVisitaMut = useDeleteVisita()
  const createTratamiento = useCreateTratamiento()
  const updateTratamiento = useUpdateTratamiento()
  const createPrescripcion = useCreatePrescripcion()
  const updatePrescripcion = useUpdatePrescripcion()
  const deleteTratamientoMut = useDeleteTratamiento()
  const deletePrescripcionMut = useDeletePrescripcion()

  const visitasRaw = historial?.visitas ?? []
  const tratamientosRaw = historial?.tratamientos ?? []
  const prescripcionesRaw = historial?.prescripciones ?? []

  const { sortedData: visitas, toggleSort: sortVisitas } = useSortable(visitasRaw, "fecha")
  const { sortedData: tratamientos, toggleSort: sortTratamientos } = useSortable(tratamientosRaw)
  const { sortedData: prescripciones, toggleSort: sortPrescripciones } = useSortable(prescripcionesRaw, "fecha")

  const { data: inmunizacionesRes } = useInmunizaciones(id)
  const inmunizaciones = inmunizacionesRes?.data ?? []

  function handleCreateVisita(data: any) {
    createVisita.mutate(
      { historialId: id, data },
      {
        onSuccess: () => {
          toast.success("Visita registrada correctamente")
          setCreateOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al registrar la visita")),
      },
    )
  }

  function handleUpdateVisita(data: any) {
    if (!editVisita) return
    updateVisita.mutate(
      { historialId: id, visitaId: editVisita.id, data },
      {
        onSuccess: () => {
          toast.success("Visita actualizada")
          setEditVisita(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar la visita")),
      },
    )
  }

  function handleDeleteVisita() {
    if (!deleteVisita) return
    deleteVisitaMut.mutate(
      { historialId: id, visitaId: deleteVisita.id },
      {
        onSuccess: () => {
          toast.success("Visita eliminada")
          setDeleteVisita(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar la visita")),
      },
    )
  }

  function handleCreateTratamiento(data: { medicamentoId: string; medicamentoNombre: string; dosis: string; frecuencia: string; duracion: string; via?: string; notas?: string; inicio: string; fin?: string; visitaId?: string }) {
    createTratamiento.mutate(
      { historialId: id, data },
      {
        onSuccess: () => {
          toast.success("Tratamiento creado correctamente")
          setTratamientoOpen(false)
          setSelectedVisitaId(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear el tratamiento")),
      },
    )
  }

  function handleCreatePrescripcion(data: {
    fecha: string
    medicamentos: Array<{ medicamento: string; dosis: string; frecuencia: string; via: string; duracion: string }>
    indicaciones: string
    veterinarioNombre: string
    vigencia: string
    visitaId?: string
  }) {
    createPrescripcion.mutate(
      { historialId: id, data },
      {
        onSuccess: () => {
          toast.success("Prescripción creada correctamente")
          setPrescripcionOpen(false)
          setSelectedVisitaId(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la prescripción")),
      },
    )
  }

  function handleUpdateTratamiento(data: { medicamentoId: string; medicamentoNombre: string; dosis: string; frecuencia: string; duracion: string; via?: string; notas?: string; inicio: string; fin?: string }) {
    if (!editTratamiento) return
    updateTratamiento.mutate(
      { historialId: id, tratamientoId: editTratamiento.id, data },
      {
        onSuccess: () => {
          toast.success("Tratamiento actualizado")
          setEditTratamiento(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar el tratamiento")),
      },
    )
  }

  function handleUpdatePrescripcion(data: {
    fecha: string
    medicamentos: Array<{ medicamento: string; dosis: string; frecuencia: string; via: string; duracion: string }>
    indicaciones: string
    veterinarioNombre: string
    vigencia: string
  }) {
    if (!editPrescripcion) return
    updatePrescripcion.mutate(
      { historialId: id, prescripcionId: editPrescripcion.id, data },
      {
        onSuccess: () => {
          toast.success("Prescripción actualizada")
          setEditPrescripcion(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar la prescripción")),
      },
    )
  }

  function handleDeleteTratamiento() {
    if (!deleteTratamiento) return
    deleteTratamientoMut.mutate(
      { historialId: id, tratamientoId: deleteTratamiento.id },
      {
        onSuccess: () => {
          toast.success("Tratamiento eliminado")
          setDeleteTratamiento(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar el tratamiento")),
      },
    )
  }

  function handleDeletePrescripcion() {
    if (!deletePrescripcion) return
    deletePrescripcionMut.mutate(
      { historialId: id, prescripcionId: deletePrescripcion.id },
      {
        onSuccess: () => {
          toast.success("Prescripción eliminada")
          setDeletePrescripcion(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar la prescripción")),
      },
    )
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!historial) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Historial no encontrado
      </div>
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/historiales")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-2xl font-semibold">Historial de {historial.pacienteNombre}</h2>
              <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                {historial.especie === "perro" ? "Perro" : historial.especie === "gato" ? "Gato" : historial.especie} · {historial.raza}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Dueño: {historial.paciente?.dueno ?? "—"} · {visitas.length} visita{visitas.length !== 1 ? "s" : ""} registrada{visitas.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 no-print">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Imprimir
          </Button>
          {canAccess("exportPdf") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportHistorialToPdf({
                  pacienteNombre: historial.pacienteNombre,
                  especie: historial.especie,
                  raza: historial.raza,
                  dueno: historial.paciente?.dueno ?? "",
                  visitas,
                  tratamientos,
                  prescripciones,
                })
              }
            >
              <Download className="mr-2 h-4 w-4" />
              Descargar PDF
            </Button>
          )}
          {wspActivo && historial.paciente?.telefono && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950"
              onClick={() => {
                const proximaInmu = inmunizaciones.find((i: InmunizacionAPI) => i.proximaDosis)
                const tpl = wspTemplates["vacuna_proxima"]?.plantilla ?? TEMPLATES_POR_DEFECTO["vacuna_proxima"]
                const msg = resolveTemplate(tpl, {
                  dueno: historial.paciente?.dueno ?? "",
                  paciente: historial.pacienteNombre ?? "",
                  producto: proximaInmu?.producto ?? "una vacuna",
                  fecha: proximaInmu?.proximaDosis
                    ? new Date(proximaInmu.proximaDosis).toLocaleDateString("es")
                    : "",
                  especie: historial.especie ?? "",
                  raza: historial.raza ?? "",
                  clinica: configRes?.data?.nombreClinica ?? "",
                  telefono: configRes?.data?.telefono ?? "",
                })
                openWhatsApp(historial.paciente!.telefono!, msg)
              }}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </Button>
          )}
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger render={<Button size="sm" />}>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Visita
            </DialogTrigger>
            {createOpen && (
              <VisitaDialog onSave={handleCreateVisita} onClose={() => setCreateOpen(false)} loading={createVisita.isPending} />
            )}
          </Dialog>
        </div>
      </div>

      <Reminders historialId={id} telefono={historial.paciente?.telefono} />

      <Tabs defaultValue="historial" className="space-y-6">
        <TabsList>
          <TabsTrigger value="historial">Historial</TabsTrigger>
          {canAccess("tratamientos") && (
            <TabsTrigger value="tratamientos">Tratamientos</TabsTrigger>
          )}
          {canAccess("prescripciones") && (
            <TabsTrigger value="prescripciones">Prescripciones</TabsTrigger>
          )}
          <TabsTrigger value="timeline">Línea de Tiempo</TabsTrigger>
          <TabsTrigger value="inmunizaciones" className="gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Vacunas / Desp.
          </TabsTrigger>
        </TabsList>

        <TabsContent value="historial">
          <div className="space-y-4">
            {visitas.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No hay visitas"
                description="Aún no se han registrado visitas para este historial."
                action={
                  <Button
                    size="sm"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Nueva Visita
                  </Button>
                }
              />
            ) : (
              <Card className="border-border/50">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead
                          className="w-[110px] cursor-pointer select-none"
                          onClick={() => sortVisitas("fecha")}
                        >
                          <div className="flex items-center gap-1">
                            Fecha
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => sortVisitas("motivo")}
                        >
                          <div className="flex items-center gap-1">
                            Motivo
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead className="max-w-[200px]">Diagnóstico</TableHead>
                        <TableHead
                          className="w-[140px] cursor-pointer select-none"
                          onClick={() => sortVisitas("veterinarioNombre")}
                        >
                          <div className="flex items-center gap-1">
                            Veterinario
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead className="w-[70px]">Peso</TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visitas.map((visita) => {
                        const pesoLegacy = visita.notas?.match(/^\[Peso:([\d.]+)\]/)
                        return (
                          <TableRow
                            key={visita.id}
                            className="cursor-pointer"
                            onClick={() => router.push(`/historiales/${id}/visitas/${visita.id}`)}
                          >
                            <TableCell className="text-sm text-muted-foreground">
                              {new Date(visita.fecha).toLocaleDateString("es")}
                            </TableCell>
                            <TableCell className="text-sm font-medium">{visita.motivo}</TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                              {visita.diagnostico || "—"}
                            </TableCell>
                            <TableCell className="text-sm">{visita.veterinarioNombre}</TableCell>
                            <TableCell className="text-sm">
                              {visita.peso
                                ? <span className="font-medium">{visita.peso} kg</span>
                                : pesoLegacy
                                  ? <span className="font-medium text-muted-foreground">{pesoLegacy[1]} kg</span>
                                  : "—"}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={(e) => { e.stopPropagation(); setEditVisita(visita) }}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={(e) => { e.stopPropagation(); setDeleteVisita(visita) }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={(e) => { e.stopPropagation(); router.push(`/historiales/${id}/visitas/${visita.id}`) }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="tratamientos">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Tratamientos asociados</p>
              <Button size="sm" onClick={() => setTratamientoOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Tratamiento
              </Button>
            </div>
            {tratamientos.length === 0 ? (
              <EmptyState
                title="No hay tratamientos"
                description="Aún no se han registrado tratamientos para este historial."
                action={
                  <Button
                    size="sm"
                    onClick={() => setTratamientoOpen(true)}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Nuevo Tratamiento
                  </Button>
                }
              />
            ) : (
              <Card className="border-border/50">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => sortTratamientos("medicamentoNombre")}
                        >
                          <div className="flex items-center gap-1">
                            Medicamento
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => sortTratamientos("dosis")}
                        >
                          <div className="flex items-center gap-1">
                            Dosis
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[130px] cursor-pointer select-none"
                          onClick={() => sortTratamientos("frecuencia")}
                        >
                          <div className="flex items-center gap-1">
                            Frecuencia
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[90px] cursor-pointer select-none"
                          onClick={() => sortTratamientos("duracion")}
                        >
                          <div className="flex items-center gap-1">
                            Duración
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[100px] cursor-pointer select-none"
                          onClick={() => sortTratamientos("via")}
                        >
                          <div className="flex items-center gap-1">
                            Vía
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[80px] cursor-pointer select-none"
                          onClick={() => sortTratamientos("inicio")}
                        >
                          <div className="flex items-center gap-1">
                            Inicio
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[100px] cursor-pointer select-none"
                          onClick={() => sortTratamientos("estado")}
                        >
                          <div className="flex items-center gap-1">
                            Estado
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tratamientos.map((t: TratamientoAPI) => (
                        <TableRow key={t.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                                <Syringe className="h-4 w-4 text-primary" />
                              </div>
                              <span className="font-medium">{t.medicamentoNombre}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{t.dosis}</TableCell>
                          <TableCell className="text-sm">{t.frecuencia}</TableCell>
                          <TableCell className="text-sm">{t.duracion}</TableCell>
                          <TableCell className="text-sm">{t.via ?? "—"}</TableCell>
                          <TableCell className="text-sm">{t.inicio}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={t.estado === "activo"
                                ? "border-primary/20 bg-primary/10 text-primary"
                                : "border-border bg-muted text-muted-foreground"
                              }
                            >
                              {t.estado === "activo" ? "Activo" : "Completado"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => router.push(`/historiales/${id}/tratamientos/${t.id}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setEditTratamiento(t)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => setDeleteTratamiento(t)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="prescripciones">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Prescripciones emitidas</p>
              <Button size="sm" onClick={() => setPrescripcionOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Nueva Prescripción
              </Button>
            </div>
            {prescripciones.length === 0 ? (
              <EmptyState
                title="No hay prescripciones"
                description="Aún no se han emitido prescripciones para este paciente."
                action={
                  <Button
                    size="sm"
                    onClick={() => setPrescripcionOpen(true)}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Nueva Prescripción
                  </Button>
                }
              />
            ) : (
              <Card className="border-border/50">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[120px]">N° Receta</TableHead>
                        <TableHead>Paciente</TableHead>
                        <TableHead>Medicamentos</TableHead>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => sortPrescripciones("veterinarioNombre")}
                        >
                          <div className="flex items-center gap-1">
                            Veterinario
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="w-[130px] cursor-pointer select-none"
                          onClick={() => sortPrescripciones("fecha")}
                        >
                          <div className="flex items-center gap-1">
                            Fecha
                            <ArrowUpDown className="h-3 w-3" />
                          </div>
                        </TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {prescripciones.map((p) => (
                        <TableRow key={p.id} className="cursor-pointer" onClick={() => router.push(`/historiales/${id}/prescripciones/${p.id}`)}>
                          <TableCell className="font-mono text-xs font-medium">
                            {p.id.slice(0, 8).toUpperCase()}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                                {p.pacienteNombre?.[0] ?? "?"}
                              </div>
                              <div>
                                <p className="font-medium">{p.pacienteNombre}</p>
                                <p className="text-xs text-muted-foreground">{p.especie} · {p.raza}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {p.medicamentos?.slice(0, 2).map((m: any) => (
                              <p key={m.medicamento} className="text-sm">{m.medicamento}</p>
                            ))}
                            {p.medicamentos?.length > 2 && (
                              <p className="text-xs text-muted-foreground">+{p.medicamentos.length - 2} más</p>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{p.veterinarioNombre}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{new Date(p.fecha).toLocaleDateString("es")}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => { e.stopPropagation(); setEditPrescripcion(p) }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={(e) => { e.stopPropagation(); setDeletePrescripcion(p) }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => { e.stopPropagation(); router.push(`/historiales/${id}/prescripciones/${p.id}`) }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
        <TabsContent value="timeline">
          <Card className="border-border/50">
            <CardContent className="p-6">
              <Timeline
                historialId={id}
                visitas={visitas}
                tratamientos={tratamientos}
                prescripciones={prescripciones}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="inmunizaciones">
          <Card className="border-border/50">
            <CardContent className="p-6">
              {inmunizaciones.length === 0 ? (
                <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                  No hay vacunas o desparasitaciones registradas
                </div>
              ) : (
                <div className="relative pl-6 space-y-0">
                  <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />
                  {inmunizaciones.map((i: InmunizacionAPI) => {
                    const isVacuna = i.tipo === "VACUNA"
                    const isVencida = i.proximaDosis && new Date(i.proximaDosis) < new Date()
                    const isProxima = i.proximaDosis && !isVencida && new Date(i.proximaDosis) < new Date(Date.now() + 14 * 86400000)
                    return (
                      <div key={i.id} className="relative pb-4 last:pb-0">
                        <div className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 ${
                          isVencida
                            ? "border-red-500 bg-red-500"
                            : isProxima
                              ? "border-amber-500 bg-amber-500"
                              : isVacuna
                                ? "border-blue-500 bg-blue-500"
                                : "border-green-500 bg-green-500"
                        }`} />
                        <div className="rounded-lg border border-border/50 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium">{i.producto}</p>
                              <p className="text-xs text-muted-foreground">
                                {isVacuna ? "Vacuna" : "Desparasitación"}
                                {i.dosis ? ` · ${i.dosis}` : ""}
                                {i.lote ? ` · Lote: ${i.lote}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {isVencida && (
                                <Badge variant="destructive" className="text-[10px] h-5">Vencida</Badge>
                              )}
                              {isProxima && (
                                <Badge variant="secondary" className="text-[10px] h-5 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Próxima</Badge>
                              )}
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(i.fechaAplicacion).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            {i.proximaDosis && (
                              <span className="text-[11px] text-muted-foreground">
                                Próxima: {new Date(i.proximaDosis).toLocaleDateString("es")}
                              </span>
                            )}
                            {i.veterinarioNombre && (
                              <span className="text-[11px] text-muted-foreground">
                                por {i.veterinarioNombre}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            {i.proximaDosis && wspActivo && historial.paciente?.telefono && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-auto p-0 text-[11px] text-emerald-600 gap-1"
                                onClick={() => {
                                  const tpl = wspTemplates["vacuna_proxima"]?.plantilla ?? TEMPLATES_POR_DEFECTO["vacuna_proxima"]
                                  const msg = resolveTemplate(tpl, {
                                    dueno: historial.paciente?.dueno ?? "",
                                    paciente: historial.pacienteNombre ?? "",
                                    producto: i.producto,
                                    fecha: new Date(i.proximaDosis!).toLocaleDateString("es"),
                                    especie: historial.especie ?? "",
                                    raza: historial.raza ?? "",
                                    clinica: configRes?.data?.nombreClinica ?? "",
                                    telefono: configRes?.data?.telefono ?? "",
                                  })
                                  openWhatsApp(historial.paciente!.telefono!, msg)
                                }}
                              >
                                <MessageCircle className="h-3 w-3" />
                                Recordatorio WhatsApp
                              </Button>
                            )}
                            {i.visita && (
                              <Button
                                variant="link"
                                size="sm"
                                className="h-auto p-0 text-[11px]"
                                onClick={() => router.push(`/historiales/${id}/visitas/${i.visitaId}`)}
                              >
                                Ver visita
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={tratamientoOpen} onOpenChange={(o) => { if (!o) { setTratamientoOpen(false); setSelectedVisitaId(null) }}}>
        {tratamientoOpen && (
          <TratamientoDialog
            onSave={handleCreateTratamiento}
            onClose={() => { setTratamientoOpen(false); setSelectedVisitaId(null) }}
            loading={createTratamiento.isPending}
            visitaId={selectedVisitaId ?? undefined}
          />
        )}
      </Dialog>

      <Dialog open={prescripcionOpen} onOpenChange={(o) => { if (!o) { setPrescripcionOpen(false); setSelectedVisitaId(null) }}}>
        {prescripcionOpen && (
          <PrescripcionDialog
            onSave={handleCreatePrescripcion}
            onClose={() => { setPrescripcionOpen(false); setSelectedVisitaId(null) }}
            loading={createPrescripcion.isPending}
            pacienteNombre={historial.pacienteNombre}
            dueno={historial.paciente?.dueno ?? ""}
            especie={historial.especie}
            raza={historial.raza}
            visitaId={selectedVisitaId ?? undefined}
          />
        )}
      </Dialog>

      <Dialog open={!!editVisita} onOpenChange={(o) => !o && setEditVisita(null)}>
        {editVisita && (
          <VisitaDialog
            initialData={editVisita}
            onSave={handleUpdateVisita}
            onClose={() => setEditVisita(null)}
            loading={updateVisita.isPending}
          />
        )}
      </Dialog>

      <Dialog open={!!editTratamiento} onOpenChange={(o) => !o && setEditTratamiento(null)}>
        {editTratamiento && (
          <TratamientoDialog
            initialData={editTratamiento}
            onSave={handleUpdateTratamiento}
            onClose={() => setEditTratamiento(null)}
            loading={updateTratamiento.isPending}
          />
        )}
      </Dialog>

      <Dialog open={!!editPrescripcion} onOpenChange={(o) => !o && setEditPrescripcion(null)}>
        {editPrescripcion && (
          <PrescripcionDialog
            initialData={editPrescripcion}
            onSave={handleUpdatePrescripcion}
            onClose={() => setEditPrescripcion(null)}
            loading={updatePrescripcion.isPending}
            pacienteNombre={historial.pacienteNombre}
            dueno={historial.paciente?.dueno ?? ""}
            especie={historial.especie}
            raza={historial.raza}
          />
        )}
      </Dialog>

      <Dialog open={!!deleteTratamiento} onOpenChange={(o) => !o && setDeleteTratamiento(null)}>
        {deleteTratamiento && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Tratamiento</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar el tratamiento <strong>{deleteTratamiento.medicamentoNombre}</strong>? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
              <Button variant="destructive" onClick={handleDeleteTratamiento} disabled={deleteTratamientoMut.isPending}>
                {deleteTratamientoMut.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!deletePrescripcion} onOpenChange={(o) => !o && setDeletePrescripcion(null)}>
        {deletePrescripcion && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Prescripción</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar la prescripción de <strong>{deletePrescripcion.pacienteNombre}</strong> del <strong>{new Date(deletePrescripcion.fecha).toLocaleDateString("es")}</strong>? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
              <Button variant="destructive" onClick={handleDeletePrescripcion} disabled={deletePrescripcionMut.isPending}>
                {deletePrescripcionMut.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!deleteVisita} onOpenChange={(o) => !o && setDeleteVisita(null)}>
        {deleteVisita && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Visita</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar la visita del <strong>{new Date(deleteVisita.fecha).toLocaleDateString("es")}</strong> con motivo <strong>{deleteVisita.motivo}</strong>? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button variant="destructive" onClick={handleDeleteVisita} disabled={deleteVisitaMut.isPending}>
                {deleteVisitaMut.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-2 h-4 w-4" />
                )}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </PageContainer>
  )
}
