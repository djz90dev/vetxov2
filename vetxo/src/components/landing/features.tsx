import {
  PawPrint, Calendar, FileText, Pill, Users, Bell, FileDown, Timeline,
} from "lucide-react"

const features = [
  {
    icon: PawPrint,
    title: "Gestión de Pacientes",
    description: "Registra y administra toda la información de tus pacientes: historial clínico, peso, vacunas, propietario y más.",
  },
  {
    icon: Calendar,
    title: "Agenda de Citas",
    description: "Calendario interactivo con vista diaria, semanal y mensual. Controla el flujo de pacientes con bloques de 30 minutos.",
  },
  {
    icon: FileText,
    title: "Historiales Clínicos",
    description: "Registro completo de visitas, diagnósticos, tratamientos y prescripciones. Todo el historial en un solo lugar con línea de tiempo.",
  },
  {
    icon: Pill,
    title: "Inventario de Medicamentos",
    description: "Control de stock con alertas automáticas cuando un medicamento está por debajo del mínimo. Precios y fechas de expiración.",
  },
  {
    icon: Users,
    title: "Gestión de Usuarios",
    description: "Roles y permisos: Super Admin, Administrador y Veterinario. Cada uno con el nivel de acceso adecuado.",
  },
  {
    icon: Bell,
    title: "Recordatorios Inteligentes",
    description: "Detección automática de vacunas, desparasitaciones y seguimientos. Alertas de próximos vencimientos y eventos.",
  },
  {
    icon: FileDown,
    title: "Exportación a PDF",
    description: "Genera informes profesionales listos para imprimir o compartir con los dueños. Reportes completos con datos del paciente.",
  },
  {
    icon: Timeline,
    title: "Línea de Tiempo",
    description: "Visualiza la evolución completa del paciente: visitas, tratamientos y prescripciones ordenados cronológicamente.",
  },
]

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-muted/20">
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center mb-14">
          <h2 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
            Todo lo que tu clínica necesita
          </h2>
          <p className="mt-4 text-muted-foreground">
            Una plataforma integrada que simplifica cada aspecto de la gestión veterinaria.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-xl border border-border/50 bg-card p-6 transition-all hover:border-primary/20 hover:shadow-md hover:shadow-primary/5"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-heading font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
