"use client"

import { useEffect, useState } from "react"
import { getApiErrorMessage } from "@/lib/error-utils"
import { imageUrl } from "@/lib/image-url"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { Sun, Moon, Monitor, Loader2, CreditCard, Syringe, CalendarCheck, MessageCircle, Check } from "lucide-react"
import { useClinicConfig, useUpdateClinicConfig, useSetupClinic, useCurrentSubscription, usePlans, useSubscriptionUsage } from "@/hooks/queries/use-clinic-config"
import { useAuthStore } from "@/stores/auth-store"
import { useModulos } from "@/hooks/queries/use-modulos"
import { bookingService } from "@/services/booking.service"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { SetupClinicResponse } from "@/services/clinic-config.service"
import { uploadService } from "@/services/upload.service"
import { TEMPLATES_POR_DEFECTO, VARIABLES_POR_TIPO } from "@/lib/whatsapp-links"
import { PageContainer } from "@/components/layout/page-container"
import { SedesManagement } from "@/components/configuraciones/sedes-management"

const weekDays = [
  { key: "lunes", label: "Lunes" },
  { key: "martes", label: "Martes" },
  { key: "miercoles", label: "Miércoles" },
  { key: "jueves", label: "Jueves" },
  { key: "viernes", label: "Viernes" },
  { key: "sabado", label: "Sábado" },
  { key: "domingo", label: "Domingo" },
]

export default function ConfiguracionesPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { data: configRes, isLoading } = useClinicConfig()
  const updateMutation = useUpdateClinicConfig()
  const setupMutation = useSetupClinic()

  const config = configRes?.data
  const currentUser = useAuthStore((s) => s.user)
  const setTokens = useAuthStore((s) => s.setTokens)
  const updateUser = useAuthStore((s) => s.updateUser)
  const isAdmin = currentUser?.rol === "ADMIN" || currentUser?.rol === "OWNER" || currentUser?.rol === "VETERINARIO"

  const [nombreClinica, setNombreClinica] = useState("")
  const [direccion, setDireccion] = useState("")
  const [telefono, setTelefono] = useState("")
  const [email, setEmail] = useState("")
  const [rif, setRif] = useState("")
  const [website, setWebsite] = useState("")
  const [logoUrl, setLogoUrl] = useState("")
  const [logoPreview, setLogoPreview] = useState("")
  const [logoUploading, setLogoUploading] = useState(false)

  const [horario, setHorario] = useState<Record<string, { inicio: string; fin: string; activo: boolean }>>({})
  const [promedioTiempo, setPromedioTiempo] = useState(30)
  const [recordatoriosWhatsapp, setRecordatoriosWhatsapp] = useState<Record<string, { activo: boolean; plantilla: string }>>({})
  const [setupNombre, setSetupNombre] = useState("")
  const [setupDireccion, setSetupDireccion] = useState("")
  const [setupTelefono, setSetupTelefono] = useState("")

  const needsSetup = currentUser && !currentUser.clinicaId

  useEffect(() => {
    if (config) {
      setNombreClinica(config.nombreClinica ?? "")
      setDireccion(config.direccion ?? "")
      setTelefono(config.telefono ?? "")
      setEmail(config.email ?? "")
      setRif(config.rif ?? "")
      setWebsite(config.website ?? "")
      setLogoUrl(config.logo ?? "")
      setHorario(config.horario ?? {})
      setPromedioTiempo(config.promedioTiempoPorPaciente ?? 30)
      setRecordatoriosWhatsapp(config.recordatoriosWhatsapp ?? {})
    }
  }, [config])

  function handleSave() {
    updateMutation.mutate(
      {
        nombreClinica,
        direccion,
        telefono,
        email,
        rif,
        website,
        logo: logoUrl,
        horario,
        promedioTiempoPorPaciente: promedioTiempo,
        recordatoriosWhatsapp,
      },
      {
        onSuccess: () => toast.success("Configuración actualizada"),
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al guardar")),
      }
    )
  }

  function handleSetup() {
    setupMutation.mutate(
      { nombreClinica: setupNombre, direccion: setupDireccion, telefono: setupTelefono },
      {
        onSuccess: (res) => {
          const data = res.data as unknown as SetupClinicResponse
          setTokens(data.accessToken, data.refreshToken)
          updateUser(data.user)

          const stored = JSON.parse(localStorage.getItem("vetxo-auth") || "{}")
          stored.accessToken = data.accessToken
          stored.refreshToken = data.refreshToken
          stored.user = data.user
          localStorage.setItem("vetxo-auth", JSON.stringify(stored))

          toast.success("Clínica creada exitosamente")
          router.refresh()
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al crear la clínica")),
      }
    )
  }

  function toggleDay(key: string) {
    setHorario((prev) => ({
      ...prev,
      [key]: {
        inicio: prev[key]?.inicio ?? "09:00",
        fin: prev[key]?.fin ?? "18:00",
        activo: !(prev[key]?.activo ?? false),
      },
    }))
  }

  function updateHour(key: string, field: "inicio" | "fin", value: string) {
    setHorario((prev) => ({
      ...prev,
      [key]: {
        inicio: prev[key]?.inicio ?? "09:00",
        fin: prev[key]?.fin ?? "18:00",
        activo: prev[key]?.activo ?? true,
        [field]: value,
      },
    }))
  }

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoPreview(URL.createObjectURL(file))
    setLogoUploading(true)
    try {
      const { data } = await uploadService.logo(file)
      setLogoUrl(data.url)
      toast.success("Logo subido correctamente")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Error al subir el logo"))
      setLogoPreview("")
    } finally {
      setLogoUploading(false)
    }
  }

  async function handleRemoveLogo() {
    setLogoPreview("")
    setLogoUrl("")
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (needsSetup) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="mx-auto w-full max-w-lg border-border/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <Syringe className="h-6 w-6 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-heading">Configura tu clínica</CardTitle>
            <CardDescription>
              Completa los datos para empezar a usar Vetxo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre de la clínica</Label>
              <Input
                placeholder="Mi Clínica Veterinaria"
                value={setupNombre}
                onChange={(e) => setSetupNombre(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Dirección</Label>
              <Input
                placeholder="Av. Principal 123"
                value={setupDireccion}
                onChange={(e) => setSetupDireccion(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input
                placeholder="+58 412 999 888 777"
                value={setupTelefono}
                onChange={(e) => setSetupTelefono(e.target.value)}
              />
            </div>
            <Button
              className="w-full mt-4"
              onClick={handleSetup}
              disabled={setupMutation.isPending}
            >
              {setupMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Crear Clínica
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <PageContainer className="space-y-6">
      {/* <div>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Configuraciones
        </h2>
        <p className="text-sm text-muted-foreground">
          Personaliza la configuración de tu clínica
        </p>
      </div> */}

      <div className="columns-1 lg:columns-2 gap-6 [&>*]:break-inside-avoid [&>*]:mb-6">
        {/* Theme */}
        <Card className="border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-primary" />
              ) : (
                <Sun className="h-4 w-4 text-primary" />
              )}
            </div>
            <div>
              <CardTitle className="text-lg font-heading">
                Apariencia
              </CardTitle>
              <CardDescription>
                Personaliza el tema del dashboard
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={theme === "light" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("light")}
              className="gap-2"
            >
              <Sun className="h-4 w-4" />
              Claro
            </Button>
            <Button
              variant={theme === "dark" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("dark")}
              className="gap-2"
            >
              <Moon className="h-4 w-4" />
              Oscuro
            </Button>
            <Button
              variant={theme === "system" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("system")}
              className="gap-2"
            >
              <Monitor className="h-4 w-4" />
              Sistema
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Booking Publico */}
      <BookingConfigCard />

      {/* Clinic Info */}
      <Card className="border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <Sun className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg font-heading">
                Información de la Clínica
              </CardTitle>
              <CardDescription>
                Datos generales que aparecerán en los reportes
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {logoPreview || logoUrl ? (
                <img
                  src={logoPreview || imageUrl(logoUrl)}
                  alt="Logo de la clínica"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Sun className="h-8 w-8 text-muted-foreground/40" />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="logo" className="sr-only">
                  Logo
                </Label>
                <Input
                  id="logo"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFile}
                  disabled={!isAdmin || logoUploading}
                  className="max-w-xs"
                />
                {logoUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {(logoPreview || logoUrl) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveLogo}
                    disabled={!isAdmin}
                  >
                    Quitar
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                El logo aparecerá en los reportes y recetas impresas.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nombre de la clínica</Label>
              <Input
                value={nombreClinica}
                onChange={(e) => setNombreClinica(e.target.value)}
                disabled={!isAdmin}
              />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                disabled={!isAdmin}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Dirección</Label>
            <Input
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              disabled={!isAdmin}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!isAdmin}
              />
            </div>
            <div className="space-y-2">
              <Label>RIF</Label>
              <Input
                value={rif}
                placeholder="J-00000000-0"
                onChange={(e) => setRif(e.target.value)}
                disabled={!isAdmin}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Sitio web</Label>
            <Input
              value={website}
              placeholder="https://..."
              onChange={(e) => setWebsite(e.target.value)}
              disabled={!isAdmin}
            />
          </div>
        </CardContent>
      </Card>

      {/* Subscription */}
      <SubscriptionCard />

      {/* Sedes Management (Enterprise only) */}
      <SedesManagement />

      {/* Horarios */}
      <Card className="border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <Sun className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg font-heading">
                Horario de Atención
              </CardTitle>
              <CardDescription>
                Configura los horarios de atención por día
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {weekDays.map((day) => (
              <div
                key={day.key}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <Switch
                    checked={horario[day.key]?.activo ?? false}
                    onCheckedChange={() => toggleDay(day.key)}
                    disabled={!isAdmin}
                  />
                  <Label className="w-24 font-medium">{day.label}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    className="w-28"
                    value={horario[day.key]?.inicio ?? "09:00"}
                    onChange={(e) =>
                      updateHour(day.key, "inicio", e.target.value)
                    }
                    disabled={!horario[day.key]?.activo || !isAdmin}
                  />
                  <span className="text-muted-foreground">a</span>
                  <Input
                    type="time"
                    className="w-28"
                    value={horario[day.key]?.fin ?? "18:00"}
                    onChange={(e) =>
                      updateHour(day.key, "fin", e.target.value)
                    }
                    disabled={!horario[day.key]?.activo || !isAdmin}
                  />
                </div>
              </div>
            ))}
          </div>

          <Separator className="my-6" />

          <div className="space-y-3">
            <Label>Tiempo promedio por paciente</Label>
            <p className="text-xs text-muted-foreground">
              Define la duración base de cada cita. Los slots en el calendario y el booking público se generarán según este intervalo.
            </p>
            <select
              value={promedioTiempo}
              onChange={(e) => setPromedioTiempo(parseInt(e.target.value))}
              disabled={!isAdmin}
              className="flex h-9 w-full max-w-[200px] rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>1 hora</option>
              <option value={85}>1h 25min</option>
              <option value={90}>1h 30min</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Templates */}
      <WhatsAppTemplatesCard
        templates={recordatoriosWhatsapp}
        onChange={setRecordatoriosWhatsapp}
        isAdmin={isAdmin}
      />
      </div>

      {isAdmin && (
        <div className="flex justify-end gap-3">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Guardar Cambios
          </Button>
        </div>
      )}
    </PageContainer>
  )
}

function SubscriptionCard() {
  const { data: subscriptionRes, isLoading: subLoading } = useCurrentSubscription()
  const { data: usageRes, isLoading: usageLoading } = useSubscriptionUsage()
  const { data: plansRes, isLoading: plansLoading } = usePlans()
  const router = useRouter()

  const subscription = subscriptionRes?.data
  const usage = usageRes?.data
  const plans = plansRes?.data ?? []

  const FEATURE_LABELS: Record<string, string> = {
    pacientes: "Pacientes",
    citas: "Citas",
    historiales: "Historiales clínicos",
    medicamentos: "Medicamentos e inventario",
    tratamientos: "Tratamientos",
    prescripciones: "Prescripciones",
    herramientas: "Calculadoras clínicas",
    dietas: "Dietas nutricionales",
    peluqueria: "Peluquería / Spa",
    hospitalizacion: "Hospitalización / Kardex",
    citas_online: "Citas online (booking)",
    recordatorios_whatsapp: "Recordatorios WhatsApp",
    recordatorios: "Recordatorios inteligentes",
    exportPdf: "Exportación a PDF",
    apiAccess: "API de integración",
    branding: "Branding white-label",
    multiSede: "Multi-sede",
  }

  if (subLoading || plansLoading) return null

  const price = subscription?.plan
    ? subscription.billingPeriod === "annual"
      ? subscription.plan.precioAnual / 12
      : subscription.plan.precioMensual
    : 0

  const planFeatures = subscription?.plan?.features
    ? Object.entries(subscription.plan.features)
        .filter(([_, v]) => v === true)
        .map(([k]) => FEATURE_LABELS[k] ?? k)
    : []

  return (
    <Card className="border-border/50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <CreditCard className="h-4 w-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg font-heading">
              {subscription?.plan?.nombre ?? "Suscripción"}
            </CardTitle>
            <CardDescription>Plan y uso de la clínica</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {subscription?.plan && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Plan actual</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{subscription.plan.nombre}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                  {subscription.billingPeriod === "annual" ? "Anual" : "Mensual"}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Precio</span>
              <span className="text-sm font-medium">
                {price === 0 ? "Gratuito" : `S/ ${price.toFixed(2)}/mes`}
                {subscription.billingPeriod === "annual" && price > 0 && (
                  <span className="text-[10px] text-muted-foreground ml-1">(facturado anual)</span>
                )}
              </span>
            </div>
            <Separator />
            {usage && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Uso del plan</p>
                <UsageBar label="Pacientes" used={usage.pacientes.current} limit={usage.pacientes.limit} />
                <UsageBar label="Usuarios" used={usage.usuarios.current} limit={usage.usuarios.limit} />
                <UsageBar label="Medicamentos" used={usage.medicamentos.current} limit={null} hideBar />
              </div>
            )}
            {planFeatures.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Incluido en tu plan</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    {planFeatures.map((f) => (
                      <div key={f} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Check className="h-3 w-3 text-primary shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            {subscription.plan.descripcion && (
              <p className="text-xs text-muted-foreground">{subscription.plan.descripcion}</p>
            )}
          </div>
        )}

        {subscription?.plan?.nombre === "Free" && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm font-medium text-foreground">
              Desbloquea más funciones
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Actualiza a Pro para acceder a tratamientos, prescripciones, medicamentos, dietas, peluquería y más.
            </p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => {
                const proPlan = plans.find((p) => p.nombre === "Pro")
                if (proPlan) router.push(`/trial-expirado?planId=${proPlan.id}`)
              }}
            >
              Ver planes
            </Button>
          </div>
        )}

        {plans.length > 1 && (
          <>
            <Separator />
            <div id="planes" className="space-y-2 scroll-mt-24">
              <p className="text-xs font-medium text-muted-foreground">Cambiar de plan</p>
              <div className="grid gap-2">
                {plans
                  .filter((p) => p.activo && p.nombre !== "Free" && p.id !== subscription?.plan?.id)
                  .map((plan) => (
                    <div
                      key={plan.id}
                      className="flex items-center justify-between rounded-lg border border-border/50 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{plan.nombre}</p>
                        <p className="text-xs text-muted-foreground">
                          S/ {plan.precioMensual.toFixed(2)}/mes &middot;{" "}
                          {plan.maxPacientes === null ? "Pacientes ilimitados" : `${plan.maxPacientes} pacientes`} &middot;{" "}
                          {plan.maxUsuarios === null ? "Usuarios ilimitados" : `${plan.maxUsuarios} usuarios`}
                        </p>
                      </div>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => router.push(`/trial-expirado?planId=${plan.id}`)}
                      >
                        Cambiar
                      </Button>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function UsageBar({ label, used, limit, hideBar = false }: { label: string; used: number; limit: number | null; hideBar?: boolean }) {
  const isUnlimited = limit === null
  if (hideBar || isUnlimited) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span className="text-muted-foreground">
            {used}{isUnlimited ? " / ∞" : ""}
          </span>
        </div>
      </div>
    )
  }
  const percent = limit > 0 ? Math.round((used / limit) * 100) : 0
  const isOver = used >= limit
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={isOver ? "text-destructive font-medium" : ""}>
          {used}/{limit}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all ${
            isOver ? "bg-destructive" : percent > 80 ? "bg-amber-500" : "bg-primary"
          }`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  )
}

function BookingConfigCard() {
  const qc = useQueryClient()
  const { data: modulosRes } = useModulos()
  const { data: bookingConfig, isLoading: bookingLoading } = useQuery({
    queryKey: ["booking-config"],
    queryFn: () => bookingService.getConfig().then((r) => r.data),
    enabled: !!modulosRes?.data?.activos?.includes("citas_online"),
  })
  const updateMutation = useMutation({
    mutationFn: (data: { activo?: boolean; autoConfirmar?: boolean }) =>
      bookingService.updateConfig(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-config"] })
      toast.success("Configuración actualizada")
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Error al actualizar")),
  })
  const regenerarMutation = useMutation({
    mutationFn: () => bookingService.regenerarSlug().then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["booking-config"] })
      toast.success(`Nuevo slug: ${res.slug}`)
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Error al regenerar slug")),
  })

  const pluginActivo = modulosRes?.data?.activos?.includes("citas_online")
  if (!pluginActivo) return null

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg font-heading">Booking Público</CardTitle>
        <CardDescription>Link público para que tus pacientes agenden citas sin registro</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {bookingLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : bookingConfig ? (
          <>
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">Link público</p>
                <p className="text-sm font-mono truncate">{bookingConfig.link}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 ml-2"
                onClick={() => {
                  navigator.clipboard.writeText(bookingConfig.link)
                  toast.success("Link copiado")
                }}
              >
                Copiar
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-border/50">
              <div>
                <p className="text-xs text-muted-foreground">Booking</p>
                <p className="text-sm font-medium">{bookingConfig.activo ? "Activo" : "Inactivo"}</p>
              </div>
              <Switch
                checked={bookingConfig.activo}
                onCheckedChange={(v) => updateMutation.mutate({ activo: v })}
                disabled={updateMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-border/50">
              <div>
                <p className="text-xs text-muted-foreground">Auto confirmar</p>
                <p className="text-sm font-medium">{bookingConfig.autoConfirmar ? "Citas se confirman automáticamente" : "Requieren aprobación"}</p>
              </div>
              <Switch
                checked={bookingConfig.autoConfirmar}
                onCheckedChange={(v) => updateMutation.mutate({ autoConfirmar: v })}
                disabled={updateMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {bookingConfig.totalCitas} cita{bookingConfig.totalCitas !== 1 ? "s" : ""} agendada{bookingConfig.totalCitas !== 1 ? "s" : ""} vía web
              </span>
              <Button variant="outline" size="sm" onClick={() => regenerarMutation.mutate()} disabled={regenerarMutation.isPending}>
                {regenerarMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Regenerar slug
              </Button>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

const TIPOS_RECORDATORIO = [
  { key: "cita_recordatorio", label: "Recordatorio de cita" },
  { key: "vacuna_proxima", label: "Vacuna próxima" },
  { key: "post_consulta", label: "Post consulta" },
  { key: "personalizado", label: "Personalizado" },
]

function WhatsAppTemplatesCard({
  templates,
  onChange,
  isAdmin,
}: {
  templates: Record<string, { activo: boolean; plantilla: string }>
  onChange: (t: Record<string, { activo: boolean; plantilla: string }>) => void
  isAdmin: boolean
}) {
  const { data: modulosRes } = useModulos()
  const pluginActivo = modulosRes?.data?.activos?.includes("recordatorios_whatsapp")
  if (!pluginActivo) return null

  function updateTemplate(key: string, plantilla: string) {
    const current = templates[key]
    onChange({
      ...templates,
      [key]: { ...(current ?? { activo: true }), plantilla },
    })
  }

  function getTemplate(key: string): string {
    return templates[key]?.plantilla ?? TEMPLATES_POR_DEFECTO[key] ?? ""
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <MessageCircle className="h-4 w-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg font-heading">
              Recordatorios WhatsApp
            </CardTitle>
            <CardDescription>
              Personaliza los mensajes que se enviarán desde citas, pacientes e historiales
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {TIPOS_RECORDATORIO.map(({ key, label }) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium">{label}</Label>
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                {key}
              </span>
            </div>
            <textarea
              value={getTemplate(key)}
              onChange={(e) => updateTemplate(key, e.target.value)}
              disabled={!isAdmin}
              rows={3}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {(VARIABLES_POR_TIPO[key] ?? []).map((v) => (
                <span
                  key={v.key}
                  className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono cursor-pointer hover:bg-primary/10 hover:text-primary"
                  onClick={() => {
                    if (!isAdmin) return
                    const current = getTemplate(key)
                    updateTemplate(key, current + v.key)
                  }}
                >
                  {v.key}
                </span>
              ))}
            </div>
            {key !== TIPOS_RECORDATORIO[0].key && <Separator className="mt-4" />}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
