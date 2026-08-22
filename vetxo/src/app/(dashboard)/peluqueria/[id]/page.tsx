"use client"

import { useState, useEffect } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogTrigger, DialogClose, DialogFooter,
} from "@/components/ui/dialog"
import { useServicioPeluqueria, useUpdateServicioPeluqueria, useDeleteServicioPeluqueria } from "@/hooks/queries/use-peluqueria"
import { useCitasPeluqueria, useCreateCitaPeluqueria, useUpdateCitaPeluqueria } from "@/hooks/queries/use-citas-peluqueria"
import { usePatients } from "@/hooks/queries/use-patients"
import { toast } from "sonner"
import { ArrowLeft, Scissors, Loader2, Pencil, Trash2, Calendar, Check, Search, XCircle, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageContainer } from "@/components/layout/page-container"

const ESTADOS_CITA = ["pendiente", "confirmada", "completada", "cancelada"] as const
const ESTADO_COLOR: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-700 border-amber-200",
  confirmada: "bg-blue-100 text-blue-700 border-blue-200",
  completada: "bg-green-100 text-green-700 border-green-200",
  cancelada: "bg-muted text-muted-foreground border-border/50",
}
const ESTADO_ICON: Record<string, typeof Clock> = {
  pendiente: Clock, confirmada: AlertCircle, completada: CheckCircle2, cancelada: XCircle,
}

export default function ServicioPeluqueriaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: res, isLoading } = useServicioPeluqueria(id)
  const updateMutation = useUpdateServicioPeluqueria()
  const deleteMutation = useDeleteServicioPeluqueria()
  const servicio = res?.data

  const { data: citasRes } = useCitasPeluqueria({ servicioId: id, limit: 20 })
  const citas = citasRes?.data?.data ?? []
  const createCitaMutation = useCreateCitaPeluqueria()
  const updateCitaMutation = useUpdateCitaPeluqueria()

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({})
  const [bookingOpen, setBookingOpen] = useState(false)
  const [searchPaciente, setSearchPaciente] = useState("")
  const { data: pacientesData } = usePatients({ limit: 20, search: searchPaciente || undefined, activo: "true" })
  const pacientes = pacientesData?.data?.data ?? []

  const [bookingForm, setBookingForm] = useState({
    pacienteId: "", fecha: "", hora: "", notas: "",
  })

  useEffect(() => {
    if (servicio) {
      const precios = (servicio.precios ?? {}) as Record<string, number>
      setForm({
        nombre: servicio.nombre,
        descripcion: servicio.descripcion ?? "",
        duracionMinutos: servicio.duracionMinutos?.toString() ?? "",
        precioBase: servicio.precioBase?.toString() ?? "",
        precioGrande: precios.grande?.toString() ?? "",
        precioMediano: precios.mediano?.toString() ?? "",
        precioPequeno: precios.pequeno?.toString() ?? "",
      })
    }
  }, [servicio])

  function handleSave() {
    const payload: Record<string, unknown> = { nombre: form.nombre }
    if (form.descripcion) payload.descripcion = form.descripcion
    if (form.duracionMinutos) payload.duracionMinutos = Number(form.duracionMinutos)
    if (form.precioBase) payload.precioBase = parseFloat(form.precioBase)

    const precios: Record<string, number> = {}
    if (form.precioGrande) precios.grande = parseFloat(form.precioGrande)
    if (form.precioMediano) precios.mediano = parseFloat(form.precioMediano)
    if (form.precioPequeno) precios.pequeno = parseFloat(form.precioPequeno)
    if (Object.keys(precios).length > 0) payload.precios = precios

    updateMutation.mutate({ id, data: payload }, {
      onSuccess: () => { toast.success("Servicio actualizado"); setEditing(false) },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar")),
    })
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => { toast.success("Servicio eliminado"); router.push("/peluqueria") },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar")),
    })
  }

  function handleBook() {
    if (!bookingForm.pacienteId || !bookingForm.fecha || !bookingForm.hora) {
      toast.error("Completa todos los campos obligatorios")
      return
    }
    createCitaMutation.mutate({
      pacienteId: bookingForm.pacienteId,
      servicioId: id,
      fecha: bookingForm.fecha,
      hora: bookingForm.hora,
      notas: bookingForm.notas || undefined,
    }, {
      onSuccess: () => {
        toast.success("Cita agendada exitosamente")
        setBookingOpen(false)
        setBookingForm({ pacienteId: "", fecha: "", hora: "", notas: "" })
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al agendar la cita")),
    })
  }

  function cambiarEstadoCita(citaId: string, estado: string) {
    updateCitaMutation.mutate({ id: citaId, data: { estado } }, {
      onSuccess: () => toast.success(`Cita ${estado}`),
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar cita")),
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!servicio) {
    return <p className="text-sm text-muted-foreground">Servicio no encontrado</p>
  }

  const precios = (servicio.precios ?? {}) as Record<string, number>
  const labelPrecio = (key: string) => ({ grande: "Grande", mediano: "Mediano", pequeno: "Pequeño" })[key] ?? key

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
          <Button variant="ghost" size="icon" onClick={() => router.push("/peluqueria")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-semibold tracking-tight">{servicio.nombre}</h1>
              <p className="text-xs text-muted-foreground">
                {servicio.duracionMinutos ? `${servicio.duracionMinutos} min` : ""}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
            <DialogTrigger render={<Button><Calendar className="h-4 w-4 mr-2" />Agendar Cita</Button>} />
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Agendar Cita — {servicio.nombre}</DialogTitle>
                <DialogDescription>Registra una cita de peluquería para un paciente</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Paciente *</Label>
                  <Input
                    placeholder="Buscar paciente..."
                    value={searchPaciente}
                    onChange={(e) => setSearchPaciente(e.target.value)}
                    className="mb-2"
                  />
                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border/50 p-1">
                    {pacientes.map((pac) => (
                      <div
                        key={pac.id}
                        className={`flex items-center justify-between rounded-md px-3 py-2 cursor-pointer text-sm transition-colors ${
                          bookingForm.pacienteId === pac.id
                            ? "bg-primary/5 text-primary font-medium"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => setBookingForm({ ...bookingForm, pacienteId: pac.id })}
                      >
                        <span>{pac.nombre}</span>
                        <span className="text-xs text-muted-foreground">{pac.dueno}</span>
                      </div>
                    ))}
                    {!pacientes.length && (
                      <p className="text-xs text-center text-muted-foreground py-3">Sin resultados</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Fecha *</Label>
                    <Input type="date" value={bookingForm.fecha} onChange={(e) => setBookingForm({ ...bookingForm, fecha: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Hora *</Label>
                    <Input type="time" value={bookingForm.hora} onChange={(e) => setBookingForm({ ...bookingForm, hora: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notas</Label>
                  <textarea
                    className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    placeholder="Instrucciones especiales..."
                    value={bookingForm.notas}
                    onChange={(e) => setBookingForm({ ...bookingForm, notas: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose render={<Button variant="outline">Cancelar</Button>} />
                <Button onClick={handleBook} disabled={createCitaMutation.isPending}>
                  {createCitaMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Agendar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4 mr-2" />Editar
              </Button>
              <Dialog>
                <DialogTrigger render={<Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>} />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Eliminar servicio</DialogTitle>
                    <DialogDescription>¿Estás seguro? Esta acción no se puede deshacer.</DialogDescription>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Información</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="grid gap-2">
                  <Label>Nombre</Label>
                  <Input value={form.nombre ?? ""} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Descripción</Label>
                  <Input value={form.descripcion ?? ""} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
                </div>
              </>
            ) : (
              <>
                <Field label="Descripción" value={servicio.descripcion} />
                <Field label="Duración" value={servicio.duracionMinutos ? `${servicio.duracionMinutos} min` : null} />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Precios</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editing ? (
              <>
                <div className="grid gap-2">
                  <Label>Precio base</Label>
                  <Input type="number" step="0.01" value={form.precioBase ?? ""} onChange={(e) => setForm({ ...form, precioBase: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-4 pt-2">
                  {["pequeno", "mediano", "grande"].map((tam) => (
                    <div key={tam} className="grid gap-2">
                      <Label className="capitalize">{tam === "pequeno" ? "Pequeño" : tam}</Label>
                      <Input type="number" step="0.01" value={form[`precio${tam.charAt(0).toUpperCase() + tam.slice(1)}`] ?? ""}
                        onChange={(e) => setForm({ ...form, [`precio${tam.charAt(0).toUpperCase() + tam.slice(1)}`]: e.target.value })} />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <Field label="Precio base" value={servicio.precioBase ? `S/${servicio.precioBase}` : null} />
                {Object.keys(precios).length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-xs text-muted-foreground">Por tamaño:</p>
                    {Object.entries(precios).map(([k, v]) => (
                      <p key={k} className="text-sm font-medium">S/{v} · {labelPrecio(k)}</p>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Citas section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Citas Agendadas</CardTitle>
          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setBookingOpen(true)}>
            <Calendar className="h-3 w-3" />Nueva Cita
          </Button>
        </CardHeader>
        <CardContent>
          {citas.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
              <Calendar className="h-8 w-8" />
              <p className="text-sm">Sin citas agendadas para este servicio</p>
            </div>
          ) : (
            <div className="space-y-2">
              {citas.map((cita) => {
                const Icono = ESTADO_ICON[cita.estado] ?? Clock
                return (
                  <div key={cita.id} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{cita.paciente?.nombre ?? "—"}</p>
                        {cita.paciente?.dueno && (
                          <span className="text-xs text-muted-foreground">· {cita.paciente.dueno}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                        <span>{new Date(cita.fecha).toLocaleDateString("es-PE")} {cita.hora}</span>
                        {cita.notas && <span>· {cita.notas}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge className={ESTADO_COLOR[cita.estado] ?? ""}>
                        <Icono className="h-3 w-3 mr-1 inline" />
                        {cita.estado}
                      </Badge>
                      {cita.estado !== "cancelada" && cita.estado !== "completada" && (
                        <Select value={cita.estado} onValueChange={(v) => { if (v) cambiarEstadoCita(cita.id, v) }}>
                          <SelectTrigger className="h-7 w-[100px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ESTADOS_CITA.map((est) => (
                              <SelectItem key={est} value={est} className="text-xs">{est}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
