"use client"

import { create } from "zustand"
import { apiClient } from "@/lib/api-client"
import { useSedeStore } from "@/stores/sede-store"
import { queryClient } from "@/components/providers"
import type { User, LoginResponse, RefreshResponse } from "@/types/api"

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isLoading: boolean
  error: string | null

  login: (email: string, password: string) => Promise<void>
  register: (data: { email: string; password: string; nombre: string; apellido: string; clinica: string }) => Promise<void>
  logout: () => void
  refreshAccessToken: () => Promise<void>
  loadFromStorage: () => void
  clearError: () => void
  setTokens: (accessToken: string, refreshToken: string) => void
  updateUser: (data: Partial<User>) => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  error: null,

  loadFromStorage: () => {
    const stored = localStorage.getItem("vetxo-auth")
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        set({
          user: parsed.user,
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken,
        })
        if (parsed.user?.sedes) {
          useSedeStore.getState().setSedes(parsed.user.sedes)
        }
      } catch {
        localStorage.removeItem("vetxo-auth")
      }
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await apiClient.post<LoginResponse>("/auth/login", {
        email,
        password,
      })
      localStorage.setItem(
        "vetxo-auth",
        JSON.stringify({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        })
      )
      set({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        isLoading: false,
        error: null,
      })
      queryClient.clear()
      if (data.user?.sedes) {
        useSedeStore.getState().setSedes(data.user.sedes)
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Object &&
        "response" in err &&
        err.response instanceof Object &&
        "data" in err.response
          ? (err.response.data as { message?: string | string[] }).message ??
            "Error al iniciar sesión"
          : "Error de conexión con el servidor"
      const errorMsg = Array.isArray(msg) ? msg.join(", ") : msg
      set({ isLoading: false, error: errorMsg, user: null, accessToken: null, refreshToken: null })
      throw new Error(errorMsg)
    }
  },

  register: async (data: { email: string; password: string; nombre: string; apellido: string; clinica: string }) => {
    set({ isLoading: true, error: null })
    try {
      const res = await apiClient.post<LoginResponse>("/auth/register", data)
      localStorage.setItem(
        "vetxo-auth",
        JSON.stringify({
          user: res.data.user,
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
        })
      )
      set({
        user: res.data.user,
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        isLoading: false,
        error: null,
      })
      queryClient.clear()
    } catch (err: unknown) {
      const msg =
        err instanceof Object &&
        "response" in err &&
        err.response instanceof Object &&
        "data" in err.response
          ? (err.response.data as { message?: string | string[] }).message ??
            "Error al registrarse"
          : "Error de conexión con el servidor"
      const errorMsg = Array.isArray(msg) ? msg.join(", ") : msg
      set({ isLoading: false, error: errorMsg, user: null, accessToken: null, refreshToken: null })
      throw new Error(errorMsg)
    }
  },

  logout: () => {
    localStorage.removeItem("vetxo-auth")
    set({ user: null, accessToken: null, refreshToken: null, error: null })
    useSedeStore.getState().setSedes([])
    queryClient.clear()
  },

  refreshAccessToken: async () => {
    const currentRefreshToken = get().refreshToken
    if (!currentRefreshToken) {
      get().logout()
      return
    }
    try {
      const { data } = await apiClient.post<RefreshResponse>("/auth/refresh", {
        refreshToken: currentRefreshToken,
      })
      const stored = JSON.parse(localStorage.getItem("vetxo-auth") || "{}")
      stored.accessToken = data.accessToken
      stored.refreshToken = data.refreshToken
      localStorage.setItem("vetxo-auth", JSON.stringify(stored))
      set({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      })
    } catch {
      get().logout()
    }
  },

  setTokens: (accessToken: string, refreshToken: string) => {
    set({ accessToken, refreshToken })
  },

  updateUser: (data: Partial<User>) => {
    const current = get().user
    const updated = current ? { ...current, ...data } : (data as User)
    const stored = JSON.parse(localStorage.getItem("vetxo-auth") || "{}")
    stored.user = updated
    localStorage.setItem("vetxo-auth", JSON.stringify(stored))
    set({ user: updated })
  },

  clearError: () => set({ error: null }),
}))
