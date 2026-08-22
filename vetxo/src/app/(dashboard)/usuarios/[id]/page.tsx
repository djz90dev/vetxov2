"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Shield, Stethoscope, Pencil, Trash2, AlertTriangle, Save, X, Circle, Lock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useUser, useUpdateUser, useDeleteUser } from "@/hooks/queries/use-users"
import type { User } from "@/types/api"
import { imageUrl } from "@/lib/image-url"
import { PageContainer } from "@/components/layout/page-container"

const roleLabels: Record<string, string> = {
  OWNER: "Dueño",
  ADMIN: "Administrador",
  VETERINARIO: "Veterinario",
}

const getInitials = (name: string) => {
  return name.split(" ").map(n => n[0]).join("").toUpperCase()
}

const RoleIcon = ({ role }: { role: string }) => {
  if (role === "ADMIN") return <Shield className="h-4 w-4 text-chart-4" />
  return <Stethoscope className="h-4 w-4 text-primary" />
}

export default function UsuarioDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const { data: res, isLoading } = useUser(id)
  const user = res?.data
  const updateMutation = useUpdateUser()
  const deleteMutation = useDeleteUser()

  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [form, setForm] = useState<User | null>(null)

  function initForm(u: User) {
    setForm({ ...u })
    setEditing(true)
  }

  function handleSave() {
    if (!form) return
    const dto = {
      nombre: form.nombre,
      email: form.email,
      telefono: form.telefono,
      colegiatura: form.colegiatura,
      rol: form.rol,
      activo: form.activo,
    }
    updateMutation.mutate(
      { id, data: dto },
      {
        onSuccess: () => {
          toast.success("Usuario actualizado")
          setEditing(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar usuario")),
      },
    )
  }

  function handleDelete() {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Usuario eliminado")
        router.push("/usuarios")
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Error al eliminar usuario")),
    })
  }

  function handleChangePassword() {
    if (!newPassword.trim() || newPassword.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres")
      return
    }
    updateMutation.mutate(
      { id, data: { password: newPassword } },
      {
        onSuccess: () => {
          toast.success("Contraseña actualizada")
          setPasswordOpen(false)
          setNewPassword("")
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar contraseña")),
      },
    )
  }

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Usuario no encontrado
      </div>
    )
  }

  const p = form ?? user

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/usuarios")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-14 w-14 border-2 border-border">
            <AvatarImage src={imageUrl(user.avatar)} alt={user.nombre} />
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
              {getInitials(user.nombre)}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-2xl font-semibold">{user.nombre}</h2>
              <Badge variant="outline" className={user.activo ? "border-primary/20 bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"}>
                <Circle className={`mr-1 h-2 w-2 fill-current ${user.activo ? "text-primary" : "text-muted-foreground"}`} />
                {user.activo ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => { setEditing(false); setForm(null) }}>
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Guardar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => initForm(user)}>
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </Button>
              <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogTrigger render={<Button variant="outline" size="sm" className="text-destructive" />}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                        <AlertTriangle className="h-5 w-5 text-destructive" />
                      </div>
                      <DialogTitle>Eliminar Usuario</DialogTitle>
                    </div>
                    <DialogDescription>
                      ¿Estás seguro de que deseas eliminar a <strong>{user.nombre}</strong>? Esta acción no se puede deshacer.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                      Cancelar
                    </DialogClose>
                    <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                      {deleteMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      Eliminar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Información Personal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {editing && form ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Nombre completo</Label>
                  <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Correo electrónico</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Teléfono</Label>
                  <Input value={form.telefono ?? ""} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Colegiatura / CMPV</Label>
                  <Input value={form.colegiatura ?? ""} onChange={(e) => setForm({ ...form, colegiatura: e.target.value })} className="h-8" />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Rol</Label>
                  <Select value={form.rol} onValueChange={(v) => v && setForm({ ...form, rol: v as User["rol"] })}>
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                      <SelectItem value="ADMIN">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nombre</span>
                  <span className="font-medium">{user.nombre}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{user.email}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Teléfono</span>
                  <span className="font-medium">{user.telefono ?? "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Colegiatura / CMPV</span>
                  <span className="font-medium">{user.colegiatura ?? "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rol</span>
                  <span className="font-medium flex items-center gap-1.5">
                    <RoleIcon role={user.rol} />
                    <span>{roleLabels[user.rol] ?? user.rol}</span>
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Estado de Cuenta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {editing && form ? (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Estado</Label>
                <Select value={form.activo ? "true" : "false"} onValueChange={(v) => setForm({ ...form, activo: v === "true" })}>
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Activo</SelectItem>
                    <SelectItem value="false">Inactivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estado</span>
                  <div className="flex items-center gap-2">
                    <Circle className={`h-2 w-2 fill-current ${user.activo ? "text-primary" : "text-muted-foreground"}`} />
                    <span className={`font-medium ${user.activo ? "" : "text-muted-foreground"}`}>
                      {user.activo ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Miembro desde</span>
                  <span className="font-medium">{new Date(user.createdAt).toLocaleDateString("es")}</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Seguridad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Contraseña</span>
              <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
                <DialogTrigger render={<Button variant="link" size="sm" className="h-auto p-0" />}>
                  Cambiar contraseña
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Lock className="h-5 w-5 text-primary" />
                      </div>
                      <DialogTitle>Cambiar Contraseña</DialogTitle>
                    </div>
                    <DialogDescription>
                      Nueva contraseña para <strong>{user.nombre}</strong>
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-2">
                      <Label htmlFor="new-password">Nueva contraseña</Label>
                      <Input
                        id="new-password"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                      Cancelar
                    </DialogClose>
                    <Button onClick={handleChangePassword} disabled={updateMutation.isPending || newPassword.length < 6}>
                      {updateMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Guardar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">2FA</span>
              <Badge variant="outline" className="text-xs">No configurado</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
