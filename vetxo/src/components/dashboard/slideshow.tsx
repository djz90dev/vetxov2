"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const illustrations: Record<string, string> = {
  "Historial Clínico Digital": "/images/card-four.png",
  "Dashboard Interactivo": "/images/card-three.png",
  "Alertas de Stock": "/images/card-two.png",
  "Control de Accesos": "/images/card-one.png",
  "Calculadoras Clínicas": "/images/feature-six.png",
  "Dietas Nutricionales": "/images/feature-one.png",
  "Peluquería / Spa": "/images/feature-two.png",
  "Hospitalización / Kardex": "/images/feature-three.png",
  "Citas Online": "/images/feature-four.png",
  "Recordatorios WhatsApp": "/images/feature-five.png",
}

const features = [
  {
    title: "Historial Clínico Digital",
    description: "Registra visitas, tratamientos y prescripciones con un solo click. Accede al historial completo de cada paciente.",
    version: "v2.1.0",
    gradient: "from-[#184353]/20 via-[#184353]/10 to-background",
  },
  {
    title: "Dashboard Interactivo",
    description: "Visualiza estadísticas, tendencias y actividad de tu clínica en tiempo real con gráficos dinámicos.",
    version: "v2.4.0",
    gradient: "from-emerald-500/0 via-emerald-500/10 to-background",
  },
  {
    title: "Alertas de Stock",
    description: "Recibe notificaciones cuando los medicamentos lleguen a su mínimo. Nunca te quedes sin insumos críticos.",
    version: "v2.2.0",
    gradient: "from-amber-500/20 via-amber-500/10 to-background",
  },
  {
    title: "Control de Accesos",
    description: "Administra roles y permisos de tu equipo. Cada usuario con el nivel de acceso adecuado.",
    version: "v2.3.0",
    gradient: "from-[#7dc1c0]/80 via-[#e2f4f6]/10 to-background",
  },
  {
    title: "Calculadoras Clínicas",
    description: "Dosis, fluidoterapia, RER/MER, anestesia y más. Calcula al instante con fórmulas veterinarias validadas.",
    version: "Plugin",
    gradient: "from-[#c6ab98]/30 via-[#c6ab98]/15 to-background",
    href: "/calculadoras",
  },
  {
    title: "Dietas Nutricionales",
    description: "Planifica dietas personalizadas por paciente según especie, peso y condición clínica. Todo bajo control nutricional.",
    version: "Plugin",
    gradient: "from-emerald-500/15 via-emerald-500/5 to-background",
    href: "/dietas",
  },
  {
    title: "Peluquería / Spa",
    description: "Gestiona servicios de peluquería y estética. Agenda citas, registra tratamientos y controla el inventario de productos.",
    version: "Plugin",
    gradient: "from-[#6e584b]/30 via-[#6e584b]/15 to-background",
    href: "/peluqueria",
  },
  {
    title: "Hospitalización / Kardex",
    description: "Controla internaciones con kardex en tiempo real. Registra signos vitales, tratamientos y evolución del paciente hospitalizado.",
    version: "Plugin",
    gradient: "from-[#5b6d81]/30 via-[#5b6d81]/15 to-background",
    href: "/hospitalizaciones",
  },
  {
    title: "Citas Online",
    description: "Permite a tus clientes agendar citas desde cualquier dispositivo. Gestiona disponibilidad y confirmaciones automáticas.",
    version: "Plugin",
    gradient: "from-[#b79685]/20 via-[#b79685]/10 to-background",
    href: "/configuraciones",
  },
  {
    title: "Recordatorios WhatsApp",
    description: "Envía recordatorios de vacunas, desparasitaciones y controles por WhatsApp. Automatiza la comunicación con tus clientes.",
    version: "Plugin",
    gradient: "from-green-500/15 via-green-500/5 to-background",
    href: "/configuraciones",
  },
]

export function Slideshow() {
  const [current, setCurrent] = useState(0)
  const [visible, setVisible] = useState(true)
  const [pending, setPending] = useState<number | null>(null)
  const len = features.length
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const goTo = useCallback((idx: number) => {
    if (pending !== null || idx === current) return
    setPending(idx)
    setVisible(false)
    setTimeout(() => {
      setCurrent(idx)
      setPending(null)
      setVisible(true)
    }, 300)
  }, [pending, current])

  const next = useCallback(() => goTo((current + 1) % len), [goTo, current, len])
  const prev = useCallback(() => goTo((current - 1 + len) % len), [goTo, current, len])

  useEffect(() => {
    timerRef.current = setInterval(next, 5000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [next])

  const f = features[current]

  return (
    <Card className={`border-border/50 overflow-hidden bg-gradient-to-br p-0 ${f.gradient}`}>
      <div className="flex flex-col md:flex-row">
        <div className={`flex-1 p-5 md:w-1/2 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Novedades</span>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground/60">{f.version}</span>
          </div>

          <div className="mt-4">
            <h3 className="text-base font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.description}</p>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {features.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === current
                      ? "w-5 bg-primary"
                      : "w-1.5 bg-border hover:bg-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={prev}>
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={next}>
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        <div className={`hidden md:flex md:w-1/2 items-center justify-center transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}>
          <img
            src={illustrations[f.title]}
            alt={f.title}
            className="w-full h-auto object-contain"
          />
        </div>
      </div>
    </Card>
  )
}
