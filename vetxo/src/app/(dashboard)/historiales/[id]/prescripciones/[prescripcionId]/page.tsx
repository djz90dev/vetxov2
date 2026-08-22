"use client"

import { useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { ArrowLeft, Printer, Download, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { usePrescripcion } from "@/hooks/queries/use-medical-records"
import { useClinicConfig } from "@/hooks/queries/use-clinic-config"
import { useAuthStore } from "@/stores/auth-store"
import { imageUrl } from "@/lib/image-url"
import { PageContainer } from "@/components/layout/page-container"

export default function PrescripcionDetailPage() {
  const router = useRouter()
  const params = useParams()
  const historialId = params.id as string
  const prescripcionId = params.prescripcionId as string

  const { data: res, isLoading } = usePrescripcion(historialId, prescripcionId)
  const { data: configRes } = useClinicConfig()
  const currentUser = useAuthStore((s) => s.user)

  const prescripcion = res?.data
  const config = configRes?.data

  const clinicaNombre = config?.nombreClinica
  const clinicaDireccion = config?.direccion
  const clinicaTelefono = config?.telefono
  const clinicaEmail = config?.email
  const clinicaRif = config?.rif
  const clinicaWebsite = config?.website
  const clinicaLogo = config?.logo

  const prescripcionNumero = prescripcion?.id ? prescripcion.id.slice(0, 8).toUpperCase() : ""

  useEffect(() => {
    if (!prescripcion) return
    const titulo = `Receta N° ${prescripcionNumero} · ${prescripcion.pacienteNombre} · ${clinicaNombre || "Clínica Veterinaria"}`
    document.title = titulo
    return () => {
      document.title = "Vetxo - Sistema de Gestión Veterinaria"
    }
  }, [prescripcion, prescripcionNumero, clinicaNombre])

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!prescripcion) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Prescripción no encontrada
      </div>
    )
  }

  const veterinarioNombre = currentUser?.nombre || prescripcion.veterinarioNombre
  const veterinarioTelefono = currentUser?.telefono
  const veterinarioEmail = currentUser?.email
  const veterinarioColegiatura = currentUser?.colegiatura

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/historiales/${historialId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">Prescripción</h2>
            <p className="text-sm text-muted-foreground">
              N° {prescripcion.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Imprimir
          </Button>
          <Button onClick={() => window.print()}>
            <Download className="mr-2 h-4 w-4" />
            Descargar PDF
          </Button>
        </div>
      </div>

      <Card className="border-border/50 max-w-2xl mx-auto print:shadow-none print:border-0">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-6">
              <div className="min-w-0 space-y-0.5">
                {clinicaLogo ? (
                  <img
                    src={imageUrl(clinicaLogo)}
                    alt={clinicaNombre || "Logo de la clínica"}
                    className="mb-1 h-14 w-14 shrink-0 object-contain"
                  />
                ) : (
                  <h1 className="font-heading text-lg font-bold text-foreground leading-tight">
                    {clinicaNombre || "Clínica Veterinaria"}
                  </h1>
                )}
                {clinicaDireccion ? (
                  <p className="text-xs text-muted-foreground">{clinicaDireccion}</p>
                ) : null}
                {clinicaTelefono || clinicaEmail ? (
                  <p className="text-xs text-muted-foreground">
                    {clinicaTelefono ? `Tel: ${clinicaTelefono}` : null}
                    {clinicaTelefono && clinicaEmail ? " · " : null}
                    {clinicaEmail ? clinicaEmail : null}
                  </p>
                ) : null}
                {clinicaRif ? (
                  <p className="text-xs text-muted-foreground">RIF: {clinicaRif}</p>
                ) : null}
                {clinicaWebsite ? (
                  <p className="text-xs text-muted-foreground">{clinicaWebsite}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-0.5">
                <img
                  src="/images/vetxo_new.png"
                  alt="Vetxo"
                  className="h-6 w-auto object-contain"
                />
                <span className="text-[9px] text-muted-foreground whitespace-nowrap">
                  Sistema de gestión veterinaria
                </span>
              </div>
            </div>
            <Separator />
            <div className="flex justify-center">
              <Badge variant="outline" className="text-sm px-5 py-0.5 border border-primary/30 bg-primary/5 text-primary font-heading">
                RECETA MÉDICA VETERINARIA
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Paciente</p>
                <p className="font-medium">{prescripcion.pacienteNombre}</p>
                <p className="text-xs text-muted-foreground">{prescripcion.especie} · {prescripcion.raza}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Dueño</p>
                <p className="font-medium">{prescripcion.dueno}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">N° / Fecha</p>
                <p className="font-medium">{prescripcionNumero}</p>
                <p className="text-xs text-muted-foreground">{new Date(prescripcion.fecha).toLocaleDateString("es")}</p>
              </div>
            </div>
            <Separator />
            <div>
              <h3 className="font-heading text-sm font-semibold">
                Medicamento{prescripcion.medicamentos?.length > 1 ? "s" : ""} Prescrito{prescripcion.medicamentos?.length > 1 ? "s" : ""}
              </h3>
              <div className="mt-2 space-y-1.5">
                {prescripcion.medicamentos?.map((m, i) => (
                  <div key={i} className="rounded-md border border-border/50 px-3 py-2">
                    <p className="text-sm font-medium">{m.medicamento}</p>
                    <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                      <span><span className="font-medium text-foreground">Dosis:</span> {m.dosis}</span>
                      <span><span className="font-medium text-foreground">Vía:</span> {m.via}</span>
                      <span><span className="font-medium text-foreground">Frecuencia:</span> {m.frecuencia}</span>
                      <span><span className="font-medium text-foreground">Duración:</span> {m.duracion}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {prescripcion.indicaciones && (
              <>
                <Separator />
                <div>
                  <h3 className="font-heading text-sm font-semibold">Indicaciones</h3>
                  <div className="mt-1.5 rounded-md border border-border/50 px-3 py-2 text-xs">
                    <p className="text-muted-foreground whitespace-pre-wrap">{prescripcion.indicaciones}</p>
                  </div>
                </div>
              </>
            )}
            <Separator />
            <div className="grid grid-cols-2 gap-6 text-sm">
              <div className="space-y-0.5">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Veterinario</p>
                <p className="font-medium">{veterinarioNombre}</p>
                {veterinarioColegiatura ? (
                  <p className="text-xs text-muted-foreground">{veterinarioColegiatura}</p>
                ) : null}
                {veterinarioTelefono || veterinarioEmail ? (
                  <p className="text-xs text-muted-foreground">
                    {veterinarioTelefono ? `Tel: ${veterinarioTelefono}` : null}
                    {veterinarioTelefono && veterinarioEmail ? " · " : null}
                    {veterinarioEmail ? veterinarioEmail : null}
                  </p>
                ) : null}
              </div>
              <div className="space-y-0.5 text-right">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Vigencia</p>
                <p className="font-medium">{prescripcion.vigencia || "No especificada"}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6 pt-2">
              <div>
                <div className="mb-2 h-16 border-b border-foreground/30" />
                <p className="text-xs text-muted-foreground">Firma del Veterinario</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="h-24 w-24 rounded-full border border-dashed border-foreground/25" />
                <p className="mt-2 text-xs text-muted-foreground">Sello</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Este documento es una receta médica veterinaria válida solo para el paciente indicado.
              </p>
            </div>
            <div className="hidden print:block">
              <Separator />
              <div className="flex items-center justify-between pt-2 text-[10px] text-muted-foreground">
                <span>Receta N° {prescripcionNumero} · {prescripcion.pacienteNombre}</span>
                <span>{clinicaNombre || "Clínica Veterinaria"} · {new Date(prescripcion.fecha).toLocaleDateString("es")}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
