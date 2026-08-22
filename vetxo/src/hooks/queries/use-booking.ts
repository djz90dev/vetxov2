"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { bookingService } from "@/services/booking.service"

export function useClinicaPublica(slug: string) {
  return useQuery({
    queryKey: ["clinica-publica", slug],
    queryFn: () => bookingService.getClinica(slug).then((r) => r.data),
    enabled: !!slug,
  })
}

export function useSlots(slug: string, fecha: string) {
  return useQuery({
    queryKey: ["slots", slug, fecha],
    queryFn: () => bookingService.getSlots(slug, fecha).then((r) => r.data),
    enabled: !!slug && !!fecha,
  })
}

export function useBuscarDueno(slug: string, telefono: string) {
  return useQuery({
    queryKey: ["dueno", slug, telefono],
    queryFn: () => bookingService.buscarDueno(slug, telefono).then((r) => r.data),
    enabled: !!slug && telefono.length >= 7,
    retry: false,
  })
}

export function useCrearCitaPublica() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof bookingService.crearCita>[0]) =>
      bookingService.crearCita(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["slots"] })
      qc.invalidateQueries({ queryKey: ["historiales"] })
      qc.invalidateQueries({ queryKey: ["patients"] })
    },
  })
}

export function useBookingConfig() {
  return useQuery({
    queryKey: ["booking-config"],
    queryFn: () => bookingService.getConfig().then((r) => r.data),
  })
}

export function useUpdateBookingConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof bookingService.updateConfig>[0]) =>
      bookingService.updateConfig(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-config"] })
    },
  })
}

export function useRegenerarSlug() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => bookingService.regenerarSlug().then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-config"] })
    },
  })
}
