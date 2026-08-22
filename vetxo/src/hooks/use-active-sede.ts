"use client"

import { useSedeStore } from "@/stores/sede-store"

export function useActiveSedeId(): string | null {
  return useSedeStore((s) => s.activeSedeId)
}
