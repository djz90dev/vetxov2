"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Pill } from "lucide-react"

const steroids: Record<string, { label: string; factor: number }> = {
  hidrocortisona: { label: "Hidrocortisona", factor: 4 },
  cortisona: { label: "Cortisona", factor: 5 },
  prednisona: { label: "Prednisona", factor: 1 },
  prednisolona: { label: "Prednisolona", factor: 1 },
  metilprednisolona: { label: "Metilprednisolona", factor: 0.8 },
  triamcinolona: { label: "Triamcinolona", factor: 0.8 },
  dexametasona: { label: "Dexametasona", factor: 0.15 },
  betametasona: { label: "Betametasona", factor: 0.15 },
}

export function SteroidConverter() {
  const [dosisOrigen, setDosisOrigen] = useState("")
  const [origen, setOrigen] = useState("prednisona")
  const [resultados, setResultados] = useState<{ label: string; dosis: number }[] | null>(null)

  function convertir(val: string, desde: string) {
    const d = parseFloat(val)
    if (!d || d <= 0) { setResultados(null); return }
    const factorOrigen = steroids[desde].factor
    const equivPrednisona = d / factorOrigen
    setResultados(
      Object.entries(steroids)
        .filter(([k]) => k !== desde)
        .map(([k, s]) => ({
          label: s.label,
          dosis: Math.round(equivPrednisona * s.factor * 100) / 100,
        }))
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Pill className="h-5 w-5 text-primary" />
          Conversión de Corticoides
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Dosis</Label>
            <Input
              type="number" min="0" step="0.5" placeholder="10"
              value={dosisOrigen}
              onChange={(e) => { setDosisOrigen(e.target.value); convertir(e.target.value, origen) }}
            />
          </div>
          <div className="space-y-2">
            <Label>Desde</Label>
            <Select value={origen} onValueChange={(v) => { if (v) { setOrigen(v); convertir(dosisOrigen, v) } }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(steroids).map(([k, s]) => (
                  <SelectItem key={k} value={k}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {resultados && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              {steroids[origen].label} {dosisOrigen} mg equivale a:
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {resultados.map((r) => (
                <div key={r.label} className="flex items-center justify-between rounded-md bg-background px-3 py-2 text-sm">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className="font-semibold">{r.dosis} mg</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Tabla de equivalencias antiinflamatorias basada en prednisona como referencia (×1)
        </p>
      </CardContent>
    </Card>
  )
}
