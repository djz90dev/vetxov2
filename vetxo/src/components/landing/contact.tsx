"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Mail, MapPin, Phone, Send, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

export function Contact() {
  const [form, setForm] = useState({ nombre: "", email: "", clinica: "", telefono: "", mensaje: "" })
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nombre || !form.email || !form.mensaje) {
      toast.error("Completa los campos obligatorios")
      return
    }
    setLoading(true)
    // Simula envío — reemplazar con endpoint real
    await new Promise((r) => setTimeout(r, 1000))
    toast.success("Mensaje enviado con éxito. Te contactaremos pronto.")
    setForm({ nombre: "", email: "", clinica: "", telefono: "", mensaje: "" })
    setLoading(false)
  }

  return (
    <section id="contact" className="scroll-mt-20 relative bg-gradient-to-b from-background to-muted/20">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-primary/[0.02] blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-6 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center mb-14">
          <h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
            ¿Listo para transformar tu clínica?
          </h2>
          <p className="mt-4 text-muted-foreground">
            Cuéntanos sobre tu clínica y te mostraremos cómo Vetxo puede ayudarte.
          </p>
        </div>

        <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-8">
            <div>
              <h3 className="font-heading text-xl font-semibold mb-4">Hablemos</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                ¿Tienes preguntas sobre los planes, necesitas una demo personalizada
                o quieres saber cómo migrar tu clínica a Vetxo? Estamos aquí para ayudarte.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground">contacto@vetxo.com</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <Phone className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Teléfono</p>
                  <p className="text-muted-foreground">+51 999 888 777</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Ubicación</p>
                  <p className="text-muted-foreground">Caracas, Venezuela</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border/50 bg-white dark:bg-card shadow-sm p-6 md:p-8">
            <h3 className="font-heading text-lg font-semibold mb-6">Envíanos un mensaje</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input id="nombre" name="nombre" value={form.nombre} onChange={handleChange} placeholder="Tu nombre" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="correo@ejemplo.com" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="clinica">Clínica</Label>
                  <Input id="clinica" name="clinica" value={form.clinica} onChange={handleChange} placeholder="Nombre de tu clínica" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono</Label>
                  <Input id="telefono" name="telefono" value={form.telefono} onChange={handleChange} placeholder="+51 999 888 777" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="mensaje">Mensaje *</Label>
                <Textarea id="mensaje" name="mensaje" value={form.mensaje} onChange={handleChange} placeholder="Cuéntanos sobre tu clínica y qué necesitas..." rows={4} />
              </div>
              <Button type="submit" className="w-full gap-2" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {loading ? "Enviando..." : "Enviar mensaje"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
