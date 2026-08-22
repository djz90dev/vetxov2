"use client"
import { useState } from "react"
import { ArrowRightLeft, Loader2 } from "lucide-react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/error-utils"
import { useSedes } from "@/hooks/queries/use-sedes"
import { useMedications } from "@/hooks/queries/use-medications"
import { useTransferStock } from "@/hooks/queries/use-stock"
import { useActiveSedeId } from "@/hooks/use-active-sede"
import type { MedicamentoAPI } from "@/types/api"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function StockTransferDialog({ open, onOpenChange }: Props) {
  const activeSedeId = useActiveSedeId()
  const { data: sedes } = useSedes()
  const { data: medsRes } = useMedications({ activo: "true", limit: 200 })
  const transferMutation = useTransferStock()

  const [medicamentoId, setMedicamentoId] = useState("")
  const [sedeDestinoId, setSedeDestinoId] = useState("")
  const [cantidad, setCantidad] = useState("")
  const [motivo, setMotivo] = useState("")

  const medicamentos: MedicamentoAPI[] = medsRes?.data?.data ?? []
  const activeSede = sedes?.find(s => s.id === activeSedeId)
  const destinoSedes = sedes?.filter(s => s.id !== activeSedeId && s.activo) ?? []

  function handleTransfer() {
    if (!activeSedeId || !medicamentoId || !sedeDestinoId || !cantidad) {
      toast.error("Completa todos los campos obligatorios")
      return
    }
    const qty = parseInt(cantidad)
    if (qty <= 0) {
      toast.error("La cantidad debe ser mayor a 0")
      return
    }
    transferMutation.mutate(
      {
        medicamentoId,
        sedeOrigenId: activeSedeId,
        sedeDestinoId,
        cantidad: qty,
        motivo: motivo || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Transferencia realizada")
          onOpenChange(false)
          setMedicamentoId("")
          setSedeDestinoId("")
          setCantidad("")
          setMotivo("")
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Error al transferir")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            Transferir Stock
          </DialogTitle>
          <DialogDescription>
            Transfiere medicamentos de <strong>{activeSede?.nombre ?? "esta sede"}</strong> a otra sede
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Medicamento *</Label>
            <Select value={medicamentoId} onValueChange={v => setMedicamentoId(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar medicamento" />
              </SelectTrigger>
              <SelectContent>
                {medicamentos.map(m => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nombre} — {m.presentacion}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Sede destino *</Label>
            <Select value={sedeDestinoId} onValueChange={v => setSedeDestinoId(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar destino" />
              </SelectTrigger>
              <SelectContent>
                {destinoSedes.map(s => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Cantidad *</Label>
            <Input
              type="number"
              min={1}
              placeholder="0"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Motivo (opcional)</Label>
            <Textarea
              placeholder="Ej: Reabastecimiento mensual"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={handleTransfer}
            disabled={transferMutation.isPending || !medicamentoId || !sedeDestinoId || !cantidad}
          >
            {transferMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Transferir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
