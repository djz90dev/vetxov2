"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Syringe, ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuthStore } from "@/stores/auth-store"

export default function RegisterPage() {
  const router = useRouter()
  const register = useAuthStore((s) => s.register)
  const isLoading = useAuthStore((s) => s.isLoading)
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)
  const [nombre, setNombre] = useState("")
  const [apellido, setApellido] = useState("")
  const [clinica, setClinica] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [validationError, setValidationError] = useState("")
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    const stored = localStorage.getItem("vetxo-auth")
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (parsed.user) router.replace("/dashboard")
      } catch {}
    }
  }, [router])

  useEffect(() => {
    if (user) router.replace("/dashboard")
  }, [user, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError("")

    if (password !== confirmPassword) {
      setValidationError("Las contraseñas no coinciden")
      return
    }
    if (password.length < 8) {
      setValidationError("La contraseña debe tener al menos 8 caracteres")
      return
    }
    if (!/[A-Z]/.test(password)) {
      setValidationError("La contraseña debe tener al menos una mayúscula")
      return
    }
    if (!/[0-9]/.test(password)) {
      setValidationError("La contraseña debe tener al menos un número")
      return
    }
    if (!/[^a-zA-Z0-9]/.test(password)) {
      setValidationError("La contraseña debe tener al menos un símbolo especial")
      return
    }

    try {
      await register({ email, password, nombre, apellido, clinica })
      router.push("/dashboard")
    } catch {
      // error managed by store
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
              &ldquo;Únete a la red de clínicas veterinarias más confiable.&rdquo;
            </p>
            <footer className="text-sm text-muted-foreground">
              Gestión simple, cuidado excepcional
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
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <Syringe className="h-6 w-6 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-heading">Crear Cuenta</CardTitle>
            <CardDescription>
              Registra tu clínica veterinaria en Vetxo
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre</Label>
                  <Input
                    id="nombre"
                    placeholder="Carlos"
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value)
                      if (error) clearError()
                    }}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido">Apellido</Label>
                  <Input
                    id="apellido"
                    placeholder="Mendoza"
                    value={apellido}
                    onChange={(e) => {
                      setApellido(e.target.value)
                      if (error) clearError()
                    }}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinica">Nombre de la clínica</Label>
                <Input
                  id="clinica"
                  placeholder="Vetxo Centro"
                  value={clinica}
                  onChange={(e) => {
                    setClinica(e.target.value)
                    if (error) clearError()
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (error) clearError()
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Mín. 8 caracteres, mayúscula, número y símbolo"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setValidationError("")
                    if (error) clearError()
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Repite la contraseña"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setValidationError("")
                    if (error) clearError()
                  }}
                  required
                />
              </div>
              {(error || validationError) && (
                <p className="text-sm text-destructive">
                  {validationError || error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creando cuenta...
                  </>
                ) : (
                  "Crear Cuenta"
                )}
              </Button>
            </CardContent>
          </form>
          <CardFooter className="flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              ¿Ya tienes cuenta?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Iniciar Sesión
              </Link>
            </p>
            <Link
              href="/login"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Volver al inicio
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
