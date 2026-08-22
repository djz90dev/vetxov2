"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Save, Loader2, Shield, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useCreateUser } from "@/hooks/queries/use-users"
import { PageContainer } from "@/components/layout/page-container"

export default function NuevoUsuarioPage() {
  const router = useRouter()
  const createMutation = useCreateUser()

  const [nombre, setNombre] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rol, setRol] = useState<"ADMIN" | "VETERINARIO" | "">("")
  const [telefono, setTelefono] = useState("")
  const [colegiatura, setColegiatura] = useState("")
  const [validationError, setValidationError] = useState("")

  function handleSave() {
    setValidationError("")
    if (!nombre.trim()) { setValidationError("El nombre es obligatorio"); return }
    if (!email.trim()) { setValidationError("El email es obligatorio"); return }
    if (!password.trim()) { setValidationError("La contraseña es obligatoria"); return }
    if (!rol) { setValidationError("El rol es obligatorio"); return }

    createMutation.mutate(
      {
        nombre: nombre.trim(),
        email: email.trim(),
        password: password,
        rol,
        telefono: telefono.trim() || undefined,
        colegiatura: colegiatura.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Usuario creado correctamente")
          router.push("/usuarios")
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear usuario")),
      }
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/usuarios")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">Nuevo Usuario</h2>
            <p className="text-sm text-muted-foreground">
              Registra un nuevo usuario en el sistema
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {validationError && (
            <p className="text-sm text-destructive">{validationError}</p>
          )}
          <Button onClick={handleSave} disabled={createMutation.isPending}>
            {createMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar
          </Button>
        </div>
      </div>

      <Card className="border-border/50 max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg font-heading">Información del Usuario</CardTitle>
          <CardDescription>Datos de acceso y rol del nuevo usuario</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre *</Label>
              <Input id="nombre" placeholder="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" placeholder="usuario@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña *</Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rol">Rol *</Label>
              <Select value={rol} onValueChange={(v) => setRol(v as "ADMIN" | "VETERINARIO")}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">
                    <div className="flex items-center gap-2">
                      <Shield className="h-3.5 w-3.5 text-chart-4" />
                      Administrador
                    </div>
                  </SelectItem>
                  <SelectItem value="VETERINARIO">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-3.5 w-3.5 text-primary" />
                      Veterinario
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="telefono">Teléfono</Label>
              <Input id="telefono" type="tel" placeholder="+51 999 888 777" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="colegiatura">Colegiatura / CMPV</Label>
              <Input id="colegiatura" placeholder="CMPV 12345" value={colegiatura} onChange={(e) => setColegiatura(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
