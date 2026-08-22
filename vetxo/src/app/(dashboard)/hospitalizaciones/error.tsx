"use client"

import { Button } from "@/components/ui/button"
import { Bed, AlertTriangle } from "lucide-react"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-muted-foreground">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-7 w-7 text-destructive" />
      </div>
      <div className="text-center">
        <p className="text-lg font-medium">Error al cargar hospitalizaciones</p>
        <p className="text-sm text-muted-foreground">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={reset}>
        Reintentar
      </Button>
    </div>
  )
}
