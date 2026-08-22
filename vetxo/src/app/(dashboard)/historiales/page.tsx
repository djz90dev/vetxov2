"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { imageUrl } from "@/lib/image-url"
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  FileText,
  Search,
  Eye,
  Plus,
  Loader2,
} from "lucide-react"
import { useHistoriales, useCreateHistorial } from "@/hooks/queries/use-medical-records"
import { usePatients } from "@/hooks/queries/use-patients"
import { PageContainer } from "@/components/layout/page-container"

export default function HistorialesPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)

  const { data, isLoading } = useHistoriales({
    page,
    limit: 10,
    search: search || undefined,
  })
  const createHistorial = useCreateHistorial()
  const { data: patientsRes } = usePatients({ limit: 200, activo: "true" })

  const historiales = data?.data?.data ?? []
  const meta = data?.data?.meta
  const patients = patientsRes?.data?.data ?? []
  const patientsWithoutHistorial = patients.filter(
    (p) => !p._count?.historiales || p._count.historiales === 0,
  )

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        {/* <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            Historiales
          </h2>
          <p className="text-xl text-muted-foreground">
            Gestiona los historiales clínicos de los pacientes
          </p>
        </div> */}
        {/* TODO: Re-enable when manual historial creation is needed
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Historial
          </DialogTrigger>
          ...
        </Dialog>
        */}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar paciente..."
          className="pl-9"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Especie</TableHead>
                <TableHead>Dueño</TableHead>
                <TableHead>Visitas</TableHead>
                <TableHead>Última Visita</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : historiales.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-8 text-sm text-muted-foreground"
                  >
                    No se encontraron historiales
                  </TableCell>
                </TableRow>
              ) : (
                historiales.map((h) => {
                  const visitasCount = h._count?.visitas ?? 0
                  return (
                    <TableRow key={h.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 border border-border">
                            {h.paciente?.foto ? (
                              <AvatarImage src={imageUrl(h.paciente.foto)} alt={h.pacienteNombre ?? "Paciente"} />
                            ) : null}
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {h.pacienteNombre?.[0] ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <Link
                              href={`/historiales/${h.id}`}
                              className="font-medium hover:text-primary transition-colors"
                            >
                              {h.pacienteNombre ?? "—"}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              ID: {h.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {h.especie === "perro"
                            ? "Perro"
                            : h.especie === "gato"
                              ? "Gato"
                              : h.especie || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {h.paciente?.dueno ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                          {visitasCount} visita{visitasCount !== 1 ? "s" : ""}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {h.visitas?.[0]?.fecha
                          ? new Date(h.visitas[0].fecha).toLocaleDateString("es")
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            router.push(`/historiales/${h.id}`)
                          }
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 text-sm text-muted-foreground">
              <span>
                Página {meta.page} de {meta.totalPages} ({meta.total}{" "}
                registros)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
