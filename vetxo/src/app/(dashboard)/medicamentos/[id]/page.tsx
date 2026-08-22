"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Pill, Pencil, Trash2, AlertTriangle, Save, X, Package, Plus, Minus, Loader2, RotateCcw, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useMedication, useUpdateMedication, useDeleteMedication } from "@/hooks/queries/use-medications"
import type { MedicamentoAPI } from "@/types/api"
import { PageContainer } from "@/components/layout/page-container"

export default function MedicamentoDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const { data: res, isLoading } = useMedication(id)
  const med = res?.data
  const updateMutation = useUpdateMedication()
  const deleteMutation = useDeleteMedication()

  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [stockOpen, setStockOpen] = useState(false)
  const [stockType, setStockType] = useState<"add" | "remove">("add")
  const [stockAmount, setStockAmount] = useState("")
  const [form, setForm] = useState<MedicamentoAPI | null>(null)

  function initForm(m: MedicamentoAPI) {
    setForm({ ...m })
    setEditing(true)
  }

  function handleSave() {
    if (!form) return
    const dto = {
      nombre: form.nombre,
      laboratorio: form.laboratorio,
      presentacion: form.presentacion,
      expiracion: form.expiracion,
      descripcion: form.descripcion,
      stock: form.stock,
      stockMinimo: form.stockMinimo,
    }
    updateMutation.mutate(
      { id, data: dto },
      {
        onSuccess: () => {
          toast.success("Medicamento actualizado")
          setEditing(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar medicamento")),
      },
    )
  }

  function handleDelete() {
    if (!med?.activo) {
      updateMutation.mutate(
        { id, data: { activo: true } as Partial<MedicamentoAPI> },
        {
          onSuccess: () => {
            toast.success("Medicamento habilitado")
            setDeleteOpen(false)
          },
          onError: (err) => toast.error(getApiErrorMessage(err, "Error al habilitar medicamento")),
        },
      )
    } else {
      deleteMutation.mutate(id, {
        onSuccess: () => {
          toast.success("Medicamento desactivado")
          setDeleteOpen(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al desactivar medicamento")),
      })
    }
  }

  function handleStockAdjust() {
    const amount = parseInt(stockAmount)
    if (!amount || amount <= 0) {
      toast.error("Ingresa una cantidad válida")
      return
    }
    const newStock = stockType === "add" ? med!.stock + amount : Math.max(0, med!.stock - amount)
    updateMutation.mutate(
      { id, data: { stock: newStock } },
      {
        onSuccess: () => {
          toast.success(stockType === "add" ? "Stock agregado" : "Stock retirado")
          setStockOpen(false)
          setStockAmount("")
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al ajustar stock")),
      },
    )
  }

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!med) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Medicamento no encontrado
      </div>
    )
  }

  const isLow = med.stock <= med.stockMinimo
  const p = form ?? med

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/medicamentos")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <Pill className="h-7 w-7 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-2xl font-semibold">{med.nombre}</h2>
              <Badge variant={med.activo ? (isLow ? "destructive" : "outline") : "secondary"} className={med.activo ? (isLow ? "" : "border-primary/20 bg-primary/10 text-primary") : ""}>
                {med.activo ? (isLow ? "Stock Bajo" : "En Stock") : "Inactivo"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {med.presentacion} · {med.laboratorio}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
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
              <Button variant="outline" size="sm" onClick={() => initForm(med)} disabled={!med.activo}>
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </Button>
              <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogTrigger render={<Button variant="outline" size="sm" className={med.activo ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"} />}>
                  {med.activo ? (
                    <><Trash2 className="mr-2 h-4 w-4" />Desactivar</>
                  ) : (
                    <><RotateCcw className="mr-2 h-4 w-4" />Habilitar</>
                  )}
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full ${med.activo ? "bg-destructive/10" : "bg-emerald-500/10"}`}>
                        {med.activo ? (
                          <AlertTriangle className="h-5 w-5 text-destructive" />
                        ) : (
                          <RotateCcw className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        )}
                      </div>
                      <DialogTitle>{med.activo ? "Desactivar Medicamento" : "Habilitar Medicamento"}</DialogTitle>
                    </div>
                    <DialogDescription>
                      {med.activo
                        ? `¿Desactivar ${med.nombre}? Dejará de aparecer en el inventario activo.`
                        : `¿Habilitar ${med.nombre}? Volverá a aparecer en el inventario activo.`}
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                      Cancelar
                    </DialogClose>
                    <Button variant={med.activo ? "destructive" : "default"} onClick={handleDelete} disabled={deleteMutation.isPending || updateMutation.isPending}>
                      {deleteMutation.isPending || updateMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : med.activo ? (
                        <Trash2 className="mr-2 h-4 w-4" />
                      ) : (
                        <RotateCcw className="mr-2 h-4 w-4" />
                      )}
                      {med.activo ? "Desactivar" : "Habilitar"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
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
                  <Label className="text-xs text-muted-foreground">Laboratorio</Label>
                  <Input value={form.laboratorio} onChange={(e) => setForm({ ...form, laboratorio: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Presentación</Label>
                  <Input value={form.presentacion} onChange={(e) => setForm({ ...form, presentacion: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Expiración</Label>
                  <Input type="month" value={form.expiracion} onChange={(e) => setForm({ ...form, expiracion: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Descripción</Label>
                  <Textarea value={form.descripcion || ""} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nombre</span>
                  <span className="font-medium">{med.nombre}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Laboratorio</span>
                  <span className="font-medium">{med.laboratorio}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Presentación</span>
                  <span className="font-medium">{med.presentacion}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expiración</span>
                  <span className="font-medium">{med.expiracion}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Descripción</span>
                  <span className="font-medium text-right max-w-[200px]">{med.descripcion || "—"}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Stock</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {editing && form ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Stock actual</Label>
                  <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Stock mínimo</Label>
                  <Input type="number" value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: parseInt(e.target.value) || 0 })} className="h-8" />
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stock actual</span>
                  <span className={`font-medium ${isLow ? "text-destructive" : ""}`}>
                    {med.stock} und.
                    {isLow && <AlertTriangle className="ml-1 inline h-3.5 w-3.5" />}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stock mínimo</span>
                  <span className="font-medium">{med.stockMinimo} und.</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estado</span>
                  <Badge variant={isLow ? "destructive" : "outline"} className={isLow ? "" : "border-primary/20 bg-primary/10 text-primary text-xs"}>
                    {isLow ? "Stock Bajo" : "Stock Normal"}
                  </Badge>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Acciones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Dialog open={stockOpen} onOpenChange={setStockOpen}>
              <DialogTrigger render={<Button variant="outline" className="w-full justify-start" />}>
                <Package className="mr-2 h-4 w-4" />
                Ajustar Stock
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <DialogTitle>Ajustar Stock</DialogTitle>
                  </div>
                  <DialogDescription>
                    {med.nombre} &mdash; Stock actual: <strong>{med.stock} und.</strong>
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label>Tipo de ajuste</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={stockType === "add" ? "default" : "outline"}
                        className="flex-1 gap-2"
                        onClick={() => setStockType("add")}
                      >
                        <Plus className="h-4 w-4" />
                        Agregar
                      </Button>
                      <Button
                        type="button"
                        variant={stockType === "remove" ? "default" : "outline"}
                        className="flex-1 gap-2"
                        onClick={() => setStockType("remove")}
                      >
                        <Minus className="h-4 w-4" />
                        Retirar
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Cantidad</Label>
                    <Input
                      id="amount"
                      type="number"
                      min="1"
                      placeholder="0"
                      value={stockAmount}
                      onChange={(e) => setStockAmount(e.target.value)}
                    />
                  </div>
                  {stockAmount && parseInt(stockAmount) > 0 && (
                    <div className="rounded-lg bg-muted/50 p-3 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Stock actual</span>
                        <span className="font-medium">{med.stock} und.</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>{stockType === "add" ? "Agregar" : "Retirar"}</span>
                        <span className={stockType === "add" ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>
                          {stockType === "add" ? "+" : "-"}{parseInt(stockAmount)} und.
                        </span>
                      </div>
                      <Separator className="my-2" />
                      <div className="flex justify-between font-medium">
                        <span>Nuevo stock</span>
                        <span>{stockType === "add" ? med.stock + parseInt(stockAmount) : Math.max(0, med.stock - parseInt(stockAmount))} und.</span>
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <DialogClose render={<Button variant="outline" />}>
                    Cancelar
                  </DialogClose>
                  <Button onClick={handleStockAdjust} disabled={updateMutation.isPending || !stockAmount || parseInt(stockAmount) <= 0}>
                    {updateMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Guardar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
