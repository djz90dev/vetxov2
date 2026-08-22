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

const farmacos: Record<string, { label: string; dosis: number }> = {
  lidocaina: { label: "Lidocaína 2%", dosis: 50 },
  ketamina: { label: "Ketamina 100 mg/mL", dosis: 0.6 },
  morfina: { label: "Morfina 10 mg/mL", dosis: 0.12 },
  fentanilo: { label: "Fentanilo 0.05 mg/mL", dosis: 0.6 },
  medetomidina: { label: "Medetomidina 1 mg/mL", dosis: 1 },
  dexmedetomidina: { label: "Dexmedetomidina 0.5 mg/mL", dosis: 1 },
}

export function CRICalculator() {
  const [peso, setPeso] = useState("")
  const [farmaco, setFarmaco] = useState("lidocaina")
  const [tasaFluido, setTasaFluido] = useState("10")
  const [tamJeringa, setTamJeringa] = useState("20")
  const [resultado, setResultado] = useState<{ mlFarmaco: number; mlDiluyente: number; mgFarmaco: number } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    const f = parseFloat(tasaFluido)
    const j = parseFloat(tamJeringa)
    if (!p || !f || !j || p <= 0 || f <= 0 || j <= 0) return

    const info = farmacos[farmaco]
    const dosisUgKgMin = info.dosis

    const mgFarmaco = (dosisUgKgMin * p * 60 * j) / (f * 1000)
    const mlFarmaco = mgFarmaco / parseFloat(info.label.match(/[\d.]+/)?.[0] || "1")

    setResultado({
      mlFarmaco: Math.round(mlFarmaco * 100) / 100,
      mlDiluyente: Math.round((j - mlFarmaco) * 100) / 100,
      mgFarmaco: Math.round(mgFarmaco * 100) / 100,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Syringe className="h-5 w-5 text-primary" />
          CRI — Infusión Continua
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-4 sm:grid-cols-2 col-span-full">
            <div className="space-y-2">
              <Label>Peso (kg)</Label>
              <Input type="number" min="0" step="0.1" placeholder="10" value={peso} onChange={(e) => setPeso(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Fármaco CRI</Label>
              <Select value={farmaco} onValueChange={(v) => v && setFarmaco(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(farmacos).map(([k, f]) => (
                    <SelectItem key={k} value={k}>{f.label} ({f.dosis} µg/kg/min)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tasa de fluido (mL/h)</Label>
              <Input type="number" min="1" step="1" placeholder="10" value={tasaFluido} onChange={(e) => setTasaFluido(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Jeringa (mL)</Label>
              <Select value={tamJeringa} onValueChange={(v) => v && setTamJeringa(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 mL</SelectItem>
                  <SelectItem value="20">20 mL</SelectItem>
                  <SelectItem value="30">30 mL</SelectItem>
                  <SelectItem value="50">50 mL</SelectItem>
                  <SelectItem value="60">60 mL</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso}>
          <Calculator className="h-4 w-4" />
          Calcular CRI
        </Button>
        {resultado && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Fármaco en jeringa</p>
                <p className="text-xl font-bold text-primary">{resultado.mlFarmaco} mL</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Diluyente (SF o Ringer)</p>
                <p className="text-xl font-bold">{resultado.mlDiluyente} mL</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total fármaco</p>
                <p className="text-xl font-bold">{resultado.mgFarmaco} mg</p>
              </div>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Fórmula: mg = (µg/kg/min × peso × 60 × jeringa mL) / (tasa mL/h × 1000)
        </p>
      </CardContent>
    </Card>
  )
}
