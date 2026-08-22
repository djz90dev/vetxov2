export function getApiErrorMessage(error: unknown, fallback = "Error inesperado"): string {
  if (error && typeof error === "object") {
    const err = error as Record<string, unknown>
    const response = err.response as Record<string, unknown> | undefined
    if (response?.data) {
      const data = response.data as Record<string, unknown>
      if (typeof data.message === "string") return data.message
      if (Array.isArray(data.message)) return data.message.join(", ")
      if (typeof data.error === "string") return data.error
    }
    if (err.message && typeof err.message === "string") return err.message
  }
  return fallback
}
