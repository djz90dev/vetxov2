"use client"

import { useState } from "react"
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js"
import { useChangePlan } from "@/hooks/queries/use-clinic-config"
import { plansService } from "@/services/clinic-config.service"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

interface PayPalButtonProps {
  planId: string
  amount: number
  onSuccess?: () => void
}

export function PayPalButton({ planId, amount, onSuccess }: PayPalButtonProps) {
  const [loading, setLoading] = useState(false)
  const changePlan = useChangePlan()

  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || ""

  if (!clientId) {
    return (
      <p className="text-xs text-muted-foreground">
        PayPal no está configurado. Contacta al administrador.
      </p>
    )
  }

  return (
    <PayPalScriptProvider options={{ clientId, currency: "USD" }}>
      <PayPalButtons
        style={{ layout: "vertical", shape: "rect" }}
        createOrder={async () => {
          setLoading(true)
          try {
            const res = await plansService.createPayPalOrder(amount, planId)
            return res.data.orderId
          } catch {
            toast.error("Error al crear la orden de PayPal")
            throw new Error("Order creation failed")
          } finally {
            setLoading(false)
          }
        }}
        onApprove={async (data) => {
          setLoading(true)
          try {
            await plansService.capturePayPalOrder(data.orderID, planId)
            toast.success("Pago exitoso! Bienvenido a " + planId)
            onSuccess?.()
          } catch {
            toast.error("Error al procesar el pago")
          } finally {
            setLoading(false)
          }
        }}
        onError={() => {
          toast.error("Error al procesar el pago con PayPal")
        }}
      />
      {loading && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Procesando pago...
        </div>
      )}
    </PayPalScriptProvider>
  )
}
