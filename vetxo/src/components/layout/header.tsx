"use client"

import { useState, useEffect, useRef } from "react"
import { useTheme } from "next-themes"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  Menu,
  Search,
  Moon,
  Sun,
  Bell,
  Syringe,
  Calendar,
  Pill,
  PawPrint,
  Users,
  FileText,
  Stethoscope,
  Loader2,
  Apple,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { useAuthStore } from "@/stores/auth-store"
import { SedeSelector } from "@/components/layout/sede-selector"
import { useDashboardStats } from "@/hooks/queries/use-dashboard"
import { useNotificaciones, useContarNotificaciones, useMarcarLeida } from "@/hooks/queries/use-notificaciones"
import { useCumplirRecordatorio } from "@/hooks/queries/use-recordatorios"
import { useSearch } from "@/hooks/queries/use-search"
import { imageUrl } from "@/lib/image-url"

interface HeaderProps {
  onMenuClick: () => void
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/pacientes": "Pacientes",
  "/citas": "Citas",
  "/historiales": "Historiales",
  "/medicamentos": "Medicamentos",
  "/usuarios": "Usuarios",
  "/auditoria": "Auditoría",
  "/configuraciones": "Configuraciones",
  "/perfil": "Perfil",
  "/plugins": "Plugins",
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase()
}

const roleLabels: Record<string, string> = {
  OWNER: "Dueño",
  ADMIN: "Administrador",
  VETERINARIO: "Veterinario",
}

export function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuthStore()
  const { data: statsRes } = useDashboardStats()
  const { data: notificaciones } = useNotificaciones()
  const { data: notifCount } = useContarNotificaciones()
  const marcarLeida = useMarcarLeida()
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const searchRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { data: searchRes, isLoading: searchLoading } = useSearch(debouncedQuery)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
      if (e.key === "Escape" && searchOpen) {
        setSearchOpen(false)
        searchInputRef.current?.blur()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [searchOpen])

  const stats = statsRes?.data

  const title = Object.entries(pageTitles).find(
    ([path]) => pathname === path || pathname.startsWith(path + "/")
  )?.[1] ?? "Dashboard"

  const userName = user?.nombre ?? "Usuario"
  const userRol = user?.rol ? roleLabels[user.rol] ?? user.rol : ""
  const initials = getInitials(userName)

  const totalNotifications = notifCount ?? 0
  const hasAnyResults = debouncedQuery.length >= 2 && !!searchRes?.data && (
    searchRes.data.pacientes.length > 0 ||
    searchRes.data.historiales.length > 0 ||
    searchRes.data.medicamentos.length > 0 ||
    searchRes.data.usuarios.length > 0 ||
    searchRes.data.visitas.length > 0 ||
    searchRes.data.tratamientos.length > 0 ||
    searchRes.data.prescripciones.length > 0 ||
    searchRes.data.dietas.length > 0
  )

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-sidebar-border bg-sidebar px-4 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex items-center gap-3">
        <h1 className="font-heading text-lg font-semibold text-sidebar-foreground">
          {title}
        </h1>
        <SedeSelector />
      </div>

      <div className="flex-1" />

      <div className="hidden md:flex relative max-w-xs flex-1" ref={searchRef}>
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sidebar-foreground/40 z-10" />
        <Input
          ref={searchInputRef}
          placeholder="Buscar en todo..."
          className="pl-9 h-9 bg-sidebar-accent/50 border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/40"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (e.target.value) setSearchOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && searchQuery.trim()) {
              router.push(`/pacientes?search=${encodeURIComponent(searchQuery.trim())}`)
              setSearchOpen(false)
              setSearchQuery("")
            }
          }}
          onFocus={() => {
            if (searchQuery.trim()) setSearchOpen(true)
          }}
        />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 items-center gap-1 rounded border border-sidebar-border bg-sidebar-accent/50 px-1.5 text-[10px] font-medium text-sidebar-foreground/40">
          /
        </kbd>
        {searchOpen && (
          <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-lg border border-border bg-popover text-popover-foreground shadow-md">
            {searchLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : debouncedQuery.length < 2 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Escribe al menos 2 caracteres
              </div>
            ) : !hasAnyResults ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Sin resultados para &ldquo;{debouncedQuery}&rdquo;
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {searchRes!.data!.pacientes!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-3 pb-1.5">
                      <PawPrint className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pacientes</span>
                    </div>
                    {searchRes!.data!.pacientes!.map((p) => (
                      <button key={p.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/pacientes/${p.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><PawPrint className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{p.nombre}</p><p className="text-xs text-muted-foreground truncate">{p.dueno} · {p.especie}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.historiales!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Historiales</span>
                    </div>
                    {searchRes!.data!.historiales!.map((h) => (
                      <button key={h.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/historiales/${h.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><FileText className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{h.pacienteNombre}</p><p className="text-xs text-muted-foreground truncate">{h.especie} · {h.raza}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.medicamentos!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <Pill className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Medicamentos</span>
                    </div>
                    {searchRes!.data!.medicamentos!.map((m) => (
                      <button key={m.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/medicamentos/${m.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><Pill className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{m.nombre}</p><p className="text-xs text-muted-foreground truncate">{m.presentacion}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.usuarios!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Usuarios</span>
                    </div>
                    {searchRes!.data!.usuarios!.map((u) => (
                      <button key={u.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/usuarios/${u.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><Users className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{u.nombre}</p><p className="text-xs text-muted-foreground truncate">{u.email}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.visitas!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <Stethoscope className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Visitas</span>
                    </div>
                    {searchRes!.data!.visitas!.map((v) => (
                      <button key={v.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/historiales/${v.historialId}/visitas/${v.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><Stethoscope className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{v.motivo}</p><p className="text-xs text-muted-foreground truncate">{v.veterinarioNombre} · {new Date(v.fecha).toLocaleDateString("es-ES")}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.tratamientos!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <Syringe className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tratamientos</span>
                    </div>
                    {searchRes!.data!.tratamientos!.map((t) => (
                      <button key={t.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/historiales/${t.historialId}/tratamientos/${t.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><Syringe className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{t.medicamentoNombre}</p><p className="text-xs text-muted-foreground truncate">{t.dosis} · {t.estado}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.prescripciones!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Prescripciones</span>
                    </div>
                    {searchRes!.data!.prescripciones!.map((p) => (
                      <button key={p.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/historiales/${p.historialId}/prescripciones/${p.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><FileText className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{p.pacienteNombre}</p><p className="text-xs text-muted-foreground truncate">{p.veterinarioNombre}</p></div>
                      </button>
                    ))}
                  </>
                )}
                {searchRes!.data!.dietas!.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1.5">
                      <Apple className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Dietas</span>
                    </div>
                    {searchRes!.data!.dietas!.map((d) => (
                      <button key={d.id} type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50" onClick={() => { router.push(`/dietas/${d.id}`); setSearchOpen(false); setSearchQuery("") }}>
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10"><Apple className="h-3.5 w-3.5 text-primary" /></div>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{d.nombre}</p><p className="text-xs text-muted-foreground truncate">{d.pacienteNombre} · {d.pacienteDueno}</p></div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="relative text-sidebar-foreground/60 hover:text-sidebar-foreground"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        <Sun className={cn(
          "h-5 w-5 transition-all",
          theme === "dark" ? "rotate-90 scale-0" : "rotate-0 scale-100"
        )} />
        <Moon className={cn(
          "absolute h-5 w-5 transition-all",
          theme === "dark" ? "rotate-0 scale-100" : "-rotate-90 scale-0"
        )} />
        <span className="sr-only">Cambiar tema</span>
      </Button>

      <Popover open={notifOpen} onOpenChange={setNotifOpen}>
        <PopoverTrigger render={<Button variant="ghost" size="icon" className="relative text-sidebar-foreground/60 hover:text-sidebar-foreground" />}>
          <Bell className="h-5 w-5" />
          {totalNotifications > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
              {totalNotifications > 9 ? "9+" : totalNotifications}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="end">
          <div className="p-3">
            <p className="text-sm font-medium">Notificaciones</p>
            <p className="text-xs text-muted-foreground">
              {totalNotifications === 0
                ? "No hay notificaciones pendientes"
                : `Tienes ${totalNotifications} notificación${totalNotifications !== 1 ? "es" : ""}`}
            </p>
          </div>
          <Separator />
          <div className="max-h-80 overflow-y-auto">
            {notificaciones && notificaciones.length > 0 ? (
              notificaciones.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/50"
                  onClick={() => {
                    if (!n.leida) marcarLeida.mutate(n.id)
                    if (n.link) router.push(n.link)
                    setNotifOpen(false)
                  }}
                >
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${!n.leida ? "bg-primary/10" : "bg-muted"}`}>
                      {n.tipo === "recordatorio" ? <Calendar className="h-4 w-4 text-primary" /> :
                       n.tipo === "stock_bajo" ? <Pill className="h-4 w-4 text-destructive" /> :
                       n.tipo === "cita_proxima" ? <Calendar className="h-4 w-4 text-amber-500" /> :
                       <Bell className="h-4 w-4 text-amber-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={`text-sm ${!n.leida ? "font-medium" : "text-muted-foreground"}`}>{n.titulo}</p>
                      {!n.leida && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                    </div>
                    {n.mensaje && <p className="text-xs text-muted-foreground truncate">{n.mensaje}</p>}
                  </div>
                </button>
              ))
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Todo al día
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" className="relative h-9 w-9 rounded-full" />}>
          <Avatar className="h-9 w-9">
            <AvatarImage src={imageUrl(user?.avatar)} alt={userName} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 font-sans" align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="font-medium">{userName}</span>
                <span className="text-xs font-normal text-muted-foreground">{userRol}</span>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push("/perfil")}>
            Mi Perfil
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/configuraciones")}>
            Configuraciones
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
            Cerrar Sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
