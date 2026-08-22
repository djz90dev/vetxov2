"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Bed, Plus, Loader2, Clock, CheckCircle2, Activity, Search, DoorOpen } from "lucide-react"
import { useHospitalizaciones, useHospitalizacionesActivas, useCrearHospitalizacion, useEgresoHospitalizacion, useOcupacionJaulas } from "@/hooks/queries/use-hospitalizacion"
import { usePatients } from "@/hooks/queries/use-patients"
import { useAuthStore } from "@/stores/auth-store"
import { PageContainer } from "@/components/layout/page-container"
import type { HospitalizacionAPI, EstadoHospitalizacion } from "@/types/api"

const estadoStyles: Record<EstadoHospitalizacion, string> = {
  activa: "border-red-500/20 bg-red-500/10 text-red-600 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-400",
  dada_de_alta: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-400",
  trasladada: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-400",
}

const estadoLabels: Record<EstadoHospitalizacion, string> = {
  activa: "Activa",
  dada_de_alta: "Alta",
  trasladada: "Trasladada",
}

function calcularDuracion(ingreso: string, egreso?: string | null) {
  const inicio = new Date(ingreso)
  const fin = egreso ? new Date(egreso) : new Date()
  const diffMs = fin.getTime() - inicio.getTime()
  const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const horas = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (dias > 0) return `${dias}d ${horas}h`
  return `${horas}h`
}

export default function HospitalizacionesPage() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const [createOpen, setCreateOpen] = useState(false)
  const [egresoId, setEgresoId] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    search: "",
    estado: "",
    jaula: "",
    fechaDesde: "",
    fechaHasta: "",
  })
  const [form, setForm] = useState({
    pacienteId: "",
    motivo: "",
    diagnostico: "",
    jaula: "",
    notas: "",
  })

  const activeFilters = Object.fromEntries(
    Object.entries(filters).filter(([_, v]) => v !== "")
  ) as Record<string, string>

  const { data: activasRes, isLoading: activasLoading } = useHospitalizacionesActivas()
  const { data: listRes, isLoading: listLoading } = useHospitalizaciones(
    Object.keys(activeFilters).length > 0 ? { ...activeFilters, limit: 100 } : undefined
  )
  const { data: patientsRes } = usePatients({ limit: 100 })
  const { data: jaulasRes, isLoading: jaulasLoading } = useOcupacionJaulas()
  const createMutation = useCrearHospitalizacion()
  const egresoMutation = useEgresoHospitalizacion()

  const activas = activasRes ?? []
  const todas = listRes?.data ?? []
  const pacientes = patientsRes?.data?.data ?? []

  function handleCreate() {
    if (!form.pacienteId || !form.motivo) {
      toast.error("Completa los campos requeridos")
      return
    }
    createMutation.mutate(
      {
        ...form,
        ingreso: new Date().toISOString(),
        veterinarioId: user?.id,
      },
      {
        onSuccess: (h) => {
          toast.success("Paciente hospitalizado")
          setCreateOpen(false)
          setForm({ pacienteId: "", motivo: "", diagnostico: "", jaula: "", notas: "" })
          router.push(`/hospitalizaciones/${h.id}`)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al hospitalizar")),
      }
    )
  }

  function handleEgreso(id: string) {
    egresoMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Paciente dado de alta")
        setEgresoId(null)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al dar de alta")),
    })
  }

  function clearFilters() {
    setFilters({ search: "", estado: "", jaula: "", fechaDesde: "", fechaHasta: "" })
  }

  const hasActiveFilters = Object.values(filters).some((v) => v !== "")

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <Bed className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold">Hospitalización</h2>
            <p className="text-sm text-muted-foreground">
              {activas.length} paciente{activas.length !== 1 ? "s" : ""} hospitalizado{activas.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-2 h-4 w-4" />
            Ingresar Paciente
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Ingreso Hospitalario</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Paciente *</Label>
                <Select value={form.pacienteId} onValueChange={(v) => setForm({ ...form, pacienteId: v ?? "" })}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar paciente" /></SelectTrigger>
                  <SelectContent>
                    {pacientes.filter((p) => p.activo).map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nombre} — {p.dueno}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Motivo de ingreso *</Label>
                <Input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Ej: Cirugía de fémur" />
              </div>
              <div className="space-y-2">
                <Label>Diagnóstico</Label>
                <Input value={form.diagnostico} onChange={(e) => setForm({ ...form, diagnostico: e.target.value })} placeholder="Ej: Fractura cerrada" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Jaula / Box</Label>
                  <Input value={form.jaula} onChange={(e) => setForm({ ...form, jaula: e.target.value })} placeholder="3-A" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notas</Label>
                <Input value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} placeholder="Observaciones iniciales" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Hospitalizar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {activas.length > 0 && (
        <Card className="border-red-500/20 dark:border-red-500/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              Hospitalizados ahora
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activas.map((h) => (
                <Card
                  key={h.id}
                  className="border-border/50 cursor-pointer transition-all hover:shadow-sm hover:border-red-200 dark:hover:border-red-800"
                  onClick={() => router.push(`/hospitalizaciones/${h.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-sm">{h.paciente?.nombre ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">
                          {h.paciente?.especie} · {h.paciente?.raza}
                        </p>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {calcularDuracion(h.ingreso)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {h.jaula && <span>📍 {h.jaula}</span>}
                      {h.veterinario && <span>👨‍⚕️ {h.veterinario.nombre}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{h.motivo}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="historial">
        <TabsList>
          <TabsTrigger value="historial">Historial</TabsTrigger>
          <TabsTrigger value="jaulas" className="flex items-center gap-1">
            <DoorOpen className="h-3.5 w-3.5" />
            Ocupación Jaulas
            {jaulasRes ? (
              <Badge className="ml-1 text-[10px] h-4 px-1.5" variant="secondary">
                {jaulasRes.ocupadas}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="historial" className="mt-4">
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading">Historial de Hospitalizaciones</CardTitle>
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar paciente, motivo..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    className="pl-8 h-9 text-sm"
                  />
                </div>
                <Select value={filters.estado} onValueChange={(v) => setFilters({ ...filters, estado: v ?? "" })}>
                  <SelectTrigger className="w-[130px] h-9 text-sm">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todos</SelectItem>
                    <SelectItem value="activa">Activa</SelectItem>
                    <SelectItem value="dada_de_alta">Alta</SelectItem>
                    <SelectItem value="trasladada">Trasladada</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Jaula"
                  value={filters.jaula}
                  onChange={(e) => setFilters({ ...filters, jaula: e.target.value })}
                  className="w-[100px] h-9 text-sm"
                />
                <Input
                  type="date"
                  value={filters.fechaDesde}
                  onChange={(e) => setFilters({ ...filters, fechaDesde: e.target.value })}
                  className="w-[140px] h-9 text-sm"
                  title="Desde"
                />
                <Input
                  type="date"
                  value={filters.fechaHasta}
                  onChange={(e) => setFilters({ ...filters, fechaHasta: e.target.value })}
                  className="w-[140px] h-9 text-sm"
                  title="Hasta"
                />
              </div>
            </CardHeader>
            <CardContent>
              {listLoading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : todas.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                  <Bed className="h-8 w-8" />
                  <p className="text-sm">{hasActiveFilters ? "No hay resultados con los filtros actuales" : "No hay hospitalizaciones registradas"}</p>
                  {!hasActiveFilters && (
                    <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
                      Ingresar paciente
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {todas.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center gap-4 rounded-lg border border-border/50 p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => router.push(`/hospitalizaciones/${h.id}`)}
                    >
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        h.estado === "activa" ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" : "bg-muted text-muted-foreground"
                      }`}>
                        <Activity className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{h.paciente?.nombre}</p>
                          <Badge className={`text-[10px] ${estadoStyles[h.estado] ?? ""}`}>
                            {estadoLabels[h.estado] ?? h.estado}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{h.motivo}</p>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-0.5">
                          {h.jaula && <span>📍 {h.jaula}</span>}
                          {h.veterinario && <span>👨‍⚕️ {h.veterinario.nombre}</span>}
                        </div>
                      </div>
                      <div className="text-right text-xs text-muted-foreground shrink-0">
                        <p>{new Date(h.ingreso).toLocaleDateString("es")}</p>
                        <p className="flex items-center gap-1 justify-end">
                          <Clock className="h-3 w-3" />
                          {calcularDuracion(h.ingreso, h.egreso)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {h.estado === "activa" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEgresoId(h.id)
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jaulas" className="mt-4">
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <DoorOpen className="h-5 w-5" />
                Ocupación de Jaulas
                {jaulasRes && (
                  <span className="text-sm font-normal text-muted-foreground">
                    {jaulasRes.ocupadas} ocupada{jaulasRes.ocupadas !== 1 ? "s" : ""} · {jaulasRes.activas} activa{jaulasRes.activas !== 1 ? "s" : ""}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {jaulasLoading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : !jaulasRes || (jaulasRes.jaulas.length === 0 && jaulasRes.sinJaulaPacientes.length === 0) ? (
                <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                  <DoorOpen className="h-8 w-8" />
                  <p className="text-sm">No hay pacientes hospitalizados actualmente</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {jaulasRes.jaulas.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                        En jaula / box
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {jaulasRes.jaulas.map((h) => (
                          <Card
                            key={h.id}
                            className="border-border/50 cursor-pointer transition-all hover:shadow-sm hover:border-red-200 dark:hover:border-red-800"
                            onClick={() => router.push(`/hospitalizaciones/${h.id}`)}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between mb-1.5">
                                <Badge className="text-[11px] font-mono" variant="outline">
                                  {h.jaula}
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">
                                  {calcularDuracion(h.ingreso)}
                                </span>
                              </div>
                              <p className="font-medium text-sm">{h.paciente.nombre}</p>
                              <p className="text-xs text-muted-foreground">
                                {h.paciente.especie} · {h.paciente.raza}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{h.motivo}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                  {jaulasRes.sinJaulaPacientes.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                        Sin jaula asignada
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {jaulasRes.sinJaulaPacientes.map((h) => (
                          <Card
                            key={h.id}
                            className="border-dashed border-border/50 cursor-pointer transition-all hover:shadow-sm"
                            onClick={() => router.push(`/hospitalizaciones/${h.id}`)}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[10px] text-muted-foreground italic">Sin asignar</span>
                                <span className="text-[10px] text-muted-foreground">
                                  {calcularDuracion(h.ingreso)}
                                </span>
                              </div>
                              <p className="font-medium text-sm">{h.paciente.nombre}</p>
                              <p className="text-xs text-muted-foreground">
                                {h.paciente.especie} · {h.paciente.raza}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{h.motivo}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!egresoId} onOpenChange={(open) => !open && setEgresoId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirmar Alta</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            ¿Estás seguro de dar de alta a este paciente?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEgresoId(null)}>Cancelar</Button>
            <Button
              variant="default"
              onClick={() => egresoId && handleEgreso(egresoId)}
              disabled={egresoMutation.isPending}
            >
              {egresoMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Dar de Alta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
