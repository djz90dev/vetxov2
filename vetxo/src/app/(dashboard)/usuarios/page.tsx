"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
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
  Shield,
  Stethoscope,
  ChevronRight,
  Circle,
  ArrowUpDown,
} from "lucide-react"
import { useUsers } from "@/hooks/queries/use-users"
import { useSortable } from "@/hooks/use-sortable"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { PaginationControls } from "@/components/ui/pagination-controls"
import { imageUrl } from "@/lib/image-url"
import { PageContainer } from "@/components/layout/page-container"

const getInitials = (name: string) => {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase()
}

const RoleIcon = ({ role }: { role: string }) => {
  if (role === "ADMIN") return <Shield className="h-4 w-4 text-chart-4" />
  return <Stethoscope className="h-4 w-4 text-primary" />
}

const roleLabels: Record<string, string> = {
  OWNER: "Dueño",
  ADMIN: "Administrador",
  VETERINARIO: "Veterinario",
}

export default function UsuariosPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [page, setPage] = useState(1)

  const { data, isLoading } = useUsers({
    page,
    limit: 10,
    search: search || undefined,
    rol: roleFilter || undefined,
  })

  const usuariosRaw = data?.data?.data ?? []
  const meta = data?.data?.meta

  const { sortedData: usuarios, toggleSort } = useSortable(usuariosRaw)

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        {/* <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Usuarios
          </h2>
          <p className="text-xl text-muted-foreground">
            Gestiona los usuarios del sistema
          </p>
        </div> */}
        <Button onClick={() => router.push("/usuarios/nuevo")}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Usuario
        </Button>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar usuario..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            <Select
              value={roleFilter}
              onValueChange={(v) => {
                if (v) setRoleFilter(v === "all" ? "" : v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="VETERINARIO">Veterinario</SelectItem>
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
                    Usuario
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("rol")}
                >
                  <div className="flex items-center gap-1">
                    Rol
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => toggleSort("email")}
                >
                  <div className="flex items-center gap-1">
                    Email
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
                <TableSkeleton columns={6} />
              ) : usuarios.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12">
                    <EmptyState
                      icon={Search}
                      title={search ? "Sin resultados" : "No hay usuarios"}
                      description={
                        search
                          ? `No encontramos usuarios que coincidan con "${search}"`
                          : "Aún no hay usuarios registrados en el sistema."
                      }
                      action={
                        !search && (
                          <Button
                            size="sm"
                            onClick={() => router.push("/usuarios/nuevo")}
                          >
                            <Plus className="mr-1.5 h-4 w-4" />
                            Nuevo Usuario
                          </Button>
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                usuarios.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border border-border">
                          <AvatarImage src={imageUrl(u.avatar)} alt={u.nombre} />
                          <AvatarFallback
                            className={`text-xs font-medium ${
                              u.rol === "ADMIN"
                                ? "bg-chart-4/10 text-chart-4"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            {getInitials(u.nombre)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{u.nombre}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <RoleIcon role={u.rol} />
                        <span className="text-sm">
                          {roleLabels[u.rol] ?? u.rol}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {u.email}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {u.telefono ?? "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Circle
                          className={`h-2 w-2 fill-current ${
                            u.activo ? "text-emerald-500" : "text-muted-foreground/40"
                          }`}
                        />
                        <span
                          className={`text-sm ${
                            u.activo
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {u.activo ? "Activo" : "Inactivo"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => router.push(`/usuarios/${u.id}`)}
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
