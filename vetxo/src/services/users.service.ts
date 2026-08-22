import { apiClient } from "@/lib/api-client"
import type { User, PaginatedResponse } from "@/types/api"

export interface UsersFilters {
  page?: number
  limit?: number
  search?: string
  rol?: string
}

export const usersService = {
  list: (filters?: UsersFilters) =>
    apiClient.get<PaginatedResponse<User>>("/users", {
      params: filters,
    }),

  getById: (id: string) => apiClient.get<User>(`/users/${id}`),

  create: (data: Partial<User>) => apiClient.post<User>("/users", data),

  update: (id: string, data: Partial<User>) =>
    apiClient.patch<User>(`/users/${id}`, data),

  delete: (id: string) => apiClient.delete(`/users/${id}`),
}
