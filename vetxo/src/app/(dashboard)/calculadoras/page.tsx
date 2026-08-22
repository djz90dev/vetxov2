"use client"

import dynamic from "next/dynamic"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Syringe, Droplets, Flame, Stethoscope, CalendarDays, Pill, Cog, Loader2 } from "lucide-react"
import { PageContainer } from "@/components/layout/page-container"

const DosisCalculator = dynamic(() => import("@/components/tools/dosis-calculator").then(m => ({ default: m.DosisCalculator })), { loading: () => <TabLoading /> })
const FluidCalculator = dynamic(() => import("@/components/tools/fluid-calculator").then(m => ({ default: m.FluidCalculator })), { loading: () => <TabLoading /> })
const CalorieCalculator = dynamic(() => import("@/components/tools/calorie-calculator").then(m => ({ default: m.CalorieCalculator })), { loading: () => <TabLoading /> })
const AnesthesiaCalculator = dynamic(() => import("@/components/tools/anesthesia-calculator").then(m => ({ default: m.AnesthesiaCalculator })), { loading: () => <TabLoading /> })
const CRICalculator = dynamic(() => import("@/components/tools/cri-calculator").then(m => ({ default: m.CRICalculator })), { loading: () => <TabLoading /> })
const TransfusionCalculator = dynamic(() => import("@/components/tools/transfusion-calculator").then(m => ({ default: m.TransfusionCalculator })), { loading: () => <TabLoading /> })
const GestationCalculator = dynamic(() => import("@/components/tools/gestation-calculator").then(m => ({ default: m.GestationCalculator })), { loading: () => <TabLoading /> })
const SteroidConverter = dynamic(() => import("@/components/tools/steroid-converter").then(m => ({ default: m.SteroidConverter })), { loading: () => <TabLoading /> })

function TabLoading() {
  return (
    <div className="flex h-48 items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}

const tabs = [
  { value: "dosis", label: "Dosis", icon: Syringe },
  { value: "fluidos", label: "Fluidoterapia", icon: Droplets },
  { value: "calorias", label: "RER / MER", icon: Flame },
  { value: "anestesia", label: "Anestesia", icon: Stethoscope },
  { value: "cri", label: "CRI", icon: Cog },
  { value: "transfusion", label: "Transfusión", icon: Droplets },
  { value: "parto", label: "Fecha de Parto", icon: CalendarDays },
  { value: "corticoides", label: "Corticoides", icon: Pill },
]

export default function HerramientasPage() {
  return (
    <PageContainer className="space-y-6">
      {/* <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Calculadoras
          </h1>
          <p className="text-sm text-muted-foreground">
            Calculadoras clínicas para el día a día
          </p>
        </div>
      </div> */}

      <Tabs defaultValue="dosis" className="w-full">
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <TabsList className="w-max min-w-full gap-1">
            {tabs.map((t) => {
              const Icon = t.icon
              return (
                <TabsTrigger key={t.value} value={t.value} className="gap-1.5 text-xs sm:text-sm whitespace-nowrap">
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">{t.label}</span>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </div>

        <TabsContent value="dosis" className="mt-4"><DosisCalculator /></TabsContent>
        <TabsContent value="fluidos" className="mt-4"><FluidCalculator /></TabsContent>
        <TabsContent value="calorias" className="mt-4"><CalorieCalculator /></TabsContent>
        <TabsContent value="anestesia" className="mt-4"><AnesthesiaCalculator /></TabsContent>
        <TabsContent value="cri" className="mt-4"><CRICalculator /></TabsContent>
        <TabsContent value="transfusion" className="mt-4"><TransfusionCalculator /></TabsContent>
        <TabsContent value="parto" className="mt-4"><GestationCalculator /></TabsContent>
        <TabsContent value="corticoides" className="mt-4"><SteroidConverter /></TabsContent>
      </Tabs>
    </PageContainer>
  )
}
