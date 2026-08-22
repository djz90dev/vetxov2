"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Calculator, Droplets } from "lucide-react"

export function FluidCalculator() {
  const [peso, setPeso] = useState("")
  const [deshidratacion, setDeshidratacion] = useState("")
  const [especie, setEspecie] = useState<"perro" | "gato">("perro")
  const [perdidas, setPerdidas] = useState("")
  const [resultado, setResultado] = useState<{
    deficit: number, mantenimiento: number, total24h: number,
    tasaMlh: number, boloInicial: number, gotasSeg: string
  } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    const d = parseFloat(deshidratacion)
    const pextra = parseFloat(perdidas) || 0
    if (!p || !d || p <= 0) return

    const deficit = (d / 100) * p * 1000
    const mantenimiento = especie === "perro" ? 50 * p : 60 * p
    const total24h = deficit + mantenimiento + pextra

    const recDebate = deficit * 0.5
    const boloInicial = Math.min(recDebate, 90 * p)
    const tasaMlh = total24h / 24
    const gotasSeg = (tasaMlh / 3600 * 20).toFixed(1)

    setResultado({
      deficit: Math.round(deficit),
      mantenimiento: Math.round(mantenimiento),
      total24h: Math.round(total24h),
      tasaMlh: Math.round(tasaMlh),
      boloInicial: Math.round(boloInicial),
      gotasSeg,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Droplets className="h-5 w-5 text-primary" />
          Fluidoterapia
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-2">
            <Label>Peso (kg)</Label>
            <Input type="number" min="0" step="0.1" placeholder="10" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Deshidratación (%)</Label>
            <Input type="number" min="0" max="15" step="0.5" placeholder="7" value={deshidratacion} onChange={(e) => setDeshidratacion(e.target.value)} />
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
            <Label>Pérdidas extra (ml/24h)</Label>
            <Input type="number" min="0" step="10" placeholder="0" value={perdidas} onChange={(e) => setPerdidas(e.target.value)} />
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso || !deshidratacion}>
          <Calculator className="h-4 w-4" />
          Calcular Fluidoterapia
        </Button>
        {resultado && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Tasa de infusión</p>
                <p className="text-2xl font-bold text-primary">{resultado.tasaMlh} mL/h</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bolo inicial (½ déficit)</p>
                <p className="text-xl font-bold">{resultado.boloInicial} mL</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Macrogotas/seg (20 gotas/mL)</p>
                <p className="text-xl font-bold">{resultado.gotasSeg} gotas/s</p>
              </div>
            </div>
            <div className="border-t border-border/50 pt-3 grid gap-3 sm:grid-cols-3 text-sm">
              <div><span className="text-muted-foreground">Déficit:</span> <strong>{resultado.deficit} mL</strong></div>
              <div><span className="text-muted-foreground">Mantenimiento/24h:</span> <strong>{resultado.mantenimiento} mL</strong></div>
              <div><span className="text-muted-foreground">Total 24h:</span> <strong>{resultado.total24h} mL</strong></div>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Fórmula: Déficit = %deshidratación × peso × 10 · Mantenimiento = {especie === "perro" ? "50" : "60"} × peso · Tasa = (déficit + mantenimiento + pérdidas) / 24
        </p>
      </CardContent>
    </Card>
  )
}
