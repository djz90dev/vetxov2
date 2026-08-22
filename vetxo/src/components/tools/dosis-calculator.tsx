"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Calculator, Syringe } from "lucide-react"

export function DosisCalculator() {
  const [peso, setPeso] = useState("")
  const [dosis, setDosis] = useState("")
  const [unidadDosis, setUnidadDosis] = useState<"mg/kg" | "µg/kg">("mg/kg")
  const [concentracion, setConcentracion] = useState("")
  const [unidadConc, setUnidadConc] = useState<"mg/ml" | "%">("mg/ml")
  const [resultado, setResultado] = useState<{ ml: number; mg: number; observacion: string } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    const d = parseFloat(dosis)
    const c = parseFloat(concentracion)
    if (!p || !d || !c || p <= 0 || d <= 0 || c <= 0) return

    let dosisMgKg = d
    if (unidadDosis === "µg/kg") dosisMgKg = d / 1000

    let concMgMl = c
    if (unidadConc === "%") concMgMl = c * 10

    const mgTotales = dosisMgKg * p
    const ml = mgTotales / concMgMl
    const observacion = ml < 0.1 ? "Volumen muy pequeño, considera diluir" : ml > 5 ? "Volumen grande en un solo sitio" : "Volumen adecuado"

    setResultado({ ml: Math.round(ml * 100) / 100, mg: Math.round(mgTotales * 100) / 100, observacion })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Syringe className="h-5 w-5 text-primary" />
          Calculadora de Dosis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Peso (kg)</Label>
            <Input type="number" min="0" step="0.1" placeholder="10" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Dosis</Label>
            <div className="flex gap-2">
              <Input type="number" min="0" step="0.01" placeholder="5" value={dosis} onChange={(e) => setDosis(e.target.value)} className="flex-1" />
              <Select value={unidadDosis} onValueChange={(v) => v && setUnidadDosis(v as any)}>
                <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mg/kg">mg/kg</SelectItem>
                  <SelectItem value="µg/kg">µg/kg</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Concentración</Label>
            <div className="flex gap-2">
              <Input type="number" min="0" step="0.01" placeholder="100" value={concentracion} onChange={(e) => setConcentracion(e.target.value)} className="flex-1" />
              <Select value={unidadConc} onValueChange={(v) => v && setUnidadConc(v as any)}>
                <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mg/ml">mg/ml</SelectItem>
                  <SelectItem value="%">%</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso || !dosis || !concentracion}>
          <Calculator className="h-4 w-4" />
          Calcular Dosis
        </Button>
        {resultado && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Volumen a administrar</p>
                <p className="text-2xl font-bold text-primary">{resultado.ml} mL</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Dosis total</p>
                <p className="text-2xl font-bold">{resultado.mg} mg</p>
              </div>
            </div>
            <p className={`text-xs ${resultado.observacion.includes("adecuado") ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
              {resultado.observacion}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
