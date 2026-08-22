"use client"

import { useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ArrowLeft, Save, Loader2, Sparkles, ChevronsUpDown, X, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { useCreatePatient, usePatientOwners } from "@/hooks/queries/use-patients"
import { type OwnerInfo } from "@/services/patients.service"
import { PageContainer } from "@/components/layout/page-container"

export default function NuevoPacientePage() {
  const router = useRouter()
  const createMutation = useCreatePatient()
  const { data: ownersRes, isLoading: ownersLoading } = usePatientOwners()
  const owners = ownersRes?.data ?? []
  const [nombre, setNombre] = useState("")
  const [especie, setEspecie] = useState<"perro" | "gato" | "">("")
  const [raza, setRaza] = useState("")
  const [sexo, setSexo] = useState<"macho" | "hembra" | "">("")
  const [fechaNacimiento, setFechaNacimiento] = useState("")
  const [peso, setPeso] = useState("")
  const [color, setColor] = useState("")
  const [esterilizado, setEsterilizado] = useState(false)
  const [dueno, setDueno] = useState("")
  const [identificacion, setIdentificacion] = useState("")
  const [telefono, setTelefono] = useState("")
  const [email, setEmail] = useState("")
  const [direccion, setDireccion] = useState("")
  const [selectedOwner, setSelectedOwner] = useState<OwnerInfo | null>(null)
  const [ownerOpen, setOwnerOpen] = useState(false)
  const [validationError, setValidationError] = useState("")
  const [limitOpen, setLimitOpen] = useState(false)
  const [limitMessage, setLimitMessage] = useState("")

  function applyOwner(owner: OwnerInfo) {
    setSelectedOwner(owner)
    setDueno(owner.dueno ?? "")
    setIdentificacion(owner.identificacion ?? "")
    setTelefono(owner.telefono ?? "")
    setEmail(owner.email ?? "")
    setDireccion(owner.direccion ?? "")
    setOwnerOpen(false)
  }

  function clearOwner() {
    setSelectedOwner(null)
    setDueno("")
    setIdentificacion("")
    setTelefono("")
    setEmail("")
    setDireccion("")
  }

  function handleSave() {
    setValidationError("")
    if (!nombre.trim()) { setValidationError("El nombre del paciente es obligatorio"); return }
    if (!especie) { setValidationError("La especie es obligatoria"); return }
    if (!dueno.trim()) { setValidationError("El nombre del dueño es obligatorio"); return }

    createMutation.mutate(
      {
        nombre: nombre.trim(),
        especie,
        raza: raza.trim(),
        sexo: sexo || undefined,
        fechaNacimiento: fechaNacimiento || undefined,
        peso: peso ? Number(peso) : undefined,
        color: color.trim() || undefined,
        esterilizado,
        dueno: dueno.trim(),
        identificacion: identificacion.trim() || undefined,
        telefono: telefono.trim() || undefined,
        email: email.trim() || undefined,
        direccion: direccion.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Paciente registrado correctamente")
          router.push("/pacientes")
        },
        onError: (err) => {
          const message = getApiErrorMessage(err, "Error al registrar paciente")
          if (/límite\s+de\s+\d+\s+pacientes/i.test(message)) {
            setLimitMessage(message)
            setLimitOpen(true)
            return
          }
          toast.error(message)
        },
      }
    )
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/pacientes")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">Nuevo Paciente</h2>
            <p className="text-sm text-muted-foreground">
              Registra un nuevo paciente en el sistema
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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/50 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Información del Paciente</CardTitle>
            <CardDescription>Datos básicos de la mascota</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre *</Label>
                <Input id="nombre" placeholder="Nombre de la mascota" value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="especie">Especie *</Label>
                <Select value={especie} onValueChange={(v) => setEspecie(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="perro">Perro</SelectItem>
                    <SelectItem value="gato">Gato</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="raza">Raza</Label>
                <Input id="raza" placeholder="Ej: Labrador" value={raza} onChange={(e) => setRaza(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sexo">Sexo</Label>
                <Select value={sexo} onValueChange={(v) => setSexo(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="macho">Macho</SelectItem>
                    <SelectItem value="hembra">Hembra</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fecha-nacimiento">Fecha de Nacimiento</Label>
                <Input id="fecha-nacimiento" type="date" value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="peso">Peso (kg)</Label>
                <Input id="peso" type="number" step="0.1" placeholder="0.0" value={peso} onChange={(e) => setPeso(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <Input id="color" placeholder="Ej: Marrón" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                id="esterilizado"
                type="checkbox"
                checked={esterilizado}
                onChange={(e) => setEsterilizado(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <Label htmlFor="esterilizado" className="text-sm cursor-pointer">Esterilizado / Castrado</Label>
            </div>

          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Datos del Dueño</CardTitle>
            <CardDescription>Información de contacto</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Dueño existente</Label>
              <Popover open={ownerOpen} onOpenChange={setOwnerOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={ownerOpen}
                      className="w-full justify-between font-normal"
                      disabled={ownersLoading}
                    >
                      {selectedOwner ? (
                        <span className="flex items-center gap-2 truncate">
                          <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{selectedOwner.dueno}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {ownersLoading ? "Cargando dueños…" : "Selecciona un dueño para pre-llenar"}
                        </span>
                      )}
                      <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  }
                />
                <PopoverContent className="w-[var(--anchor-width)] p-0">
                  <Command>
                    <CommandInput placeholder="Buscar dueño por nombre…" />
                    <CommandList>
                      <CommandEmpty>No se encontró ningún dueño.</CommandEmpty>
                      <CommandGroup>
                        {owners.map((owner) => (
                          <CommandItem
                            key={owner.dueno}
                            value={owner.dueno}
                            data-checked={selectedOwner?.dueno === owner.dueno ? "true" : undefined}
                            onSelect={() => applyOwner(owner)}
                          >
                            <span className="flex min-w-0 flex-col">
                              <span className="truncate">{owner.dueno}</span>
                              {owner.identificacion ? (
                                <span className="truncate text-xs text-muted-foreground">{owner.identificacion}</span>
                              ) : owner.telefono ? (
                                <span className="truncate text-xs text-muted-foreground">{owner.telefono}</span>
                              ) : null}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {selectedOwner ? (
                <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
                  <p className="text-xs text-muted-foreground">
                    Datos preseleccionados de <span className="font-medium text-foreground">{selectedOwner.dueno}</span>
                  </p>
                  <Button type="button" variant="ghost" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={clearOwner}>
                    <X className="h-3 w-3" />
                    Limpiar
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueno">Nombre del Dueño *</Label>
              <Input id="dueno" placeholder="Nombre completo" value={dueno} onChange={(e) => setDueno(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="identificacion">Cédula / RIF</Label>
              <Input id="identificacion" placeholder="V-12345678" value={identificacion} onChange={(e) => setIdentificacion(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefono">Teléfono *</Label>
              <Input id="telefono" type="tel" placeholder="+51 999 888 777" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input id="email" type="email" placeholder="dueno@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="direccion">Dirección</Label>
              <Textarea id="direccion" placeholder="Dirección completa" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={limitOpen} onOpenChange={setLimitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Límite de pacientes alcanzado
            </DialogTitle>
            <DialogDescription>
              {limitMessage || "Has alcanzado el límite de pacientes de tu plan actual."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => setLimitOpen(false)}>
              Entendido
            </Button>
            <Button onClick={() => router.push("/configuraciones#planes")}>
              <Sparkles className="mr-2 h-4 w-4" />
              Ver planes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
