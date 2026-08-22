"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { CalendarDays, Calculator } from "lucide-react"

export function GestationCalculator() {
  const [fecha, setFecha] = useState("")
  const [especie, setEspecie] = useState<"perro" | "gato">("perro")
  const [resultado, setResultado] = useState<{ fechaParto: string; dias: number; trimestres: string[] } | null>(null)

  function calcular() {
    if (!fecha) return
    const f = new Date(fecha)
    const dias = especie === "perro" ? 63 : 65
    const parto = new Date(f)
    parto.setDate(parto.getDate() + dias)

    const t1 = new Date(f)
    t1.setDate(t1.getDate() + Math.round(dias / 3))
    const t2 = new Date(f)
    t2.setDate(t2.getDate() + Math.round((2 * dias) / 3))

    setResultado({
      fechaParto: parto.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }),
      dias,
      trimestres: [t1.toLocaleDateString("es-ES"), t2.toLocaleDateString("es-ES")],
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CalendarDays className="h-5 w-5 text-primary" />
          Fecha de Parto
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Fecha de cruza / LH</Label>
            <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Especie</Label>
            <Select value={especie} onValueChange={(v) => v && setEspecie(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="perro">Perra (63 días)</SelectItem>
                <SelectItem value="gato">Gata (65 días)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={calcular} className="w-full gap-2" disabled={!fecha}>
          <Calculator className="h-4 w-4" />
          Calcular Fecha Probable de Parto
        </Button>
        {resultado && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
            <p className="text-xs text-muted-foreground">Fecha probable de parto</p>
            <p className="text-2xl font-bold text-primary">{resultado.fechaParto}</p>
            <p className="text-sm text-muted-foreground">Gestación: {resultado.dias} días</p>
            <div className="border-t border-border/50 pt-2 grid gap-1 text-xs text-muted-foreground">
              <p>Fin 1<sup>er</sup> tercio: {resultado.trimestres[0]}</p>
              <p>Fin 2<sup>do</sup> tercio: {resultado.trimestres[1]}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
