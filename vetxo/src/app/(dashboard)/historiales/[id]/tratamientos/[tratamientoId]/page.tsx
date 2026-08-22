"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Syringe, Loader2, Pencil, Trash2, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  useHistorial, useUpdateTratamiento, useDeleteTratamiento,
} from "@/hooks/queries/use-medical-records"
import { TratamientoDialog } from "@/components/dialogs/tratamiento-dialog"
import type { TratamientoAPI } from "@/types/api"
import { PageContainer } from "@/components/layout/page-container"

export default function TratamientoDetailPage() {
  const router = useRouter()
  const params = useParams()
  const historialId = params.id as string
  const tratamientoId = params.tratamientoId as string

  const { data: res, isLoading } = useHistorial(historialId)
  const historial = res?.data
  const tratamiento = historial?.tratamientos?.find((t) => t.id === tratamientoId)

  const updateTratamiento = useUpdateTratamiento()
  const deleteTratamiento = useDeleteTratamiento()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  function handleUpdate(data: {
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
    if (!tratamiento) return
    updateTratamiento.mutate(
      { historialId, tratamientoId, data },
      {
        onSuccess: () => {
          toast.success("Tratamiento actualizado")
          setEditOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar el tratamiento")),
      },
    )
  }

  function handleDelete() {
    if (!tratamiento) return
    deleteTratamiento.mutate(
      { historialId, tratamientoId },
      {
        onSuccess: () => {
          toast.success("Tratamiento eliminado")
          setDeleteOpen(false)
          router.push(`/historiales/${historialId}`)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar el tratamiento")),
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

  if (!tratamiento) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Tratamiento no encontrado
      </div>
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/historiales/${historialId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              {tratamiento.medicamentoNombre}
            </h2>
            <p className="text-sm text-muted-foreground">
              {historial?.pacienteNombre}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar
          </Button>
        </div>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Syringe className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-semibold">{tratamiento.medicamentoNombre}</h3>
              {tratamiento.medicamento?.presentacion && (
                <p className="text-sm text-muted-foreground">{tratamiento.medicamento.presentacion}</p>
              )}
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-sm">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Dosis</p>
              <p className="font-medium">{tratamiento.dosis}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Frecuencia</p>
              <p className="font-medium">{tratamiento.frecuencia}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Vía</p>
              <p className="font-medium">{tratamiento.via ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Duración</p>
              <p className="font-medium">{tratamiento.duracion}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Inicio</p>
              <p className="font-medium">{tratamiento.inicio}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Fin</p>
              <p className="font-medium">{tratamiento.fin ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Estado</p>
              <Badge
                variant={tratamiento.estado === "activo" ? "default" : "secondary"}
              >
                {tratamiento.estado === "activo" ? "Activo" : "Completado"}
              </Badge>
            </div>
          </div>
          {tratamiento.notas && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Notas</p>
                <p className="text-sm whitespace-pre-wrap">{tratamiento.notas}</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={(o) => !o && setEditOpen(false)}>
        {editOpen && tratamiento && (
          <TratamientoDialog
            initialData={tratamiento}
            onSave={handleUpdate}
            onClose={() => setEditOpen(false)}
            loading={updateTratamiento.isPending}
          />
        )}
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(o) => !o && setDeleteOpen(false)}>
        {deleteOpen && tratamiento && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <DialogTitle>Eliminar Tratamiento</DialogTitle>
              </div>
              <DialogDescription>
                ¿Estás seguro de eliminar el tratamiento <strong>{tratamiento.medicamentoNombre}</strong>? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
              <Button variant="destructive" onClick={handleDelete} disabled={deleteTratamiento.isPending}>
                {deleteTratamiento.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </PageContainer>
  )
}
