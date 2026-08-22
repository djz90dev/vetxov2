"use client"

import { useState } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { Syringe } from "lucide-react"

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="h-screen bg-background flex overflow-hidden print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
      </div>
      <div
        className={`flex flex-1 flex-col transition-all duration-300 min-w-0 ${
          collapsed ? "lg:ml-16" : "lg:ml-60"
        } print:ml-0`}
      >
        <div className="print:hidden">
          <Header onMenuClick={() => setMobileOpen(true)} />
        </div>
        <main className="flex-1 overflow-y-auto min-h-0 bg-muted print:overflow-visible print:flex-none">
          {children}
        </main>
        <footer className="print:hidden border-t border-sidebar-border bg-sidebar">
          <div className="p-3">
            <div className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Syringe className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Vetxo Platform</p>
                  <p className="text-[11px] text-sidebar-foreground/40">Panel de administración</p>
                </div>
              </div>
              <span className="font-mono text-[11px] text-sidebar-foreground/40">v2.4.0</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
