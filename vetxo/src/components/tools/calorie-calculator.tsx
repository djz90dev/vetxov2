"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Calculator, Flame } from "lucide-react"

type FactorKey = "neutrado" | "entero" | "perdida" | "ganancia" | "cuidado" | "cachorro4" | "cachorro4m"

const factors: Record<FactorKey, { label: string; value: number }> = {
  neutrado: { label: "Adulto esterilizado", value: 1.6 },
  entero: { label: "Adulto entero", value: 1.8 },
  perdida: { label: "Pérdida de peso", value: 1.0 },
  ganancia: { label: "Ganancia de peso", value: 1.7 },
  cuidado: { label: "Cuidado crítico", value: 1.0 },
  cachorro4: { label: "Cachorro < 4 meses", value: 3.0 },
  cachorro4m: { label: "Cachorro > 4 meses", value: 2.0 },
}

export function CalorieCalculator() {
  const [peso, setPeso] = useState("")
  const [factor, setFactor] = useState<FactorKey>("neutrado")
  const [resultado, setResultado] = useState<{ rer: number; mer: number } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    if (!p || p <= 0) return
    const rer = 70 * Math.pow(p, 0.75)
    const mer = rer * factors[factor].value
    setResultado({ rer: Math.round(rer), mer: Math.round(mer) })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Flame className="h-5 w-5 text-primary" />
          RER / MER — Calorías Diarias
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Peso (kg)</Label>
            <Input type="number" min="0" step="0.1" placeholder="10" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Factor de condición</Label>
            <Select value={factor} onValueChange={(v) => v && setFactor(v as FactorKey)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(factors).map(([k, f]) => (
                  <SelectItem key={k} value={k}>{f.label} (×{f.value})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso}>
          <Calculator className="h-4 w-4" />
          Calcular Requerimiento Calórico
        </Button>
        {resultado && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">RER (Reposo)</p>
                <p className="text-2xl font-bold">{resultado.rer} kcal/día</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">MER (Mantenimiento)</p>
                <p className="text-2xl font-bold text-primary">{resultado.mer} kcal/día</p>
              </div>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Fórmula: RER = 70 × (peso kg)^0.75 · MER = RER × factor de condición
        </p>
      </CardContent>
    </Card>
  )
}
