"use client"

import { create } from "zustand"
import type { UserSede } from "@/types/api"

interface SedeState {
  activeSedeId: string | null
  sedes: UserSede[]
  setActiveSede: (sedeId: string | null) => void
  setSedes: (sedes: UserSede[]) => void
  hasMultipleSedes: () => boolean
}

export const useSedeStore = create<SedeState>((set, get) => ({
  activeSedeId: null,
  sedes: [],

  setActiveSede: (sedeId: string | null) => {
    set({ activeSedeId: sedeId })
    if (sedeId) {
      localStorage.setItem("vetxo-sede", sedeId)
    } else {
      localStorage.removeItem("vetxo-sede")
    }
  },

  setSedes: (sedes: UserSede[]) => {
    const current = get().activeSedeId
    set({ sedes })

    if (sedes.length === 0) {
      set({ activeSedeId: null })
      localStorage.removeItem("vetxo-sede")
      return
    }

    if (sedes.length === 1) {
      set({ activeSedeId: sedes[0].sedeId })
      localStorage.setItem("vetxo-sede", sedes[0].sedeId)
      return
    }

    const stored = localStorage.getItem("vetxo-sede")
    if (stored && sedes.some((s) => s.sedeId === stored)) {
      set({ activeSedeId: stored })
    } else {
      set({ activeSedeId: sedes[0].sedeId })
      localStorage.setItem("vetxo-sede", sedes[0].sedeId)
    }
  },

  hasMultipleSedes: () => get().sedes.length > 1,
}))
