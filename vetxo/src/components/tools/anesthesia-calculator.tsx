"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { AlertTriangle, Calculator, Stethoscope } from "lucide-react"

export function AnesthesiaCalculator() {
  const [peso, setPeso] = useState("")
  const [especie, setEspecie] = useState<"perro" | "gato">("perro")
  const [asa, setAsa] = useState<"1" | "2" | "3" | "4" | "5">("1")
  const [resultado, setResultado] = useState<{
    premed: { acepromacinaMin: number; acepromacinaMax: number; butorfanol: number; midazolam: number }
    induccion: { propofolMin: number; propofolMax: number; ketamina: number; diazepam: number }
    mantenimiento: string
    observacion: string
  } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    if (!p || p <= 0) return

    const aceMin = especie === "perro" ? 0.02 * p : 0.05 * p
    const aceMax = especie === "perro" ? 0.05 * p : 0.1 * p
    const butor = 0.3 * p
    const mida = 0.25 * p

    const propMin = especie === "perro" ? 4 * p : 6 * p
    const propMax = especie === "perro" ? 6 * p : 8 * p
    const keta = especie === "perro" ? 5 * p : 7 * p
    // Diazepam: 0.25-0.5 mg/kg (same for both)
    const diaz = 0.3 * p

    const asaDesc: Record<string, string> = {
      "1": "Paciente sano, riesgo mínimo",
      "2": "Enfermedad sistémica leve",
      "3": "Enfermedad sistémica severa estable",
      "4": "Enfermedad sistémica severa inestable",
      "5": "Paciente crítico, riesgo vital",
    }

    setResultado({
      premed: {
        acepromacinaMin: Math.round(aceMin * 100) / 100,
        acepromacinaMax: Math.round(aceMax * 100) / 100,
        butorfanol: Math.round(butor * 100) / 100,
        midazolam: Math.round(mida * 100) / 100,
      },
      induccion: {
        propofolMin: Math.round(propMin * 100) / 100,
        propofolMax: Math.round(propMax * 100) / 100,
        ketamina: Math.round(keta * 100) / 100,
        diazepam: Math.round(diaz * 100) / 100,
      },
      mantenimiento: "Isoflurano 1.5–2.5% · Sevoflurano 2.5–4%",
      observacion: asaDesc[asa],
    })
  }

  const isHighRisk = parseInt(asa) >= 3
  const asaClass = isHighRisk ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Stethoscope className="h-5 w-5 text-primary" />
          Anestesia
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Peso (kg)</Label>
            <Input type="number" min="0" step="0.1" placeholder="10" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Especie</Label>
            <Select value={especie} onValueChange={(v) => v && setEspecie(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="perro">Perro</SelectItem>
                <SelectItem value="gato">Gato</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>ASA</Label>
            <Select value={asa} onValueChange={(v) => v && setAsa(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">ASA I — Sano</SelectItem>
                <SelectItem value="2">ASA II — Leve</SelectItem>
                <SelectItem value="3">ASA III — Severo estable</SelectItem>
                <SelectItem value="4">ASA IV — Severo inestable</SelectItem>
                <SelectItem value="5">ASA V — Crítico</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso}>
          <Calculator className="h-4 w-4" />
          Calcular Protocolo Anestésico
        </Button>
        {resultado && (
          <div className="space-y-3">
            <div className={`rounded-lg border p-4 space-y-3 ${isHighRisk ? "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950" : "border-primary/20 bg-primary/5"}`}>
              <div className={`flex items-center gap-2 text-xs font-medium ${asaClass}`}>
                {parseInt(asa) >= 3 && <AlertTriangle className="h-3.5 w-3.5" />}
                ASA {asa}: {resultado.observacion}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Premedicación</p>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Acepromacina:</span> {resultado.premed.acepromacinaMin}–{resultado.premed.acepromacinaMax} mg</p>
                    <p><span className="text-muted-foreground">Butorfanol:</span> {resultado.premed.butorfanol} mg</p>
                    <p><span className="text-muted-foreground">Midazolam:</span> {resultado.premed.midazolam} mg</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Inducción (a efecto)</p>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Propofol:</span> {resultado.induccion.propofolMin}–{resultado.induccion.propofolMax} mg</p>
                    <p><span className="text-muted-foreground">Ketamina + Diazepam:</span> {resultado.induccion.ketamina} + {resultado.induccion.diazepam} mg</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">Mantenimiento inhalatorio</p>
              <p className="text-sm font-semibold">{resultado.mantenimiento}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
