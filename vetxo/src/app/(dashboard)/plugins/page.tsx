"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Loader2, Wrench, Apple, Scissors, Home, Activity, Video, Shield, Lock, Sparkles, Clock, Bed, ExternalLink, Stethoscope, CalendarCheck, MessageCircle } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { useModulos, useUpdatePlugins } from "@/hooks/queries/use-modulos"
import type { PluginDefinition } from "@/lib/plugins.config"
import { PageContainer } from "@/components/layout/page-container"

function pluginIcon(key: string, className = "h-6 w-6") {
  const icons: Record<string, React.ReactNode> = {
    herramientas: <Wrench className={className} />,
    dietas: <Apple className={className} />,
    peluqueria: <Scissors className={className} />,
    guarderia: <Home className={className} />,
    odontogramas: <Stethoscope className={className} />,
    videoconsulta: <Video className={className} />,
    seguros: <Shield className={className} />,
    hospitalizacion: <Bed className={className} />,
    citas_online: <CalendarCheck className={className} />,
    recordatorios_whatsapp: <MessageCircle className={className} />,
  }
  return icons[key] ?? <Sparkles className={className} />
}

const categoriaLabels: Record<string, string> = {
  herramientas: "Herramientas",
  especialidades: "Especialidades",
  gestion: "Gestión",
}

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  pro: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  stellar: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  enterprise: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
}

function PluginCard({
  plugin,
  isActive,
  isAdmin,
  onToggle,
  isPending,
  onShowDetail,
}: {
  plugin: PluginDefinition & { activo: boolean; disponible: boolean }
  isActive: boolean
  isAdmin: boolean
  onToggle: () => void
  isPending: boolean
  onShowDetail: () => void
}) {
  const isComingSoon = plugin.status === "proximamente"
  const isAvailable = plugin.disponible
  const canToggle = (isActive || isAvailable) && !isComingSoon && isAdmin && !isPending

  let disabledReason = ""
  if (isComingSoon) disabledReason = "Próximamente"
  else if (!isAvailable && !isActive) disabledReason = `Requiere ${plugin.planMinimo}+`

  const statusBadge = isComingSoon ? (
    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800 gap-1">
      <Clock className="h-3 w-3" />
      Próximamente
    </Badge>
  ) : isActive ? (
    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800 gap-1">
      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
      Activo
    </Badge>
  ) : (
    <Badge variant="outline" className="bg-gray-50 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">
      Inactivo
    </Badge>
  )

  return (
    <Card
      className={`border-border/50 transition-all hover:shadow-sm cursor-pointer ${
        isActive ? "ring-1 ring-primary/20" : ""
      } ${isComingSoon ? "opacity-50" : "opacity-100"}`}
      onClick={onShowDetail}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
            isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
          }`}>
            {pluginIcon(plugin.key)}
          </div>
          {statusBadge}
        </div>

        <h3 className="font-semibold text-sm mb-1">{plugin.nombre}</h3>
        <p className="text-xs text-muted-foreground mb-4 line-clamp-2 min-h-[2rem]">
          {plugin.descripcion}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-border/50">
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
            planColors[plugin.planMinimo] ?? planColors.free
          }`}>
            {plugin.planMinimo.charAt(0).toUpperCase() + plugin.planMinimo.slice(1)}+
          </span>

          <div className="relative" title={disabledReason} onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={isActive}
              onCheckedChange={(checked) => { if (canToggle) onToggle() }}
              disabled={!canToggle}
              className={!canToggle ? "opacity-40 cursor-not-allowed" : ""}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function PluginsPage() {
  const router = useRouter()
  const { data: modulosRes, isLoading } = useModulos()
  const updatePlugins = useUpdatePlugins()
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.rol === "ADMIN" || user?.rol === "OWNER"
  const [detailPlugin, setDetailPlugin] = useState<PluginDefinition & { activo: boolean; disponible: boolean } | null>(null)

  const disponibles = (modulosRes?.data?.disponibles ?? []).sort((a, b) => {
    const planOrder: Record<string, number> = { free: 0, pro: 1, stellar: 2, enterprise: 3 }
    const aStatus = a.status === "activo" ? 0 : 1
    const bStatus = b.status === "activo" ? 0 : 1
    if (aStatus !== bStatus) return aStatus - bStatus
    return (planOrder[a.planMinimo] ?? 99) - (planOrder[b.planMinimo] ?? 99)
  })
  const activos = modulosRes?.data?.activos ?? []

  function handleToggle(key: string, currentActive: boolean) {
    const next = currentActive
      ? activos.filter(k => k !== key)
      : [...activos, key]
    updatePlugins.mutate(next, {
      onSuccess: () => {
        if (key === 'citas_online' && !currentActive) {
          router.push('/configuraciones')
        }
      },
    })
  }

  const detail = detailPlugin
  const detailIsActive = detail ? activos.includes(detail.key) : false
  const detailAvailable = detail?.disponible ?? false
  const detailComingSoon = detail?.status === "proximamente"
  const detailCanToggle = (detailIsActive || detailAvailable) && !detailComingSoon && isAdmin && !updatePlugins.isPending

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        {/* <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Plugins
          </h1>
          <p className="text-xl text-muted-foreground">
            Activa o desactiva módulos adicionales según tu plan
          </p>
        </div> */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0 mt-1">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-green-500" /> Activo
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Próximamente
          </span>
          <span className="flex items-center gap-1.5">
            <Lock className="h-3 w-3" /> No disponible en tu plan
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="border-border/50">
              <CardContent className="p-5">
                <Skeleton className="h-10 w-10 rounded-lg mb-4" />
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-3 w-full mb-1" />
                <Skeleton className="h-3 w-3/4 mb-4" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {disponibles.map(p => (
            <PluginCard
              key={p.key}
              plugin={p}
              isActive={p.activo}
              isAdmin={isAdmin}
              onToggle={() => handleToggle(p.key, p.activo)}
              isPending={updatePlugins.isPending}
              onShowDetail={() => setDetailPlugin(p)}
            />
          ))}
        </div>
      )}

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetailPlugin(null)}>
        <DialogContent className="sm:max-w-md">
          {detail && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                    detailIsActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {pluginIcon(detail.key, "h-7 w-7")}
                  </div>
                  <div>
                    <DialogTitle className="text-lg">{detail.nombre}</DialogTitle>
                    <DialogDescription className="text-xs">
                      {categoriaLabels[detail.categoria] ?? detail.categoria}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{detail.descripcion}</p>

                <Separator />

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Estado</p>
                    <span className={`inline-flex items-center gap-1 mt-0.5 ${
                      detailComingSoon ? "text-amber-600" : detailIsActive ? "text-green-600" : "text-muted-foreground"
                    }`}>
                      {detailComingSoon ? (
                        <><Clock className="h-3.5 w-3.5" /> Próximamente</>
                      ) : detailIsActive ? (
                        <><span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Activo</>
                      ) : (
                        <><span className="h-1.5 w-1.5 rounded-full bg-gray-300" /> Inactivo</>
                      )}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Plan mínimo</p>
                    <span className={`inline-flex items-center gap-1 mt-0.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      planColors[detail.planMinimo] ?? planColors.free
                    }`}>
                      <Lock className="h-3 w-3" />
                      {detail.planMinimo.charAt(0).toUpperCase() + detail.planMinimo.slice(1)}+
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={detailIsActive}
                      onCheckedChange={() => handleToggle(detail.key, detailIsActive)}
                      disabled={!detailCanToggle}
                      className={!detailCanToggle ? "opacity-40 cursor-not-allowed" : ""}
                    />
                    <span className="text-sm font-medium">
                      {detailIsActive ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  {detailIsActive && detail.href && (
                    <Button size="sm" onClick={() => router.push(detail.href!)}>
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Abrir
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
