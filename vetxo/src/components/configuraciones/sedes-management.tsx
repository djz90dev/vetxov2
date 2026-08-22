"use client"
import { useState } from "react"
import { MapPin, Plus, Trash2, Edit, Users, Building2, Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { useSedes, useCreateSede, useUpdateSede, useDeleteSede } from "@/hooks/queries/use-sedes"
import { Switch } from "@/components/ui/switch"

interface SedeForm { nombre: string; direccion: string; telefono: string; activo: boolean }

const defaultForm: SedeForm = { nombre: "", direccion: "", telefono: "", activo: true }

export function SedesManagement() {
  const { canAccess } = usePlanFeatures()
  const hasMultiSede = canAccess("multiSede")

  const { data: sedes, isLoading } = useSedes()
  const createMutation = useCreateSede()
  const updateMutation = useUpdateSede()
  const deleteMutation = useDeleteSede()

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<SedeForm>(defaultForm)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  if (!hasMultiSede) return null
  if (isLoading) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mx-auto" />
        </CardContent>
      </Card>
    )
  }

  function handleOpenCreate() {
    setEditingId(null)
    setForm(defaultForm)
    setShowForm(true)
  }

  function handleOpenEdit(sede: any) {
    setEditingId(sede.id)
    setForm({ nombre: sede.nombre, direccion: sede.direccion ?? "", telefono: sede.telefono ?? "", activo: sede.activo })
    setShowForm(true)
  }

  function handleSave() {
    if (!form.nombre.trim()) {
      toast.error("El nombre es obligatorio")
      return
    }
    const mutation = editingId ? updateMutation : createMutation
    const payload = editingId ? { id: editingId, ...form } : form
    mutation.mutate(payload as any, {
      onSuccess: () => {
        toast.success(editingId ? "Sede actualizada" : "Sede creada")
        setShowForm(false)
        setEditingId(null)
        setForm(defaultForm)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al guardar")),
    })
  }

  function handleDelete() {
    if (!deletingId) return
    deleteMutation.mutate(deletingId, {
      onSuccess: () => {
        toast.success("Sede eliminada")
        setDeletingId(null)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar")),
    })
  }

  return (
    <>
      <Card className="border-border/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg font-heading">Sedes</CardTitle>
                <CardDescription>Administra las ubicaciones de tu clínica</CardDescription>
              </div>
            </div>
            <Button size="sm" onClick={handleOpenCreate} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Nueva Sede
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {(!sedes || sedes.length === 0) ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No hay sedes configuradas
            </p>
          ) : (
            sedes.map((sede) => (
              <div
                key={sede.id}
                className="flex items-start justify-between rounded-lg border border-border/50 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{sede.nombre}</span>
                    {!sede.activo && <Badge variant="secondary">Inactiva</Badge>}
                  </div>
                  {sede.direccion && (
                    <p className="text-xs text-muted-foreground ml-6">{sede.direccion}</p>
                  )}
                  {sede.telefono && (
                    <p className="text-xs text-muted-foreground ml-6">{sede.telefono}</p>
                  )}
                  <div className="flex gap-3 ml-6 mt-1">
                    {sede._count && (
                      <>
                        <span className="text-xs text-muted-foreground">
                          <Users className="h-3 w-3 inline mr-1" />{sede._count.usuarios} usuarios
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {sede._count.citas} citas
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {sede._count.stockSedes} items stock
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(sede)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeletingId(sede.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Sede" : "Nueva Sede"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Actualiza los datos de la sede" : "Agrega una nueva ubicación a tu clínica"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nombre *</Label>
              <Input placeholder="Sede Principal" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Dirección</Label>
              <Input placeholder="Av. Principal 123" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input placeholder="+51 999 888 777" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            </div>
            {editingId && (
              <div className="flex items-center justify-between">
                <Label>Activa</Label>
                <Switch checked={form.activo} onCheckedChange={(checked) => setForm({ ...form, activo: checked })} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {editingId ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar sede</DialogTitle>
            <DialogDescription>
              ¿Estás seguro? Esta acción no se puede deshacer. Los datos de la sede se perderán.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
