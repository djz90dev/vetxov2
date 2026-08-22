"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Plus,
  Search,
  Dog,
  Cat,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react"
import { usePatients } from "@/hooks/queries/use-patients"
import { useSortable } from "@/hooks/use-sortable"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import { imageUrl } from "@/lib/image-url"
import { PageContainer } from "@/components/layout/page-container"

export default function PacientesPage() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [speciesFilter, setSpeciesFilter] = useState("")
  const [activoFilter, setActivoFilter] = useState("true")

  const { data, isLoading } = usePatients({
    page,
    limit: 10,
    search: search || undefined,
    especie: speciesFilter || undefined,
    activo: activoFilter || undefined,
  })

  const pacientesRaw = data?.data?.data ?? []
  const meta = data?.data?.meta

  const { sortedData: pacientes, sort, toggleSort } = useSortable(pacientesRaw)

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        {/* <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Pacientes
          </h2>
          <p className="text-xl text-muted-foreground">
            Gestiona los pacientes registrados en la clínica
          </p>
        </div> */}
        <Button onClick={() => router.push("/pacientes/nuevo")}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Paciente
        </Button>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar paciente o dueño..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            <Select
              value={speciesFilter}
              onValueChange={(v) => {
                setSpeciesFilter(v === "all" || !v ? "" : v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Especie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="perro">Perros</SelectItem>
                <SelectItem value="gato">Gatos</SelectItem>
              </SelectContent>
            </Select>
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
                  className="w-[250px] cursor-pointer select-none"
                  onClick={() => toggleSort("nombre")}
                >
                  <div className="flex items-center gap-1">
                    Paciente
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("especie")}
                >
                  <div className="flex items-center gap-1">
                    Especie
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("raza")}
                >
                  <div className="flex items-center gap-1">
                    Raza
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("dueno")}
                >
                  <div className="flex items-center gap-1">
                    Dueño
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("telefono")}
                >
                  <div className="flex items-center gap-1">
                    Teléfono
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
              ) : pacientes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12">
                    <EmptyState
                      icon={Search}
                      title={search ? "Sin resultados" : "No hay pacientes"}
                      description={
                        search
                          ? `No encontramos pacientes que coincidan con "${search}"`
                          : "Aún no has registrado ningún paciente en la clínica."
                      }
                      action={
                        !search && (
                          <Button
                            size="sm"
                            onClick={() =>
                              router.push("/pacientes/nuevo")
                            }
                          >
                            <Plus className="mr-1.5 h-4 w-4" />
                            Registrar Paciente
                          </Button>
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                pacientes.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border border-border">
                          <AvatarImage src={imageUrl(p.foto)} alt={p.nombre} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {p.nombre[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <Link
                            href={`/pacientes/${p.id}`}
                            className="font-medium hover:text-primary transition-colors"
                          >
                            {p.nombre}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            ID: {p.id.slice(0, 8)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {p.especie === "perro" ? (
                          <Dog className="h-4 w-4 text-primary" />
                        ) : (
                          <Cat className="h-4 w-4 text-primary" />
                        )}
                        <span className="text-sm">
                          {p.especie === "perro" ? "Perro" : "Gato"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.raza}
                    </TableCell>
                    <TableCell className="text-sm">{p.dueno}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.telefono}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          p.activo
                            ? "border-primary/20 bg-primary/10 text-primary"
                            : "border-destructive/20 bg-destructive/10 text-destructive"
                        }
                      >
                        {p.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => router.push(`/pacientes/${p.id}`)}
                      >
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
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
    </PageContainer>
  )
}
