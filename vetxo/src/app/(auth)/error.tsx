"use client"

import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="size-7 text-destructive" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">
              Error de autenticación
            </h1>
            <p className="text-sm text-muted-foreground">
              {error.message || "Ocurrió un error inesperado. Por favor intenta de nuevo."}
            </p>
            {error.digest && (
              <p className="text-xs text-muted-foreground/60">
                Código: {error.digest}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Button onClick={reset}>
              <RefreshCw />
              Intentar de nuevo
            </Button>
            <Link href="/login" className={buttonVariants({ variant: "link" })}>
              <ArrowLeft />
              Volver al inicio de sesión
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
