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

export function TransfusionCalculator() {
  const [peso, setPeso] = useState("")
  const [especie, setEspecie] = useState<"perro" | "gato">("perro")
  const [pcvActual, setPcvActual] = useState("")
  const [pcvDeseado, setPcvDeseado] = useState("")
  const [pcvDonante, setPcvDonante] = useState("")
  const [resultado, setResultado] = useState<{ volumen: number; pcvDonanteUsado: number } | null>(null)

  function calcular() {
    const p = parseFloat(peso)
    const pa = parseFloat(pcvActual)
    const pd = parseFloat(pcvDeseado)
    const pdon = parseFloat(pcvDonante) || 40
    if (!p || !pa || !pd || p <= 0 || pa <= 0 || pd <= 0 || pa >= pd) return

    const volSanguineo = especie === "perro" ? 90 : 60
    const volumen = (volSanguineo * p * (pd - pa)) / pdon

    setResultado({ volumen: Math.round(volumen), pcvDonanteUsado: Math.round(pdon) })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Droplets className="h-5 w-5 text-red-500" />
          Transfusión Sanguínea
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Peso (kg)</Label>
            <Input type="number" min="0" step="0.1" placeholder="20" value={peso} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Especie</Label>
            <Select value={especie} onValueChange={(v) => v && setEspecie(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="perro">Perro (VSC 90 mL/kg)</SelectItem>
                <SelectItem value="gato">Gato (VSC 60 mL/kg)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>PCV donante (%)</Label>
            <Input type="number" min="0" max="60" step="1" placeholder="40" value={pcvDonante} onChange={(e) => setPcvDonante(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>PCV actual (%)</Label>
            <Input type="number" min="0" max="60" step="1" placeholder="15" value={pcvActual} onChange={(e) => setPcvActual(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>PCV deseado (%)</Label>
            <Input type="number" min="0" max="60" step="1" placeholder="30" value={pcvDeseado} onChange={(e) => setPcvDeseado(e.target.value)} />
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!peso || !pcvActual || !pcvDeseado}>
          <Calculator className="h-4 w-4" />
          Calcular Volumen de Transfusión
        </Button>
        {resultado && (
          <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950 p-4 space-y-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Volumen a transfundir</p>
                <p className="text-3xl font-bold text-red-600 dark:text-red-400">{resultado.volumen} mL</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">PCV donante</p>
                <p className="text-xl font-bold">{resultado.pcvDonanteUsado}%</p>
              </div>
            </div>
            <div className="border-t border-red-200 dark:border-red-800 pt-2 text-xs text-muted-foreground">
              Velocidad: 5 mL/kg/h primeras 30 min · luego 10–20 mL/kg/h
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Fórmula: Vol = (VSC × peso × (PCVdeseado − PCVactual)) / PCVdonante · VSC perro=90, gato=60
        </p>
      </CardContent>
    </Card>
  )
}
