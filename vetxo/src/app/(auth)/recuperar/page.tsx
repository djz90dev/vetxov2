"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { Syringe, ArrowLeft, MailCheck, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { authService } from "@/services/auth.service"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit() {
    if (!email.trim()) {
      toast.error("Ingresa tu correo electrónico")
      return
    }
    setLoading(true)
    try {
      await authService.forgotPassword(email.trim())
      setSent(true)
      toast.success("Revisa tu correo para restablecer tu contraseña")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Error al enviar el enlace. Verifica el correo."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 grid lg:grid-cols-2">
      <div className="relative hidden h-full flex-col bg-primary/5 p-10 text-primary-foreground lg:flex dark:border-r">
        <div className="absolute inset-0 bg-primary/5" />
        <div className="relative z-20 flex items-center gap-2 text-lg font-medium text-foreground">
          <img src="/images/vetxo_new.png" alt="Vetxo" className="h-8 w-auto object-contain dark:hidden" />
          <img src="/images/vetxo_new_white.png" alt="Vetxo" className="hidden h-8 w-auto object-contain dark:block" />
        </div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg text-foreground/80">
              &ldquo;No te preocupes, recuperar tu acceso es rápido y seguro.&rdquo;
            </p>
            <footer className="text-sm text-muted-foreground">
              Seguridad ante todo
            </footer>
          </blockquote>
        </div>
        <div className="relative z-20 mt-auto">
          <div className="grid grid-cols-3 gap-4 opacity-20">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="aspect-square rounded-2xl bg-primary/20" />
            ))}
          </div>
        </div>
      </div>

      <div className="flex min-h-screen items-center justify-center p-8">
        <Card className="mx-auto w-full max-w-sm">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <MailCheck className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl font-heading">Recuperar Contraseña</CardTitle>
            <CardDescription>
              {sent
                ? "Te hemos enviado un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada."
                : "Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña"}
            </CardDescription>
          </CardHeader>
          {!sent && (
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input id="email" type="email" placeholder="correo@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <Button onClick={handleSubmit} disabled={loading} className="w-full">
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Enviar Enlace
              </Button>
            </CardContent>
          )}
          <CardFooter className="flex-col gap-4">
            {sent && (
              <Button variant="outline" className="w-full" onClick={() => { setSent(false); setEmail("") }}>
                Enviar otro enlace
              </Button>
            )}
            <p className="text-sm text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">
                Volver a Iniciar Sesión
              </Link>
            </p>
            <Link
              href="/login"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Ir al inicio
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
