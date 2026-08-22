"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import {
  ArrowLeft, Syringe, Pill, Loader2, Pencil, Eye, Trash2, AlertTriangle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  useHistorial, useUpdateVisita,
  useCreateTratamiento, useUpdateTratamiento, useDeleteTratamiento,
  useCreatePrescripcion, useUpdatePrescripcion, useDeletePrescripcion,
} from "@/hooks/queries/use-medical-records"
import { VisitaDialog } from "@/components/dialogs/visita-dialog"
import { TratamientoDialog } from "@/components/dialogs/tratamiento-dialog"
import { PrescripcionDialog } from "@/components/dialogs/prescripcion-dialog"
import type { TratamientoAPI, PrescripcionAPI, TipoVisita } from "@/types/api"
import { PageContainer } from "@/components/layout/page-container"

function parsePesoFromNotas(notas: string): string | null {
  const match = notas.match(/^\[Peso:([\d.]+)\]/)
  return match ? match[1] : null
}

export default function VisitaDetailPage() {
  const router = useRouter()
  const params = useParams()
  const historialId = params.id as string
  const visitaId = params.visitaId as string

  const { data: res, isLoading } = useHistorial(historialId)
  const historial = res?.data
  const visita = historial?.visitas?.find((v) => v.id === visitaId)

  const updateVisita = useUpdateVisita()
  const createTratamiento = useCreateTratamiento()
  const updateTratamiento = useUpdateTratamiento()
  const createPrescripcion = useCreatePrescripcion()
  const updatePrescripcion = useUpdatePrescripcion()

  const [editVisitaOpen, setEditVisitaOpen] = useState(false)
  const [tratamientoOpen, setTratamientoOpen] = useState(false)
  const [prescripcionOpen, setPrescripcionOpen] = useState(false)
  const [editTratamiento, setEditTratamiento] = useState<TratamientoAPI | null>(null)
  const [editPrescripcion, setEditPrescripcion] = useState<PrescripcionAPI | null>(null)

  const deleteTratamientoMut = useDeleteTratamiento()
  const deletePrescripcionMut = useDeletePrescripcion()
  const [deleteTratamientoTarget, setDeleteTratamientoTarget] = useState<TratamientoAPI | null>(null)
  const [deletePrescripcionTarget, setDeletePrescripcionTarget] = useState<PrescripcionAPI | null>(null)

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!visita) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Visita no encontrada
      </div>
    )
  }

  function handleUpdateVisita(data: { fecha: string; tipo: TipoVisita; motivo: string; diagnostico: string; notas: string; veterinarioNombre: string }) {
    updateVisita.mutate(
      { historialId, visitaId, data },
      {
        onSuccess: () => {
          toast.success("Visita actualizada")
          setEditVisitaOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar la visita")),
      },
    )
  }

  function handleCreateTratamiento(data: {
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
  }) {
    createTratamiento.mutate(
      { historialId, data: { ...data, visitaId } },
      {
        onSuccess: () => {
          toast.success("Tratamiento creado correctamente")
          setTratamientoOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear el tratamiento")),
      },
    )
  }

  function handleUpdateTratamiento(data: {
    medicamentoId: string
    medicamentoNombre: string
    dosis: string
    frecuencia: string
    duracion: string
    via?: string
    notas?: string
    inicio: string
    fin?: string
  }) {
    if (!editTratamiento) return
    updateTratamiento.mutate(
      { historialId, tratamientoId: editTratamiento.id, data },
      {
        onSuccess: () => {
          toast.success("Tratamiento actualizado")
          setEditTratamiento(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar el tratamiento")),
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
      { historialId, data: { ...data, visitaId } },
      {
        onSuccess: () => {
          toast.success("Prescripción creada correctamente")
          setPrescripcionOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la prescripción")),
      },
    )
  }

  function handleDeleteTratamiento() {
    if (!deleteTratamientoTarget) return
    deleteTratamientoMut.mutate(
      { historialId, tratamientoId: deleteTratamientoTarget.id },
      {
        onSuccess: () => {
          toast.success("Tratamiento eliminado")
          setDeleteTratamientoTarget(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar el tratamiento")),
      },
    )
  }

  function handleDeletePrescripcion() {
    if (!deletePrescripcionTarget) return
    deletePrescripcionMut.mutate(
      { historialId, prescripcionId: deletePrescripcionTarget.id },
      {
        onSuccess: () => {
          toast.success("Prescripción eliminada")
          setDeletePrescripcionTarget(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar la prescripción")),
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
      { historialId, prescripcionId: editPrescripcion.id, data },
      {
        onSuccess: () => {
          toast.success("Prescripción actualizada")
          setEditPrescripcion(null)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar la prescripción")),
      },
    )
  }

  const peso = parsePesoFromNotas(visita.notas)
  const notasSinPeso = visita.notas.replace(/^\[Peso:[\d.]+\]\s*/, "")

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/historiales/${historialId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-2xl font-semibold tracking-tight">
                {visita.motivo}
              </h2>
              <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                {new Date(visita.fecha).toLocaleDateString("es")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {historial?.pacienteNombre} · {visita.veterinarioNombre}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditVisitaOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTratamientoOpen(true)}>
            <Syringe className="mr-2 h-4 w-4" />
            Agregar Tratamiento
          </Button>
          <Button size="sm" onClick={() => setPrescripcionOpen(true)}>
            <Pill className="mr-2 h-4 w-4" />
            Generar Prescripción
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/50 lg:col-span-2">
          <CardContent className="p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Diagnóstico
              </p>
              <p className="text-sm">{visita.diagnostico || "Sin diagnóstico registrado"}</p>
            </div>
            <Separator />
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Notas
              </p>
              <p className="text-sm whitespace-pre-wrap">{notasSinPeso || "Sin notas adicionales"}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Fecha</span>
              <span className="font-medium">{new Date(visita.fecha).toLocaleDateString("es")}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Veterinario</span>
              <span className="font-medium">{visita.veterinarioNombre}</span>
            </div>
            {peso && (
              <>
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Peso</span>
                  <span className="font-medium">{peso} kg</span>
                </div>
              </>
            )}
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Motivo</span>
              <span className="font-medium text-right max-w-[200px]">{visita.motivo}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {(visita.tratamientos && visita.tratamientos.length > 0) && (
        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="font-heading text-lg font-semibold mb-4 flex items-center gap-2">
              <Syringe className="h-4 w-4 text-primary" />
              Tratamientos ({visita.tratamientos.length})
            </h3>
            <div className="space-y-3">
              {visita.tratamientos.map((t) => (
                <div key={t.id} className="rounded-lg border border-border/50 bg-muted/30 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{t.medicamentoNombre}</span>
                    <div className="flex items-center gap-1">
                      <Badge
                        variant={t.estado === "activo" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {t.estado === "activo" ? "Activo" : "Completado"}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setEditTratamiento(t)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTratamientoTarget(t)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => router.push(`/historiales/${historialId}/tratamientos/${t.id}`)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm text-muted-foreground">
                    <span>Dosis: <strong className="text-foreground">{t.dosis}</strong></span>
                    <span>Frecuencia: <strong className="text-foreground">{t.frecuencia}</strong></span>
                    {t.via && <span>Vía: <strong className="text-foreground">{t.via}</strong></span>}
                    {t.duracion && <span>Duración: <strong className="text-foreground">{t.duracion}</strong></span>}
                    {t.inicio && <span>Inicio: <strong className="text-foreground">{t.inicio}</strong></span>}
                  </div>
                  {t.notas && <p className="text-xs text-muted-foreground mt-2">{t.notas}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {(visita.prescripciones && visita.prescripciones.length > 0) && (
        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="font-heading text-lg font-semibold mb-4 flex items-center gap-2">
              <Pill className="h-4 w-4 text-primary" />
              Prescripciones ({visita.prescripciones.length})
            </h3>
            <div className="space-y-3">
              {visita.prescripciones.map((ps) => (
                <div key={ps.id} className="rounded-lg border border-border/50 bg-muted/30 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {new Date(ps.fecha).toLocaleDateString("es")}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-primary"
                        onClick={() => setEditPrescripcion(ps)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={() => setDeletePrescripcionTarget(ps)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => router.push(`/historiales/${historialId}/prescripciones/${ps.id}`)}
                    >
                      <Eye className="mr-1 h-3 w-3" />
                      Ver receta
                    </Button>
                  </div>
                  {ps.medicamentos?.map((m: any, mi: number) => (
                    <div key={mi} className="grid grid-cols-4 gap-2 text-sm text-muted-foreground mt-2 first:mt-0">
                      <span className="font-medium text-foreground">{m.medicamento}</span>
                      <span>{m.dosis}</span>
                      <span>{m.frecuencia}</span>
                      <span>{m.duracion}</span>
                    </div>
                  ))}
                  {ps.indicaciones && (
                    <p className="text-xs text-muted-foreground mt-2">{ps.indicaciones}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={editVisitaOpen} onOpenChange={(o) => !o && setEditVisitaOpen(false)}>
        {editVisitaOpen && (
          <VisitaDialog
            initialData={visita}
            onSave={handleUpdateVisita}
            onClose={() => setEditVisitaOpen(false)}
            loading={updateVisita.isPending}
          />
        )}
      </Dialog>

      <Dialog open={tratamientoOpen} onOpenChange={(o) => { if (!o) setTratamientoOpen(false) }}>
        {tratamientoOpen && (
          <TratamientoDialog
            onSave={handleCreateTratamiento}
            onClose={() => setTratamientoOpen(false)}
            loading={createTratamiento.isPending}
            visitaId={visitaId}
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

      <Dialog open={prescripcionOpen} onOpenChange={(o) => { if (!o) setPrescripcionOpen(false) }}>
        {prescripcionOpen && (
          <PrescripcionDialog
            onSave={handleCreatePrescripcion}
            onClose={() => setPrescripcionOpen(false)}
            loading={createPrescripcion.isPending}
            pacienteNombre={historial?.pacienteNombre ?? ""}
            dueno={historial?.paciente?.dueno ?? ""}
            especie={historial?.especie ?? ""}
            raza={historial?.raza ?? ""}
            visitaId={visitaId}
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
            pacienteNombre={historial?.pacienteNombre ?? ""}
            dueno={historial?.paciente?.dueno ?? ""}
            especie={historial?.especie ?? ""}
            raza={historial?.raza ?? ""}
          />
        )}
      </Dialog>

      <Dialog open={!!deleteTratamientoTarget} onOpenChange={(o) => !o && setDeleteTratamientoTarget(null)}>
        {deleteTratamientoTarget && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Tratamiento</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar el tratamiento <strong>{deleteTratamientoTarget.medicamentoNombre}</strong>? Esta acción no se puede deshacer.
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

      <Dialog open={!!deletePrescripcionTarget} onOpenChange={(o) => !o && setDeletePrescripcionTarget(null)}>
        {deletePrescripcionTarget && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Prescripción</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar la prescripción del <strong>{new Date(deletePrescripcionTarget.fecha).toLocaleDateString("es")}</strong>? Esta acción no se puede deshacer.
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
    </PageContainer>
  )
}
