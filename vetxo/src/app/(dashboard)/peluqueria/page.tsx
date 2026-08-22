"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { usePeluqueria, useCreateServicioPeluqueria } from "@/hooks/queries/use-peluqueria"
import { useSortable } from "@/hooks/use-sortable"
import { toast } from "sonner"
import { Plus, Search, Scissors, Loader2, ArrowUpDown } from "lucide-react"
import { PageContainer } from "@/components/layout/page-container"
import type { ServicioPeluqueriaAPI } from "@/types/api"

const COLUMNS: { key: string; label: string; sortable: boolean }[] = [
  { key: "nombre", label: "Nombre", sortable: true },
  { key: "duracionMinutos", label: "Duración", sortable: true },
  { key: "precioBase", label: "Precio", sortable: false },
  { key: "activo", label: "Estado", sortable: true },
  { key: "createdAt", label: "Creado", sortable: true },
]

export default function PeluqueriaPage() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [filtroActivo, setFiltroActivo] = useState("true")
  const [open, setOpen] = useState(false)

  const { data, isLoading } = usePeluqueria({ page, limit: 10, search: query, activo: filtroActivo })
  const servicios = data?.data?.data ?? []
  const meta = data?.data?.meta ?? { total: 0, page: 1, limit: 10, totalPages: 0 }

  const { sortedData, sort, toggleSort } = useSortable<ServicioPeluqueriaAPI>(servicios, "nombre")

  const createMutation = useCreateServicioPeluqueria()

  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    duracionMinutos: "",
    precioBase: "",
    precioGrande: "",
    precioMediano: "",
    precioPequeno: "",
  })

  function resetForm() {
    setForm({ nombre: "", descripcion: "", duracionMinutos: "", precioBase: "", precioGrande: "", precioMediano: "", precioPequeno: "" })
  }

  function handleCreate() {
    if (!form.nombre) {
      toast.error("Nombre es obligatorio")
      return
    }
    const payload: Record<string, unknown> = { nombre: form.nombre }
    if (form.descripcion) payload.descripcion = form.descripcion
    if (form.duracionMinutos) payload.duracionMinutos = Number(form.duracionMinutos)
    if (form.precioBase) payload.precioBase = parseFloat(form.precioBase)

    const precios: Record<string, number> = {}
    if (form.precioGrande) precios.grande = parseFloat(form.precioGrande)
    if (form.precioMediano) precios.mediano = parseFloat(form.precioMediano)
    if (form.precioPequeno) precios.pequeno = parseFloat(form.precioPequeno)
    if (Object.keys(precios).length > 0) payload.precios = precios

    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success("Servicio creado exitosamente")
        setOpen(false)
        resetForm()
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear el servicio")),
    })
  }

  function handleSearch() {
    setPage(1)
    setQuery(search)
  }

  function formatPrecio(servicio: ServicioPeluqueriaAPI) {
    if (servicio.precios && typeof servicio.precios === 'object') {
      const p = servicio.precios as Record<string, number>
      return Object.entries(p).map(([k, v]) => `${k}: S/${v}`).join(" | ")
    }
    return servicio.precioBase ? `S/${servicio.precioBase}` : "—"
  }

  function SortHeader({ column, label }: { column: string; label: string }) {
    const isActive = sort?.key === column
    return (
      <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort(column)}>
        {label}
        <ArrowUpDown className={`h-3 w-3 ${isActive ? "text-primary" : "text-muted-foreground/50"}`} />
      </button>
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Peluquería / Spa</h1>
          <p className="text-sm text-muted-foreground">Servicios de estética canina y felina</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
          <DialogTrigger render={<Button><Plus className="h-4 w-4 mr-2" />Nuevo Servicio</Button>} />
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Nuevo Servicio</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Nombre *</Label>
                <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Baño completo" />
              </div>
              <div className="grid gap-2">
                <Label>Descripción</Label>
                <Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Duración (min)</Label>
                  <Input type="number" value={form.duracionMinutos} onChange={(e) => setForm({ ...form, duracionMinutos: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Precio base</Label>
                  <Input type="number" step="0.01" value={form.precioBase} onChange={(e) => setForm({ ...form, precioBase: e.target.value })} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground font-medium">Precios por tamaño (opcional)</p>
              <div className="grid grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label>Pequeño</Label>
                  <Input type="number" step="0.01" value={form.precioPequeno} onChange={(e) => setForm({ ...form, precioPequeno: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Mediano</Label>
                  <Input type="number" step="0.01" value={form.precioMediano} onChange={(e) => setForm({ ...form, precioMediano: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Grande</Label>
                  <Input type="number" step="0.01" value={form.precioGrande} onChange={(e) => setForm({ ...form, precioGrande: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <DialogClose render={<Button variant="outline">Cancelar</Button>} />
              <Button onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Crear Servicio
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar servicio..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={handleSearch}>Buscar</Button>
        <Select value={filtroActivo} onValueChange={(v) => { if (v) setFiltroActivo(v); setPage(1) }}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">Activos</SelectItem>
            <SelectItem value="false">Inactivos</SelectItem>
            <SelectItem value="all">Todos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((col) => (
                  <TableHead key={col.key}>{col.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableSkeleton columns={COLUMNS.length} />
            </TableBody>
          </Table>
        </Card>
      ) : sortedData.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No hay servicios"
          description={query ? "No se encontraron servicios" : "Crea tu primer servicio de peluquería"}
          action={query ? undefined : (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Servicio
            </Button>
          )}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((col) => (
                  <TableHead key={col.key}>
                    {col.sortable ? (
                      <SortHeader column={col.key} label={col.label} />
                    ) : (
                      col.label
                    )}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.map((s) => (
                <TableRow key={s.id} className="cursor-pointer" onClick={() => router.push(`/peluqueria/${s.id}`)}>
                  <TableCell className="font-medium">{s.nombre}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {s.duracionMinutos ? `${s.duracionMinutos} min` : "—"}
                  </TableCell>
                  <TableCell>{formatPrecio(s)}</TableCell>
                  <TableCell>
                    <Badge variant={s.activo ? "default" : "secondary"} className="text-[10px]">
                      {s.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="border-t border-border/50 p-4">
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
