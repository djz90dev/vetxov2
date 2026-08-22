"use client"

import { create } from "zustand"

interface UIState {
  sidebarCollapsed: boolean
  isGlobalLoading: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setGlobalLoading: (loading: boolean) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  isGlobalLoading: false,

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  setGlobalLoading: (loading) => set({ isGlobalLoading: loading }),
}))
