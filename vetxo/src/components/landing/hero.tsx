"use client"

import Link from "next/link"
import { ArrowRight, Syringe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slideshow } from "@/components/landing/slideshow"

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/3 blur-3xl pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
            <Syringe className="h-3.5 w-3.5" />
            Plataforma todo-en-uno para clínicas veterinarias
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
            La gestión que tu clínica necesita,{" "}
            <span className="text-primary">el cuidado que merecen</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            Desde historiales clínicos hasta control de inventario y citas. Vetxo centraliza
            toda la información de tu clínica en una plataforma moderna, rápida y segura.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/registro">
              <Button size="lg" className="w-full sm:w-auto gap-2">
                Comenzar Gratis <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                Ver Funcionalidades
              </Button>
            </a>
          </div>
        </div>

        <div className="mt-16 mx-auto max-w-5xl">
          <Slideshow />
        </div>
      </div>
    </section>
  )
}
