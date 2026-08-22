import { apiClient } from "@/lib/api-client"
import type { User, LoginResponse, RefreshResponse } from "@/types/api"

export const authService = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>("/auth/login", { email, password }),

  register: (data: { email: string; password: string; nombre: string }) =>
    apiClient.post<LoginResponse>("/auth/register", data),

  refresh: (refreshToken: string) =>
    apiClient.post<RefreshResponse>("/auth/refresh", { refreshToken }),

  getProfile: () => apiClient.get<User>("/auth/profile"),

  forgotPassword: (email: string) =>
    apiClient.post("/auth/forgot-password", { email }),

  resetPassword: (token: string, password: string) =>
    apiClient.post("/auth/reset-password", { token, password }),

  updateProfile: (data: Partial<User>) =>
    apiClient.patch<User>("/auth/profile", data),
}
