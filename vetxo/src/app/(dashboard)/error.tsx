"use client"

import { AlertTriangle, RefreshCw, Home } from "lucide-react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16">
      <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="size-7 text-destructive" />
      </div>
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Algo salió mal
        </h1>
        <p className="mx-auto max-w-md text-muted-foreground">
          {error.message || "Ocurrió un error inesperado al cargar esta página."}
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground/60">
            Código: {error.digest}
          </p>
        )}
      </div>
      <div className="flex gap-3">
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          <Home />
          Ir al inicio
        </Link>
        <Button onClick={reset}>
          <RefreshCw />
          Intentar de nuevo
        </Button>
      </div>
    </div>
  )
}
