"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import { Badge } from "@/components/ui/badge"
import { useDietas, useCreateDieta, useDieta } from "@/hooks/queries/use-dietas"
import { usePatients } from "@/hooks/queries/use-patients"
import { toast } from "sonner"
import { Plus, Search, Apple, Loader2, FileStack, Copy, ClipboardCheck } from "lucide-react"
import { EvaluacionNutricionalWizard } from "@/components/features/evaluacion-nutricional-wizard"
import { PageContainer } from "@/components/layout/page-container"
import type { DietaAPI } from "@/types/api"

const TIPOS_DIETA = [
  { value: "mantenimiento", label: "Mantenimiento" },
  { value: "perdida_peso", label: "Pérdida de peso" },
  { value: "ganancia_peso", label: "Ganancia de peso" },
  { value: "renal", label: "Renal" },
  { value: "hepatico", label: "Hepático" },
  { value: "diabetico", label: "Diabético" },
  { value: "alergia", label: "Alergia alimentaria" },
  { value: "gastrointestinal", label: "Gastrointestinal" },
  { value: "otro", label: "Otro" },
]

export default function DietasPage() {
  const router = useRouter()
  const [tab, setTab] = useState("dietas")
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [plantillaId, setPlantillaId] = useState<string | null>(null)
  const [plantillaOpen, setPlantillaOpen] = useState(false)

  const [wizardOpen, setWizardOpen] = useState(false)
  const isPlantillas = tab === "plantillas"
  const listFilters = {
    page,
    limit: 10,
    search: query,
    esPlantilla: isPlantillas ? "true" : "false",
  }
  const { data, isLoading } = useDietas(listFilters)
  const items = data?.data?.data ?? []
  const meta = data?.data?.meta ?? { total: 0, page: 1, limit: 10, totalPages: 0 }

  const { data: pacientesData } = usePatients({ limit: 100, activo: "true" })
  const pacientes = pacientesData?.data?.data ?? []

  const { data: plantillaRes } = useDieta(plantillaId ?? "")
  const plantilla = plantillaRes?.data

  const createMutation = useCreateDieta()

  const defaultForm = {
    nombre: "", tipo: "mantenimiento", pacienteId: "",
    pesoActual: "", pesoIdeal: "", caloriasDiarias: "",
    proteinasG: "", grasasG: "", carbohidratosG: "",
    frecuencia: "", alimentoRecomendado: "", notas: "",
  }

  const [form, setForm] = useState(defaultForm)

  function fillFromPlantilla(p: DietaAPI) {
    setForm({
      nombre: p.nombre,
      tipo: p.tipo,
      pacienteId: "",
      pesoActual: p.pesoActual?.toString() ?? "",
      pesoIdeal: p.pesoIdeal?.toString() ?? "",
      caloriasDiarias: p.caloriasDiarias?.toString() ?? "",
      proteinasG: p.proteinasG?.toString() ?? "",
      grasasG: p.grasasG?.toString() ?? "",
      carbohidratosG: p.carbohidratosG?.toString() ?? "",
      frecuencia: p.frecuencia ?? "",
      alimentoRecomendado: p.alimentoRecomendado ?? "",
      notas: p.notas ?? "",
    })
    setPlantillaOpen(false)
    setOpen(true)
  }

  function resetForm() {
    setForm(defaultForm)
    setPlantillaId(null)
  }

  function handleCreate() {
    if (!form.nombre) {
      toast.error("Nombre es obligatorio")
      return
    }
    const payload: Record<string, unknown> = {
      nombre: form.nombre,
      tipo: form.tipo,
    }
    if (form.pacienteId) payload.pacienteId = form.pacienteId
    if (form.pesoActual) payload.pesoActual = parseFloat(form.pesoActual)
    if (form.pesoIdeal) payload.pesoIdeal = parseFloat(form.pesoIdeal)
    if (form.caloriasDiarias) payload.caloriasDiarias = parseFloat(form.caloriasDiarias)
    if (form.proteinasG) payload.proteinasG = parseFloat(form.proteinasG)
    if (form.grasasG) payload.grasasG = parseFloat(form.grasasG)
    if (form.carbohidratosG) payload.carbohidratosG = parseFloat(form.carbohidratosG)
    if (form.frecuencia) payload.frecuencia = form.frecuencia
    if (form.alimentoRecomendado) payload.alimentoRecomendado = form.alimentoRecomendado
    if (form.notas) payload.notas = form.notas

    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success("Dieta creada exitosamente")
        setOpen(false)
        resetForm()
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la dieta")),
    })
  }

  function handleSearch() {
    setPage(1)
    setQuery(search)
  }

  function handleTabChange(v: string) {
    setTab(v)
    setPage(1)
    setQuery("")
    setSearch("")
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Dietas Nutricionales</h1>
          <p className="text-sm text-muted-foreground">Planes alimenticios personalizados para cada paciente</p>
        </div>
        <div className="flex gap-2">
          {!isPlantillas && (
            <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
              <DialogTrigger render={<Button variant="outline"><ClipboardCheck className="h-4 w-4 mr-2" />Evaluación</Button>} />
              <DialogContent className="max-w-2xl">
                <EvaluacionNutricionalWizard onClose={() => setWizardOpen(false)} />
              </DialogContent>
            </Dialog>
          )}
          {isPlantillas ? (
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
              <DialogTrigger render={<Button><Plus className="h-4 w-4 mr-2" />Nueva Plantilla</Button>} />
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Nueva Plantilla</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Nombre *</Label>
                    <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Dieta Renal Estándar" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Tipo</Label>
                    <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v ?? "mantenimiento" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TIPOS_DIETA.map((t) => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Peso actual (kg)</Label>
                      <Input type="number" step="0.1" value={form.pesoActual} onChange={(e) => setForm({ ...form, pesoActual: e.target.value })} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Peso ideal (kg)</Label>
                      <Input type="number" step="0.1" value={form.pesoIdeal} onChange={(e) => setForm({ ...form, pesoIdeal: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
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
                  </div>
                  <div className="grid gap-2">
                    <Label>Carbohidratos (g)</Label>
                    <Input type="number" step="0.1" value={form.carbohidratosG} onChange={(e) => setForm({ ...form, carbohidratosG: e.target.value })} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Frecuencia</Label>
                    <Input value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })} placeholder="Ej: 3-4 raciones al día" />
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
                </div>
                <div className="flex justify-end gap-3">
                  <DialogClose render={<Button variant="outline">Cancelar</Button>} />
                  <Button onClick={() => {
                    createMutation.mutate(
                      { ...Object.fromEntries(Object.entries(form).filter(([_, v]) => v !== "")), esPlantilla: true },
                      {
                        onSuccess: () => {
                          toast.success("Plantilla creada")
                          setOpen(false)
                          resetForm()
                        },
                        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear plantilla")),
                      },
                    )
                  }} disabled={createMutation.isPending}>
                    {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Crear Plantilla
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          ) : (
            <div className="flex gap-2">
              <Dialog open={plantillaOpen} onOpenChange={(v) => { setPlantillaOpen(v); if (!v) setPlantillaId(null) }}>
                <DialogTrigger render={<Button variant="outline"><FileStack className="h-4 w-4 mr-2" />Desde Plantilla</Button>} />
                <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Seleccionar Plantilla</DialogTitle>
                  </DialogHeader>
                  <PlantillaList onSelect={fillFromPlantilla} />
                </DialogContent>
              </Dialog>
              <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
                <DialogTrigger render={<Button><Plus className="h-4 w-4 mr-2" />Nueva Dieta</Button>} />
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Nueva Dieta</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label>Nombre *</Label>
                      <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Dieta Renal" />
                    </div>
                    <div className="grid gap-2">
                      <Label>Paciente *</Label>
                      <Select value={form.pacienteId} onValueChange={(v) => setForm({ ...form, pacienteId: v ?? "" })}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar paciente" /></SelectTrigger>
                        <SelectContent>
                          {pacientes.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.nombre} — {p.dueno}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Tipo</Label>
                      <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v ?? "mantenimiento" })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {TIPOS_DIETA.map((t) => (
                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Peso actual (kg)</Label>
                        <Input type="number" step="0.1" value={form.pesoActual} onChange={(e) => setForm({ ...form, pesoActual: e.target.value })} />
                      </div>
                      <div className="grid gap-2">
                        <Label>Peso ideal (kg)</Label>
                        <Input type="number" step="0.1" value={form.pesoIdeal} onChange={(e) => setForm({ ...form, pesoIdeal: e.target.value })} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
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
                    </div>
                    <div className="grid gap-2">
                      <Label>Carbohidratos (g)</Label>
                      <Input type="number" step="0.1" value={form.carbohidratosG} onChange={(e) => setForm({ ...form, carbohidratosG: e.target.value })} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Frecuencia</Label>
                      <Input value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })} placeholder="Ej: 3-4 raciones al día" />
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
                  </div>
                  <div className="flex justify-end gap-3">
                    <DialogClose render={<Button variant="outline">Cancelar</Button>} />
                    <Button onClick={handleCreate} disabled={createMutation.isPending}>
                      {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Crear Dieta
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="dietas">Dietas</TabsTrigger>
          <TabsTrigger value="plantillas">Plantillas</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={`Buscar ${isPlantillas ? "plantilla" : "dieta"}...`}
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={handleSearch}>Buscar</Button>
      </div>

      {isLoading ? (
        <TableSkeleton columns={isPlantillas ? 4 : 6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={isPlantillas ? FileStack : Apple}
          title={isPlantillas ? "No hay plantillas" : "No hay dietas registradas"}
          description={query
            ? `No se encontraron ${isPlantillas ? "plantillas" : "dietas"} con ese criterio`
            : isPlantillas ? "Crea tu primera plantilla para reutilizarla en cualquier paciente" : "Crea tu primera dieta nutricional"
          }
        />
      ) : isPlantillas ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Card key={p.id} className="border-border/50 hover:border-primary/30 transition-colors">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm">{p.nombre}</p>
                    <Badge variant="outline" className="text-xs mt-1">
                      {TIPOS_DIETA.find(t => t.value === p.tipo)?.label ?? p.tipo}
                    </Badge>
                  </div>
                  <FileStack className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                </div>
                {p.frecuencia && <p className="text-xs text-muted-foreground">{p.frecuencia}</p>}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {p.caloriasDiarias && <span>{p.caloriasDiarias} kcal/día</span>}
                  {p.alimentoRecomendado && <span>· {p.alimentoRecomendado}</span>}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => fillFromPlantilla(p)}
                >
                  <Copy className="h-3 w-3 mr-2" />
                  Aplicar a paciente
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 text-xs text-muted-foreground">
                  <th className="text-left font-medium px-4 py-3">Nombre</th>
                  <th className="text-left font-medium px-4 py-3">Paciente</th>
                  <th className="text-left font-medium px-4 py-3">Tipo</th>
                  <th className="text-center font-medium px-4 py-3">Calorías</th>
                  <th className="text-left font-medium px-4 py-3">Re-evaluación</th>
                  <th className="text-left font-medium px-4 py-3">Creada</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => {
                  const prox = d.fechaProximaEvaluacion ? new Date(d.fechaProximaEvaluacion) : null
                  const hoy = new Date()
                  const venceEn = prox ? Math.ceil((prox.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)) : null
                  return (
                    <tr
                      key={d.id}
                      className="border-b border-border/25 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => router.push(`/dietas/${d.id}`)}
                    >
                      <td className="px-4 py-3 text-sm font-medium">{d.nombre}</td>
                      <td className="px-4 py-3 text-sm">{d.paciente?.nombre ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs">
                          {TIPOS_DIETA.find(t => t.value === d.tipo)?.label ?? d.tipo}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">{d.caloriasDiarias ?? "—"}</td>
                      <td className="px-4 py-3">
                        {prox && venceEn !== null ? (
                          <Badge variant={venceEn <= 0 ? "destructive" : venceEn <= 7 ? "secondary" : "outline"} className="text-xs whitespace-nowrap">
                            {venceEn <= 0 ? "Vencida" : `${venceEn} días`}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {new Date(d.fechaInicio).toLocaleDateString()}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-border/50">
            <PaginationControls
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          </div>
        </Card>
      )}
    </PageContainer>
  )
}

function PlantillaList({ onSelect }: { onSelect: (p: DietaAPI) => void }) {
  const { data, isLoading } = useDietas({ esPlantilla: "true", limit: 50 })
  const plantillas = data?.data?.data ?? []

  if (isLoading) {
    return <div className="py-8 text-center text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>
  }

  if (plantillas.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No hay plantillas disponibles. Crea una desde la pestaña Plantillas.
      </div>
    )
  }

  return (
    <div className="space-y-2 max-h-96 overflow-y-auto">
      {plantillas.map((p) => (
        <div
          key={p.id}
          className="flex items-center justify-between rounded-lg border border-border/50 p-3 hover:bg-muted/50 cursor-pointer transition-colors"
          onClick={() => onSelect(p)}
        >
          <div>
            <p className="text-sm font-medium">{p.nombre}</p>
            <p className="text-xs text-muted-foreground">
              {TIPOS_DIETA.find(t => t.value === p.tipo)?.label ?? p.tipo}
              {p.caloriasDiarias && ` · ${p.caloriasDiarias} kcal/día`}
            </p>
          </div>
          <Copy className="h-4 w-4 text-muted-foreground shrink-0" />
        </div>
      ))}
    </div>
  )
}
