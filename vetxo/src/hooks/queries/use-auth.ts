import { useMutation } from "@tanstack/react-query"
import { authService } from "@/services/auth.service"

export function useLogin() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authService.login(email, password),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: (data: { email: string; password: string; nombre: string }) =>
      authService.register(data),
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => authService.forgotPassword(email),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authService.resetPassword(token, password),
  })
}
