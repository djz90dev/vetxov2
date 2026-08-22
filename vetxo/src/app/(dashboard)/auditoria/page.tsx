"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, ArrowUpDown, Shield, User, Syringe, Calendar, FileText, Pill, Plus } from "lucide-react"
import { useAuditLogs } from "@/hooks/queries/use-audit-logs"
import { useSortable } from "@/hooks/use-sortable"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import { PageContainer } from "@/components/layout/page-container"

const accionLabels: Record<string, string> = {
  CREATE: "Creación",
  UPDATE: "Edición",
  DELETE: "Eliminación",
}

const accionColors: Record<string, string> = {
  CREATE: "text-emerald-600 dark:text-emerald-400",
  UPDATE: "text-amber-600 dark:text-amber-400",
  DELETE: "text-red-600 dark:text-red-400",
}

const entidadLabels: Record<string, string> = {
  paciente: "Paciente",
  usuario: "Usuario",
  cita: "Cita",
  medicamento: "Medicamento",
  visita: "Visita",
  tratamiento: "Tratamiento",
  prescripcion: "Prescripción",
}

function AccionBadge({ accion }: { accion: string }) {
  return (
    <span className={`text-sm font-medium ${accionColors[accion] ?? ""}`}>
      {accionLabels[accion] ?? accion}
    </span>
  )
}

function EntidadIcon({ entidad }: { entidad: string }) {
  const className = "h-4 w-4 text-muted-foreground"
  switch (entidad) {
    case "paciente": return <User className={className} />
    case "usuario": return <Shield className={className} />
    case "cita": return <Calendar className={className} />
    case "medicamento": return <Pill className={className} />
    case "visita": return <Syringe className={className} />
    case "tratamiento": return <FileText className={className} />
    case "prescripcion": return <FileText className={className} />
    default: return <Plus className={className} />
  }
}

export default function AuditoriaPage() {
  const [page, setPage] = useState(1)
  const [entidadFilter, setEntidadFilter] = useState("")
  const [accionFilter, setAccionFilter] = useState("")

  const { data, isLoading } = useAuditLogs({
    page,
    limit: 20,
    entidad: entidadFilter || undefined,
    accion: accionFilter || undefined,
  })

  const logsRaw = data?.data?.data ?? []
  const meta = data?.data?.meta

  const { sortedData: logs, toggleSort } = useSortable(logsRaw)

  return (
    <PageContainer className="space-y-6">
      {/* <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Auditoría
          </h2>
          <p className="text-xl text-muted-foreground">
            Registro de actividades del sistema
          </p>
        </div>
      </div> */}

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Entidad</Label>
                <Select
                  value={entidadFilter}
                  onValueChange={(v) => {
                    if (v) setEntidadFilter(v === "all" ? "" : v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {Object.entries(entidadLabels).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Acción</Label>
                <Select
                  value={accionFilter}
                  onValueChange={(v) => {
                    if (v) setAccionFilter(v === "all" ? "" : v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {Object.entries(accionLabels).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("createdAt")}
                >
                  <div className="flex items-center gap-1">
                    Fecha
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("usuarioNombre")}
                >
                  <div className="flex items-center gap-1">
                    Usuario
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("accion")}
                >
                  <div className="flex items-center gap-1">
                    Acción
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("entidad")}
                >
                  <div className="flex items-center gap-1">
                    Entidad
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead>Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeleton columns={5} />
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12">
                    <EmptyState
                      icon={Search}
                      title="Sin registros"
                      description="No hay actividades registradas aún."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-sm">{l.usuarioNombre}</TableCell>
                    <TableCell>
                      <AccionBadge accion={l.accion} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <EntidadIcon entidad={l.entidad} />
                        <span className="text-sm">{entidadLabels[l.entidad] ?? l.entidad}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate">
                      {l.entidadNombre ?? l.entidadId}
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
    </PageContainer>
  )
}
