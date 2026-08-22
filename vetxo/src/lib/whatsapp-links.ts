export const TEMPLATES_POR_DEFECTO: Record<string, string> = {
  cita_recordatorio: "Hola {dueno}, te recordamos que {paciente} tiene cita el {fecha} a las {hora} en {clinica}. ¡Te esperamos!",
  vacuna_proxima: "Hola {dueno}, {paciente} tiene pendiente {producto} el {fecha}. Acércate a {clinica} para ponerlo al día. Ante cualquier duda, llama al {telefono}.",
  post_consulta: "Hola {dueno}, ¿cómo sigue {paciente} después de su consulta? En {clinica} estamos para lo que necesites.",
  personalizado: "Hola {dueno}, te escribimos de {clinica} para recordarte que {paciente}...",
}

export const VARIABLES_POR_TIPO: Record<string, { label: string; key: string }[]> = {
  cita_recordatorio: [
    { label: "Nombre dueño", key: "{dueno}" },
    { label: "Nombre paciente", key: "{paciente}" },
    { label: "Especie", key: "{especie}" },
    { label: "Fecha cita", key: "{fecha}" },
    { label: "Hora cita", key: "{hora}" },
    { label: "Motivo", key: "{motivo}" },
    { label: "Clínica", key: "{clinica}" },
    { label: "Teléfono clínica", key: "{telefono}" },
  ],
  vacuna_proxima: [
    { label: "Nombre dueño", key: "{dueno}" },
    { label: "Nombre paciente", key: "{paciente}" },
    { label: "Producto", key: "{producto}" },
    { label: "Fecha próxima dosis", key: "{fecha}" },
    { label: "Especie", key: "{especie}" },
    { label: "Raza", key: "{raza}" },
    { label: "Clínica", key: "{clinica}" },
    { label: "Teléfono clínica", key: "{telefono}" },
  ],
  post_consulta: [
    { label: "Nombre dueño", key: "{dueno}" },
    { label: "Nombre paciente", key: "{paciente}" },
    { label: "Especie", key: "{especie}" },
    { label: "Clínica", key: "{clinica}" },
    { label: "Teléfono clínica", key: "{telefono}" },
  ],
  personalizado: [
    { label: "Nombre dueño", key: "{dueno}" },
    { label: "Nombre paciente", key: "{paciente}" },
    { label: "Especie", key: "{especie}" },
    { label: "Raza", key: "{raza}" },
    { label: "Clínica", key: "{clinica}" },
    { label: "Teléfono clínica", key: "{telefono}" },
  ],
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "")
}

export function generateWaLink(phone: string, text: string): string {
  const clean = sanitizePhone(phone)
  const encoded = encodeURIComponent(text.trim())
  return `https://wa.me/${clean}?text=${encoded}`
}

export function resolveTemplate(
  template: string,
  ctx: Record<string, string | undefined>,
): string {
  let msg = template
  for (const [key, value] of Object.entries(ctx)) {
    if (value) {
      msg = msg.replace(new RegExp(`\\{${key}\\}`, "g"), value)
    }
  }
  return msg
}

export function openWhatsApp(phone: string, text: string) {
  const link = generateWaLink(phone, text)
  window.open(link, "_blank")
}
