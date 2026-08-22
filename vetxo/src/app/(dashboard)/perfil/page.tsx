"use client"

import { useState, useEffect, useRef } from "react"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Camera, Stethoscope, Save, Loader2 } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { useUpdateProfile } from "@/hooks/queries/use-users"
import { uploadService } from "@/services/upload.service"
import { imageUrl } from "@/lib/image-url"
import { PageContainer } from "@/components/layout/page-container"

const roleLabels: Record<string, string> = {
  OWNER: "Dueño",
  ADMIN: "Administrador",
  VETERINARIO: "Veterinario",
}

export default function PerfilPage() {
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const updateMutation = useUpdateProfile()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [nombre, setNombre] = useState("")
  const [telefono, setTelefono] = useState("")
  const [avatarPreview, setAvatarPreview] = useState("")
  const [avatarFile, setAvatarFile] = useState<File | null>(null)

  useEffect(() => {
    if (user) {
      setNombre(user.nombre)
      setTelefono(user.telefono ?? "")
    }
  }, [user])

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onload = () => setAvatarPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    if (!user) return
    const data: Record<string, string> = {}
    if (nombre.trim() !== user.nombre) data.nombre = nombre.trim()
    if (telefono.trim() !== (user.telefono ?? "")) data.telefono = telefono.trim()

    if (Object.keys(data).length === 0 && !avatarFile) {
      toast.info("No hay cambios que guardar")
      return
    }

    try {
      if (avatarFile) {
        const uploadRes = await uploadService.avatar(avatarFile)
        data.avatar = uploadRes.data.url
      }

      if (Object.keys(data).length > 0) {
        const res = await updateMutation.mutateAsync(data)
        updateUser(res.data)
      }

      setAvatarFile(null)
      setAvatarPreview("")
      toast.success("Perfil actualizado")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Error al actualizar perfil"))
    }
  }

  if (!user) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <PageContainer className="space-y-6 max-w-4xl">
      {/* <div>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">Mi Perfil</h2>
        <p className="text-sm text-muted-foreground">
          Información personal y estadísticas
        </p>
      </div> */}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/50 lg:col-span-1">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-4">
                <Avatar className="h-24 w-24 border-2 border-border">
                  <AvatarImage
                    src={avatarPreview || imageUrl(user.avatar)}
                    alt={user.nombre}
                  />
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">
                    {user.nombre.split(" ").map(n => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full shadow-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="h-4 w-4" />
                </Button>
              </div>
              <h3 className="font-heading text-lg font-semibold">{user.nombre}</h3>
              <div className="mt-1 flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-primary" />
                <span className="text-sm text-muted-foreground">{roleLabels[user.rol] ?? user.rol}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>

              <Separator className="my-4" />

              <div className="w-full space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Teléfono</span>
                  <span className="font-medium">{user.telefono ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Miembro desde</span>
                  <span className="font-medium">{user.createdAt ? new Date(user.createdAt).toLocaleDateString("es") : "—"}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg font-heading">Editar Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="nombre" className="text-sm font-medium">Nombre</label>
                  <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label htmlFor="telefono" className="text-sm font-medium">Teléfono</label>
                  <Input id="telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
                </div>
              </div>
              {avatarFile && (
                <p className="text-xs text-muted-foreground">
                  Nueva imagen seleccionada — guarda los cambios para aplicarla
                </p>
              )}
              <div className="pt-2">
                <Button onClick={handleSave} disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Guardar Cambios
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
