"use client"

import { useState, useEffect } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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

import {
  Plus,
  Search,
  Pill,
  AlertTriangle,
  ChevronRight,
  Loader2,
  ArrowUpDown,
  Circle,
  ArrowRightLeft,
} from "lucide-react"
import {
  useMedications,
  useCreateMedication,
} from "@/hooks/queries/use-medications"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { StockTransferDialog } from "@/components/stock/stock-transfer-dialog"
import { StockConsolidated } from "@/components/stock/stock-consolidated"
import { useSortable } from "@/hooks/use-sortable"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageContainer } from "@/components/layout/page-container"

function formatMesExpiracion(value: string) {
  const [y, mo] = value.split("-").map(Number)
  if (!y || !mo) return value
  return new Date(y, mo - 1, 1).toLocaleDateString("es-PE", {
    month: "short",
    year: "numeric",
  })
}

export default function MedicamentosPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [activoFilter, setActivoFilter] = useState("true")
  const [transferOpen, setTransferOpen] = useState(false)
  const { canAccess } = usePlanFeatures()

  const { data, isLoading } = useMedications({
    page,
    limit: 10,
    search: search || undefined,
    activo: activoFilter || undefined,
  })
  const createMutation = useCreateMedication()

  const medicamentosRaw = data?.data?.data ?? []
  const meta = data?.data?.meta

  const { sortedData: medicamentos, toggleSort } = useSortable(medicamentosRaw)

  const [formNombre, setFormNombre] = useState("")
  const [formLaboratorio, setFormLaboratorio] = useState("")
  const [formPresentacion, setFormPresentacion] = useState("")
  const [formStock, setFormStock] = useState("")
  const [formStockMinimo, setFormStockMinimo] = useState("")
  const [formExpiracion, setFormExpiracion] = useState("")
  const [formDescripcion, setFormDescripcion] = useState("")

  function handleCreate() {
    createMutation.mutate(
      {
        nombre: formNombre,
        laboratorio: formLaboratorio,
        presentacion: formPresentacion,
        precio: 0,
        stock: parseInt(formStock) || 0,
        stockMinimo: parseInt(formStockMinimo) || 0,
        expiracion: formExpiracion,
        descripcion: formDescripcion,
      },
      {
        onSuccess: (res) => {
          toast.success(`${res.data.nombre} agregado al inventario`)
          setCreateOpen(false)
          setFormNombre("")
          setFormLaboratorio("")
          setFormPresentacion("")
          setFormStock("")
          setFormStockMinimo("")
          setFormExpiracion("")
          setFormDescripcion("")
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear medicamento")),
      }
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Medicamentos
          </h2>
          <p className="text-sm text-muted-foreground">
            Inventario de medicamentos de la clínica
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canAccess("multiSede") && (
            <Button variant="outline" size="sm" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="mr-2 h-4 w-4" />
              Transferir
            </Button>
          )}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Medicamento
          </DialogTrigger>
          <DialogContent className="font-sans sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Nuevo Medicamento</DialogTitle>
              <DialogDescription>
                Agrega un nuevo medicamento al inventario
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nombre *</Label>
                  <Input
                    placeholder="Nombre del medicamento"
                    value={formNombre}
                    onChange={(e) => setFormNombre(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Laboratorio</Label>
                  <Input
                    placeholder="Laboratorio"
                    value={formLaboratorio}
                    onChange={(e) => setFormLaboratorio(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Presentación</Label>
                <Input
                  placeholder="Ej: Tabletas 500mg"
                  value={formPresentacion}
                  onChange={(e) => setFormPresentacion(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Stock inicial</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Stock mínimo</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formStockMinimo}
                    onChange={(e) => setFormStockMinimo(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expiración</Label>
                  <Input
                    type="month"
                    value={formExpiracion}
                    onChange={(e) => setFormExpiracion(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descripción</Label>
                <Textarea
                  placeholder="Indicaciones, contraindicaciones, etc."
                  value={formDescripcion}
                  onChange={(e) => setFormDescripcion(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button
                disabled={!formNombre || createMutation.isPending}
                onClick={handleCreate}
              >
                {createMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar medicamento..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            <Select
              value={activoFilter}
              onValueChange={(v) => {
                setActivoFilter(v ?? "")
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue>
                  {activoFilter === "true"
                    ? "Activos"
                    : activoFilter === "false"
                      ? "Inactivos"
                      : "Todos"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">Activos</SelectItem>
                <SelectItem value="false">Inactivos</SelectItem>
                <SelectItem value="">Todos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("nombre")}
                >
                  <div className="flex items-center gap-1">
                    Medicamento
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("presentacion")}
                >
                  <div className="flex items-center gap-1">
                    Presentación
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("laboratorio")}
                >
                  <div className="flex items-center gap-1">
                    Laboratorio
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("stock")}
                >
                  <div className="flex items-center gap-1">
                    Stock
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("expiracion")}
                >
                  <div className="flex items-center gap-1">
                    Expiración
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton columns={7} />
              ) : medicamentos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12">
                    <EmptyState
                      icon={Search}
                      title={search ? "Sin resultados" : "No hay medicamentos"}
                      description={
                        search
                          ? `No encontramos medicamentos que coincidan con "${search}"`
                          : "Aún no has agregado medicamentos al inventario."
                      }
                      action={
                        !search && (
                          <Button
                            size="sm"
                            onClick={() => setCreateOpen(true)}
                          >
                            <Plus className="mr-1.5 h-4 w-4" />
                            Agregar Medicamento
                          </Button>
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                medicamentos.map((m) => (
                  <TableRow
                    key={m.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/medicamentos/${m.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                          <Pill className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{m.nombre}</p>
                          <p className="text-xs text-muted-foreground">
                            {m.laboratorio}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.presentacion}
                    </TableCell>
                    <TableCell className="text-sm">{m.laboratorio}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            m.stock <= m.stockMinimo
                              ? "text-destructive"
                              : ""
                          }`}
                        >
                          {m.stock} und.
                        </span>
                        {m.stock <= m.stockMinimo && (
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.expiracion ? formatMesExpiracion(m.expiracion) : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Circle
                          className={`h-2 w-2 fill-current ${
                            m.activo ? "text-emerald-500" : "text-muted-foreground/40"
                          }`}
                        />
                        <span
                          className={`text-sm ${
                            m.activo
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {m.activo ? "Activo" : "Inactivo"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/medicamentos/${m.id}`)
                        }}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls
            page={page}
            totalPages={meta?.totalPages ?? 1}
            total={meta?.total ?? 0}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <StockConsolidated />
      <StockTransferDialog open={transferOpen} onOpenChange={setTransferOpen} />
    </PageContainer>
  )
}
