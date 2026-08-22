"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/auth-store"
import { apiClient } from "@/lib/api-client"
import { Loader2 } from "lucide-react"

export default function AuthCallbackPage() {
  const router = useRouter()
  const setTokens = useAuthStore((s) => s.setTokens)
  const updateUser = useAuthStore((s) => s.updateUser)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash.substring(1)
    const params = new URLSearchParams(hash)
    const accessToken = params.get("accessToken")
    const refreshToken = params.get("refreshToken")
    const setupRequired = params.get("setupRequired")

    if (!accessToken || !refreshToken) {
      setError("No se recibieron las credenciales de Google.")
      return
    }

    setTokens(accessToken, refreshToken)

    const stored = JSON.parse(localStorage.getItem("vetxo-auth") || "{}")
    stored.accessToken = accessToken
    stored.refreshToken = refreshToken
    localStorage.setItem("vetxo-auth", JSON.stringify(stored))

    apiClient.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`

    apiClient.get("/auth/profile").then(({ data }) => {
      stored.user = data
      localStorage.setItem("vetxo-auth", JSON.stringify(stored))
      updateUser(data)
      router.push(setupRequired === "true" ? "/dashboard?setup=1" : "/dashboard")
    }).catch(() => {
      setError("Error al obtener el perfil del usuario.")
    })
  }, [setTokens, updateUser, router])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-destructive">{error}</p>
          <button
            onClick={() => router.push("/login")}
            className="text-sm text-primary hover:underline"
          >
            Volver al inicio de sesión
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-4">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Iniciando sesión con Google...</p>
      </div>
    </div>
  )
}
