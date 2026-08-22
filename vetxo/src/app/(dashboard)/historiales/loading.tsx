import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableHeader, TableHead, TableRow, TableBody } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { TableSkeleton } from "@/components/ui/table-skeleton"

export default function HistorialesLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-1 h-4 w-56" />
      </div>

      <Skeleton className="h-10 w-72 rounded-md" />

      <Card className="border-border/50">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {["Paciente", "Especie", "Dueño", "Visitas", "Última Visita", ""].map((_, i) => (
                  <TableHead key={i}>
                    <Skeleton className="h-4 w-20" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableSkeleton columns={6} rows={8} />
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
