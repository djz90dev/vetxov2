"use client"

import { AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="size-7 text-destructive" />
      </div>
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Algo salió mal
        </h1>
        <p className="mx-auto max-w-md text-muted-foreground">
          Ocurrió un error inesperado. Por favor intenta de nuevo o contacta a soporte si el problema persiste.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground/60">
            Código: {error.digest}
          </p>
        )}
      </div>
      <Button onClick={reset}>
        <RefreshCw />
        Intentar de nuevo
      </Button>
    </div>
  )
}
