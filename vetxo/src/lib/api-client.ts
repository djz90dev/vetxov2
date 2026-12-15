"use client"

import axios from "axios"
import { useAuthStore } from "@/stores/auth-store"

let isRefreshing = false

export const apiClient = axios.create({
  // Sin fallback, `NEXT_PUBLIC_API_URL` indefinida producia baseURL "undefined/api"
  // -> URL relativa -> el navegador pedia a localhost:3000/undefined/api/... -> 404.
  // Mismo default que ya usan next.config.ts e image-url.ts.
  baseURL: `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api`,
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  const { useSedeStore } = require("@/stores/sede-store")
  const sedeId = useSedeStore.getState().activeSedeId
  if (sedeId) {
    config.headers["x-sede-id"] = sedeId
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === "object" && "data" in response.data) {
      response.data = response.data.data
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest?.headers?.Authorization) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && originalRequest?.url?.includes("/auth/refresh")) {
      useAuthStore.getState().logout()
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          const unsubscribe = useAuthStore.subscribe((state) => {
            if (state.accessToken) {
              unsubscribe()
              originalRequest.headers.Authorization = `Bearer ${state.accessToken}`
              resolve(apiClient(originalRequest))
            }
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = useAuthStore.getState().refreshToken
        if (!refreshToken) throw new Error("No refresh token")

        const { data } = await apiClient.post("/auth/refresh", { refreshToken })

        useAuthStore.getState().setTokens(data.accessToken, data.refreshToken)
        const stored = JSON.parse(localStorage.getItem("vetxo-auth") || "{}")
        stored.accessToken = data.accessToken
        stored.refreshToken = data.refreshToken
        localStorage.setItem("vetxo-auth", JSON.stringify(stored))

        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
        return apiClient(originalRequest)
      } catch {
        useAuthStore.getState().logout()
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)
