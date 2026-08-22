import { apiClient } from "@/lib/api-client"

export const uploadService = {
  avatar: (file: File) => {
    const fd = new FormData()
    fd.append("file", file)
    return apiClient.post<{ url: string }>("/upload/avatar", fd)
  },

  logo: (file: File) => {
    const fd = new FormData()
    fd.append("file", file)
    return apiClient.post<{ url: string }>("/upload/logo", fd)
  },

  foto: (pacienteId: string, file: File) => {
    const fd = new FormData()
    fd.append("file", file)
    return apiClient.post<{ url: string }>(`/upload/foto/${pacienteId}`, fd)
  },
}
