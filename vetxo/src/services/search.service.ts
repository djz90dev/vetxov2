import { apiClient } from "@/lib/api-client"

export interface SearchResult {
  pacientes: Array<{ id: string; nombre: string; dueno: string; especie: string }>
  medicamentos: Array<{ id: string; nombre: string; presentacion: string }>
  usuarios: Array<{ id: string; nombre: string; email: string; rol: string }>
  historiales: Array<{ id: string; pacienteNombre: string; especie: string; raza: string }>
  visitas: Array<{ id: string; historialId: string; motivo: string; veterinarioNombre: string; fecha: string }>
  tratamientos: Array<{ id: string; historialId: string; medicamentoNombre: string; dosis: string; estado: string }>
  prescripciones: Array<{ id: string; historialId: string; pacienteNombre: string; veterinarioNombre: string; fecha: string }>
  dietas: Array<{ id: string; nombre: string; tipo: string; pacienteNombre: string; pacienteDueno: string }>
}

export const searchService = {
  search: (q: string) =>
    apiClient.get<SearchResult>("/search", { params: { q } }),
}
