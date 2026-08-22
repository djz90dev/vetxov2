"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  PawPrint,
  Calendar,
  FileText,
  Pill,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Syringe,
  ScrollText,
  Wrench,
  Puzzle,
  Apple,
  Scissors,
  Bed,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAuthStore } from "@/stores/auth-store"
import { imageUrl } from "@/lib/image-url"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { useModulos } from "@/hooks/queries/use-modulos"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  featureKey?: string
}

const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Pacientes", href: "/pacientes", icon: PawPrint },
  { title: "Historiales", href: "/historiales", icon: FileText },
  { title: "Citas", href: "/citas", icon: Calendar },
  { title: "Calculadoras", href: "/calculadoras", icon: Wrench, featureKey: "herramientas" },
  { title: "Dietas", href: "/dietas", icon: Apple, featureKey: "dietas" },
  { title: "Peluquería", href: "/peluqueria", icon: Scissors, featureKey: "peluqueria" },
  { title: "Hospitalización", href: "/hospitalizaciones", icon: Bed, featureKey: "hospitalizacion" },
  { title: "Medicamentos", href: "/medicamentos", icon: Pill },
  { title: "Usuarios", href: "/usuarios", icon: Users },
  { title: "Auditoría", href: "/auditoria", icon: ScrollText },
  { title: "Plugins", href: "/plugins", icon: Puzzle },
  { title: "Configuraciones", href: "/configuraciones", icon: Settings },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase()
}

function NavContent({
  collapsed,
  onToggle,
  onMobileClose,
}: {
  collapsed: boolean
  onToggle: () => void
  onMobileClose: () => void
}) {
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const { canAccess } = usePlanFeatures()
  const { data: modulosRes } = useModulos()
  const modulosActivos: string[] = modulosRes?.data?.activos ?? []
  const initials = user ? getInitials(user.nombre) : "?"
  const isAdmin = user?.rol === "ADMIN" || user?.rol === "OWNER"
  const visibleItems = navItems.filter((item) => {
    if (item.featureKey && !modulosActivos.includes(item.featureKey)) return false
    if (item.href === "/medicamentos") return canAccess("medicamentos")
    if (item.href === "/auditoria") return isAdmin
    return true
  })

  return (
    <div className="flex h-full flex-col">
      <div className={cn(
        "flex h-16 items-center border-b border-sidebar-border px-4",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && (
          <Link href="/dashboard">
            <img src="/images/vetxo_new.png" alt="Vetxo" className="h-8 w-auto object-contain dark:hidden" />
            <img src="/images/vetxo_new_white.png" alt="Vetxo" className="hidden h-8 w-auto object-contain dark:block" />
          </Link>
        )}
        {collapsed && (
          <Link href="/dashboard">
            <img src="/images/vetxo_new.png" alt="Vetxo" className="h-6 w-auto object-contain dark:hidden" />
            <img src="/images/vetxo_new_white.png" alt="Vetxo" className="hidden h-6 w-auto object-contain dark:block" />
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className={cn(
            "hidden lg:flex h-8 w-8 text-sidebar-foreground/60 hover:text-sidebar-foreground",
            collapsed && "absolute -right-3 top-5 z-50 h-6 w-6 rounded-full border border-sidebar-border bg-sidebar shadow-sm"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          const Icon = item.icon

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-lg transition-colors relative",
                      isActive
                        ? "text-primary before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-0.5 before:rounded-full before:bg-primary"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="font-sans">
                  {item.title}
                </TooltipContent>
              </Tooltip>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors relative",
                isActive
                  ? "text-primary bg-primary/5 before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-0.5 before:rounded-full before:bg-primary"
                  : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {item.title}
            </Link>
          )
        })}
      </nav>

      <Separator className="bg-sidebar-border" />

      <div className={cn("p-3", collapsed && "flex justify-center")}>
        {collapsed ? (
          <Link href="/perfil" onClick={onMobileClose}>
            <Avatar className="h-9 w-9 border border-sidebar-border">
              <AvatarImage src={imageUrl(user?.avatar)} alt={user?.nombre} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Link>
        ) : (
          <Link
            href="/perfil"
            onClick={onMobileClose}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            )}
          >
            <Avatar className="h-8 w-8 border border-sidebar-border">
              <AvatarImage src={imageUrl(user?.avatar)} alt={user?.nombre} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.nombre ?? "Usuario"}</p>
              <p className="text-[11px] text-sidebar-foreground/40 truncate">Ver perfil</p>
            </div>
          </Link>
        )}
      </div>
    </div>
  )
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
          collapsed ? "lg:w-16" : "lg:w-60"
        )}
      >
        <NavContent collapsed={collapsed} onToggle={onToggle} onMobileClose={onMobileClose} />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-60 bg-sidebar border-r border-sidebar-border transform transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <NavContent collapsed={collapsed} onToggle={onToggle} onMobileClose={onMobileClose} />
      </aside>
    </>
  )
}
