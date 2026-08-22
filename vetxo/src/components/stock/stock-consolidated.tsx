"use client"
import { Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { useStockConsolidado } from "@/hooks/queries/use-stock"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import type { Sede } from "@/types/api"

interface ConsolidadoResponse {
  sedes: { id: string; nombre: string }[]
  medicamentos: {
    medicamentoId: string
    nombre: string
    presentacion: string
    stockPorSede: { sedeId: string; cantidad: number; stockMinimo: number }[]
  }[]
}

export function StockConsolidated() {
  const { canAccess } = usePlanFeatures()
  const { data: consolidado, isLoading } = useStockConsolidado()

  if (!canAccess("multiSede")) return null

  if (isLoading) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mx-auto" />
        </CardContent>
      </Card>
    )
  }

  const res = consolidado as ConsolidadoResponse | undefined
  if (!res?.medicamentos?.length) return null

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-sm font-heading">Stock por Sede</CardTitle>
        <CardDescription>Vista consolidada del inventario en todas las sedes</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicamento</TableHead>
                {res.sedes.map(s => (
                  <TableHead key={s.id} className="text-right">{s.nombre}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {res.medicamentos.map((item) => (
                <TableRow key={item.medicamentoId}>
                  <TableCell className="font-medium">{item.nombre ?? "—"}</TableCell>
                  {res.sedes.map(s => {
                    const stockItem = item.stockPorSede?.find((ss) => ss.sedeId === s.id)
                    const qty = stockItem?.cantidad ?? 0
                    const min = stockItem?.stockMinimo ?? 0
                    return (
                      <TableCell key={s.id} className="text-right">
                        <span className={qty <= min && min > 0 ? "text-rose-600 font-medium" : ""}>
                          {qty}
                        </span>
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
