import Link from "next/link"
import { Syringe } from "lucide-react"

const footerLinks = [
  {
    title: "Producto",
    links: [
      { label: "Funcionalidades", href: "#features" },
      { label: "Planes", href: "#pricing" },
      { label: "Contacto", href: "#contact" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { label: "Iniciar Sesión", href: "/login" },
      { label: "Registrarse", href: "/registro" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Términos del Servicio", href: "#" },
      { label: "Política de Privacidad", href: "#" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="border-t border-border/50 bg-white dark:bg-card">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <img src="/images/vetxo_new.png" alt="Vetxo" className="h-8 w-auto object-contain dark:hidden" />
              <img src="/images/vetxo_new_white.png" alt="Vetxo" className="hidden h-8 w-auto object-contain dark:block" />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              La plataforma de gestión veterinaria más completa para clínicas en Perú y Latinoamérica.
            </p>
          </div>
          {footerLinks.map((group) => (
            <div key={group.title}>
              <h4 className="text-sm font-semibold mb-3">{group.title}</h4>
              <ul className="space-y-2">
                {group.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Vetxo. Todos los derechos reservados.</p>
          <p>Hecho con cuidado para clínicas veterinarias</p>
        </div>
      </div>
    </footer>
  )
}
