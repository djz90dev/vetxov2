"use client"

import { MapPin, Check } from "lucide-react"
import { useSedeStore } from "@/stores/sede-store"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function SedeSelector() {
  const { activeSedeId, sedes, setActiveSede } = useSedeStore()

  if (sedes.length <= 1) return null

  const activeSede = sedes.find((s) => s.sedeId === activeSedeId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground" />}>
          <MapPin className="h-3.5 w-3.5" />
          <span className="max-w-[120px] truncate">
            {activeSede?.nombre ?? "Seleccionar sede"}
          </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {sedes.map((sede) => (
          <DropdownMenuItem
            key={sede.sedeId}
            onClick={() => setActiveSede(sede.sedeId)}
            className={cn(
              "flex items-center gap-2 cursor-pointer",
              sede.sedeId === activeSedeId && "bg-accent"
            )}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{sede.nombre}</p>
              {sede.direccion && (
                <p className="text-xs text-muted-foreground truncate">
                  {sede.direccion}
                </p>
              )}
            </div>
            {sede.sedeId === activeSedeId && (
              <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
