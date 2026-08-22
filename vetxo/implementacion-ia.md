# Implementación de IA en Vetxo

**Stack:** Google Gemini 1.5 Flash (Free Tier) · Next.js API Routes (proxy)  
**Costo estimado:** $0/mes (60 req/min, 1500 req/día gratis)  
**Impacto:** Cerrar brecha con OKVet en IA (línea 210 del roadmap)

---

## Arquitectura General

```
Frontend (React)                Next.js API Routes              Google Gemini API
┌─────────────────┐     ┌─────────────────────────┐     ┌──────────────────────┐
│ VisitaDialog     │────→│ POST /api/ai/diagnose   │────→│ Gemini 1.5 Flash     │
│ Historial detail │     │ POST /api/ai/reminders  │     │ (apiKey oculta)      │
│ Dashboard stock  │     │ POST /ai/stock-predict  │     │                      │
│ Botón "IA"       │←────│ ←── response.json()     │←────│ ← structured output  │
└─────────────────┘     └─────────────────────────┘     └──────────────────────┘
```

**Reglas:**
- Backend NestJS **no se toca** — la IA es capa exclusiva de Next.js
- API key de Gemini solo en `.env.local` del frontend (`GEMINI_API_KEY`)
- Toda llamada es POST con timeout de 15s
- Respuestas siempre JSON estructurado (no texto libre)

---

## Feature 1: Diagnóstico Asistido

### Trigger
Botón "Sugerir diagnóstico" dentro del formulario de Nueva Visita / Editar Visita.

### Input (desde el formulario)
```ts
{
  especie: "perro" | "gato",
  raza: string,
  edad: string,           // "3 años"
  sexo: "macho" | "hembra",
  peso: number,           // kg
  sintomas: string,       // "vómito, diarrea, letargo"
  duracion: string,       // "2 días"
  hallazgos: string,      // diagnóstico preliminar o notas del vet
  temperatura?: number,
  vacunado?: boolean,
  desparasitado?: boolean,
}
```

### Prompt (Gemini)
```
Eres un veterinario experto. Dados los siguientes datos del paciente, genera un
diagnóstico diferencial estructurado en JSON sin markdown.

Paciente: {especie}, {raza}, {sexo}, {edad}, {peso}kg
Síntomas: {sintomas} (duración: {duracion})
Hallazgos: {hallazgos}
{"temp": {temperatura}, "vacunado": {vacunado}, "desparasitado": {desparasitado}}

Devuelve SOLO JSON:
{
  "diferenciales": [
    { "diagnostico": "...", "probabilidad": "alta"|"media"|"baja", "fundamento": "..." }
  ],
  "examenesRecomendados": ["...", "..."],
  "notaAdicional": "..."
}
Máximo 4 diagnósticos diferenciales. Prioriza los más probables.
```

### Output
```ts
{
  diferenciales: [
    { diagnostico: "Gastroenteritis aguda", probabilidad: "alta", fundamentado: "Coincide con vómito y diarrea de 2 días en paciente joven" },
    { diagnostico: "Cuerpo extraño intestinal", probabilidad: "media", fundamento: "Vómito persistente sin respuesta a tratamiento sintomático" },
  ],
  examenesRecomendados: ["Hemograma completo", "Ecografía abdominal", "Prueba pancreática"],
  notaAdicional: "Recomendar ayuno 12h y reevaluar"
}
```

### UI
- Modal flotante sobre el formulario con los resultados
- Cada diferencial con badge de probabilidad (alta=rojo, media=ambar, baja=verde)
- Botón "Aplicar diagnóstico" que rellena el campo diagnóstico del formulario
- Botón "Aplicar exámenes" que los agrega como notas
- Disclaimer: "Esto es una sugerencia. La decisión final es del veterinario."

### Archivos a crear/modificar
| Archivo | Cambio |
|---|---|
| `src/app/api/ai/diagnose/route.ts` | **Crear** — API Route que llama Gemini |
| `src/components/tools/ai-diagnose-button.tsx` | **Crear** — Botón + modal de resultados |
| `src/components/dialogs/visita-dialog.tsx` | **Modificar** — Agregar botón al lado de Diagnóstico |
| `.env.local` | **Modificar** — Agregar `GEMINI_API_KEY=xxx` |
| `src/lib/ai/prompts.ts` | **Crear** — Centralizar prompts |
| `src/lib/ai/gemini.ts` | **Crear** — Cliente Gemini reutilizable |

---

## Feature 2: Recordatorios Inteligentes

### Situación actual
Hoy los recordatorios se generan desde el frontend con keyword-matching frágil:
```ts
if (nota.includes("vacuna")) → programar en 1 año
```
Esto falla con frases como "no aplica vacuna" o no detecta "revacunación cada 3 meses".

### Trigger
Al guardar una visita, después del `onSave` exitoso, se llama a la API de IA.

### Input
```ts
{
  visitaId: string,
  pacienteId: string,
  especie: string,
  fechaVisita: string,    // ISO date
  motivo: string,
  diagnostico: string,
  notas: string,
  tipo: TipoVisita,
}
```

### Prompt (Gemini)
```
Eres un asistente veterinario. Analiza la siguiente visita y genera recordatorios
de seguimiento estructurados en JSON sin markdown.

Motivo: {motivo}
Diagnóstico: {diagnostico}
Notas: {notas}
Tipo: {tipo}
Especie: {especie}
Fecha de visita: {fechaVisita}

Devuelve SOLO JSON:
{
  "recordatorios": [
    {
      "tipo": "vacuna"|"desparasitacion"|"control"|"cirugia"|"examen"|"otro",
      "titulo": "string descriptivo",
      "fechaProgramada": "YYYY-MM-DD",
      "descripcion": "string"
    }
  ]
}
Máximo 3 recordatorios. Si no aplica ninguno, devuelve array vacío.
```

### Output → DB
Los recordatorios se guardan en la tabla `recordatorios` del backend (Prisma) via API Route que llama al backend NestJS:
```
POST /api/ai/reminders → Next.js Route → Gemini → Backend POST /recordatorios
```

### Archivos a crear/modificar
| Archivo | Cambio |
|---|---|
| `src/app/api/ai/reminders/route.ts` | **Crear** — API Route: llama Gemini + persiste en backend |
| `src/lib/ai/prompts.ts` | **Agregar** prompt de recordatorios |
| `src/hooks/use-visita-save.ts` | **Crear** — Hook que envía a IA después de guardar |
| `src/components/dialogs/visita-dialog.tsx` | **Modificar** — Llamar hook al guardar |

---

## Feature 3: Predicción de Stock

### Trigger
- Automático: un cron diario (o en cada carga del dashboard)
- Manual: botón "Predecir stock" en la página de medicamentos

### Input
```ts
{
  clinicaId: string,
  historial: Array<{
    medicamentoId: string,
    nombre: string,
    consumoMensual: number[],   // últimos 6 meses en unidades
    stockActual: number,
    stockMinimo: number,
    tiempoReposicion: number,   // días que tarda en llegar
  }>
}
```

### Prompt (Gemini)
```
Eres un analista de inventario veterinario. Predice el consumo del próximo mes
basado en el histórico. Devuelve SOLO JSON:

Historial (últimos 6 meses):
{JSON del historial}

Devuelve:
{
  "predicciones": [
    {
      "medicamentoId": "...",
      "nombre": "...",
      "consumoEstimado": number,
      "stockActual": number,
      "diasRestantes": number,
      "alerta": "ok"|"reordenar"|"critico",
      "sugerencia": "..."
    }
  ]
}
```

### Output → Dashboard
Los datos se muestran en:
- Dashboard: card "Stock Bajo" mejorada con predicción de días restantes
- Medicamentos: columna "Pronóstico" que dice "Stock para X días"

### Archivos a crear/modificar
| Archivo | Cambio |
|---|---|
| `src/app/api/ai/stock-predict/route.ts` | **Crear** — API Route |
| `src/lib/ai/prompts.ts` | **Agregar** prompt de stock |
| `src/services/inventory.service.ts` | **Crear** — Servicio que prepara el histórico |
| `src/app/(dashboard)/dashboard/page.tsx` | **Modificar** — Agregar badge de predicción a Stock Bajo |
| `src/app/(dashboard)/medicamentos/page.tsx` | **Modificar** — Columna "Pronóstico" |

---

## Prompt Engineering: Reglas Generales

Todos los prompts comparten estas reglas para garantizar respuestas predecibles:

1. **System prompt fijo:** "Eres un veterinario experto. Devuelve SOLO JSON sin markdown ni explicaciones."
2. **Temperatura: 0.2** — Mínima creatividad, máxima consistencia
3. **Output siempre JSON** — `response_mime_type: "application/json"` (soporte nativo de Gemini API)
4. **Timeout: 15s** — Si Gemini no responde en 15s, mostrar error amigable
5. **Fallback offline:** Si la API falla, el sistema sigue funcionando sin IA

---

## Cliente Gemini (reutilizable)

```ts
// src/lib/ai/gemini.ts
const GEMINI_API_KEY = process.env.GEMINI_API_KEY
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

interface GeminiRequest {
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
  generationConfig: {
    temperature: number
    responseMimeType: "application/json"
  }
}

export async function askGemini(prompt: string): Promise<any> {
  const res = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    } satisfies GeminiRequest),
    signal: AbortSignal.timeout(15000),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini error: ${res.status} — ${err}`)
  }

  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error("Gemini: respuesta vacía")

  return JSON.parse(text)
}
```

---

## Plan de Implementación por Fases

### Fase 1 (2-3 días) — Infraestructura
- [ ] Obtener API key de Gemini (https://aistudio.google.com/apikey)
- [ ] Agregar `GEMINI_API_KEY` a `.env.local`
- [ ] Crear `src/lib/ai/gemini.ts`
- [ ] Crear `src/lib/ai/prompts.ts`
- [ ] Crear `src/app/api/ai/diagnose/route.ts`
- [ ] Verificar conectividad con `curl` o test simple

### Fase 2 (2-3 días) — Diagnóstico Asistido
- [ ] Crear `src/components/tools/ai-diagnose-button.tsx`
- [ ] Integrar botón en `visita-dialog.tsx`
- [ ] Probar con casos reales y ajustar prompt

### Fase 3 (2 días) — Recordatorios Inteligentes
- [ ] Crear `src/app/api/ai/reminders/route.ts`
- [ ] Crear hook `use-visita-save.ts`
- [ ] Conectar con backend NestJS para persistir
- [ ] Reemplazar keyword-matching actual

### Fase 4 (2 días) — Predicción de Stock
- [ ] Crear `src/app/api/ai/stock-predict/route.ts`
- [ ] Agregar badge de predicción en dashboard
- [ ] Agregar columna de pronóstico en medicamentos

---

## Costos Detallados (Gemini 1.5 Flash Free Tier)

| Recurso | Límite Free | Uso estimado Vetxo |
|---|---|---|
| Requests por minuto | 60 | ~1-2 |
| Requests por día | 1500 | ~30-50 |
| Tokens de entrada por minuto | 1,000,000 | ~10,000 |
| Tokens de salida por minuto | 8,000 | ~500 |
| **Costo mensual** | **$0** | **$0** |

No se requiere tarjeta de crédito para el free tier.

---

## Consideraciones de Seguridad

1. **API key solo en server** — Nunca exponer al cliente (Next.js API Route la oculta)
2. **Rate limiting** — Las API Routes heredan el rate limit de Next.js
3. **No guardar datos sensibles en prompts** — Enviar solo lo necesario para el diagnóstico
4. **Disclaimer visible** — Toda sugerencia de IA debe mostrar que es asistida, no autónoma
5. **Logging** — Las llamadas a Gemini se loggean para depuración pero sin datos de pacientes
