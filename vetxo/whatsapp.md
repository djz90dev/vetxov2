# Automatización WhatsApp para Vetxo

**Stack:** n8n (workflow engine) + WhatsApp Cloud API (Meta) + Vetxo API (endpoints existentes)  
**Estado:** Planificación  
**Prerequisito:** Cuenta de WhatsApp Business API (gratis, Meta Developer)

---

## Arquitectura General

```
WhatsApp Cloud API (Meta)
       ↕ (webhooks entrantes)
┌──────────────────────────┐
│       n8n                │ ← Workflow visual
│  • Recibe mensajes        │
│  • Flujo conversacional   │
│  • Mantiene estado        │
│  • Llama APIs de Vetxo    │
└──────────┬───────────────┘
           ↕ (HTTP requests)
┌──────────────────────────┐
│    Vetxo API (NestJS)    │ ← Endpoints existentes + 2 nuevos
│  • GET  /pacientes/search │
│  • GET  /horarios/disponibles │
│  • POST /citas            │
│  • POST /pacientes        │
└──────────────────────────┘
```

### Flujo de datos

```
Cliente → WhatsApp → Meta → n8n webhook
                              ↓
                    n8n procesa mensaje
                    (identifica cliente, reconoce intención)
                              ↓
                    n8n llama Vetxo API según necesidad
                              ↓
                    n8n responde al cliente por WhatsApp
                              ↓
                    n8n notifica a Vetxo: cita creada
                              ↓
                    Dashboard muestra conversación + cita
```

---

## Datos del Sistema que usa el Bot

Todo lo que el bot necesita consultar **ya existe en Vetxo**:

| Dato | Fuente en Vetxo | Endpoint |
|---|---|---|
| Horarios de atención | `Configuracion.horario` (JSON con días/horas) | `GET /api/horarios/disponibles` ← **nuevo** |
| Slots ocupados | `Cita.fecha` + `Cita.hora` (estado != cancelada) | `GET /api/horarios/disponibles` ← **nuevo** |
| ¿Paciente existe? | `Paciente.telefono` | `GET /api/pacientes/search?telefono=X` ← **nuevo** |
| Crear paciente | `POST /api/pacientes` | Ya existe |
| Crear cita | `POST /api/citas` | Ya existe |
| Nombre clínica | `Configuracion.nombreClinica` | `GET /api/clinic-config` |


## Endpoints Nuevos Necesarios (2 total)

### 1. `GET /api/horarios/disponibles?fecha=YYYY-MM-DD`

Devuelve las horas disponibles para una fecha específica.

**Lógica:**
1. Obtener `configuracion.horario` para la clínica
2. Determinar día de la semana de la fecha solicitada
3. Obtener horario de atención para ese día (ej: `{ inicio: "09:00", fin: "18:00", activo: true }`)
4. Si el día no está activo, devolver array vacío
5. Generar slots cada 30 minutos entre inicio y fin
6. Consultar `Cita` para esa fecha y restar las horas ocupadas
7. Devolver slots libres

**Response:**
```json
{
  "fecha": "2026-07-10",
  "dia": "viernes",
  "slots": ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"],
  "atencion": { "inicio": "09:00", "fin": "18:00", "activo": true }
}
```

**Backend:** Agregar a `clinic-config.controller.ts` o crear nuevo `horarios.controller.ts`.

---

### 2. `GET /api/pacientes/search?telefono=51999888777`

Busca pacientes por número de teléfono.

**Lógica:**
1. Buscar en `Paciente.telefono` con el número exacto o parcial
2. Devolver lista de pacientes que coinciden con sus datos básicos

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "nombre": "Luna",
      "especie": "perro",
      "raza": "Labrador",
      "dueno": "Carlos Pérez",
      "telefono": "51999888777"
    }
  ]
}
```

**Backend:** Agregar query param `telefono` al endpoint existente `GET /api/pacientes`.

---

## Flujo Conversacional Completo

### Paso 1: Saludo + Identificación

```
Cliente: "Hola, quiero agendar una cita"
         (o "Buenos días" o cualquier mensaje)

Bot: "🩺 ¡Bienvenido a [nombreClinica]!
      Para ayudarte, ¿me confirmas tu número de teléfono
      para buscarte en el sistema?"
```

**n8n:** Estado → `esperando_telefono`

---

### Paso 2: Buscar paciente por teléfono

```
Cliente: "51999888777"
```

**n8n:** 
1. Extrae dígitos del mensaje
2. Llama `GET /api/pacientes/search?telefono=51999888777`
3. Evalúa respuesta

**Caso A: Cliente existe**
```
Bot: "¡Hola [dueno]! Veo que tus mascotas registradas son:
      1️⃣ [paciente1.nombre] — [especie]
      2️⃣ [paciente2.nombre] — [especie]
      Responde el número de la mascota para la consulta."
```
**n8n:** Estado → `seleccionando_paciente`

**Caso B: Cliente nuevo**
```
Bot: "Entiendo que eres nuevo. Necesito registrarte:
      ¿Cuál es tu nombre completo?"
```
**n8n:** Estado → `registrando_dueno`

---

### Paso 3a: Registro de nuevo cliente

```
Cliente: "Carlos Pérez"

Bot: "Gracias Carlos. ¿Cuál es el nombre de tu mascota?"

Cliente: "Luna"

Bot: "¿Luna es perro o gato?"

Cliente: "Perro"

Bot: "¿Qué raza es Luna?"

Cliente: "Labrador"

Bot: "Perfecto, ya registré a Luna 🐾 Ahora, ¿qué día te gustaría traerla?"
```

**n8n:** Almacena datos en variables del workflow.  
Al final del flujo, llama `POST /api/pacientes` para crear el registro.

---

### Paso 3b: Selección de paciente existente

```
Cliente: "1"

Bot: "Has seleccionado a [paciente.nombre].
      ¿Qué día te gustaría traerlo/a?"
```

**n8n:** Estado → `seleccionando_fecha`

---

### Paso 4: Selección de fecha

```
Bot: "Dime qué día te gustaría. Puedo agendarte en los próximos 7 días:
      📅 Hoy (10/07)
      📅 Mañana (11/07)
      📅 Sábado (12/07)
      📅 Domingo (NO disponible)
      📅 Lunes (14/07)
      📅 Martes (15/07)
      📅 Miércoles (16/07)
      O dime una fecha específica (ej: 14/07)."
```

**n8n:** 
1. Genera próximos 7 días
2. Consulta `GET /api/horarios/disponibles` para cada día hábil
3. Muestra días con disponibilidad
4. Si cliente no responde con día válido, repite la pregunta

**Nota:** Si todos los slots del día están ocupados, mostrar:
```
"El [día] está completo. ¿Te parece otro día?"
```

---

### Paso 5: Mostrar horarios disponibles

```
Cliente: "Mañana"

Bot: "Para el sábado 11/07 los horarios disponibles son:
      🕐 09:00
      🕐 09:30
      🕐 10:00
      🕐 11:30
      🕐 15:00
      🕐 16:30
      Responde la hora que prefieras (ej: 10:00)."
```

**n8n:** 
1. Llama `GET /api/horarios/disponibles?fecha=2026-07-11`
2. Muestra slots disponibles
3. Estado → `seleccionando_hora`
4. Si el cliente responde una hora no disponible, muestra mensaje de error:
   "Esa hora no está disponible. Las opciones son: [lista]"

---

### Paso 6: Confirmación

```
Cliente: "10:00"

Bot: "📋 Resumen de la cita:
      ─────────────────────
      🐾 Paciente: Luna
      📅 Fecha: Sábado 11/07/2026
      🕐 Hora: 10:00
      🏥 Clínica: [nombreClinica]
      ─────────────────────

      Responde CONFIRMAR para agendar o CANCELAR para volver a empezar."

Cliente: "CONFIRMAR"

Bot: "✅ ¡Cita confirmada!
      Te esperamos el sábado 11/07 a las 10:00 con Luna.
      Si necesitas reagendar, escríbenos de nuevo.
      ¡Gracias por confiar en [nombreClinica]! 🐶🐱"
```

**n8n:** 
1. Llama `POST /api/citas` con los datos
2. Guarda el ID de la cita en el contexto
3. Finaliza la conversación

---

### Paso 7: Cita creada — notificación interna

n8n envía una notificación a Vetxo:
```
POST /api/whatsapp/notify (opcional, para el dashboard)

Body: {
  "tipo": "cita_creada",
  "citaId": "uuid-de-la-cita",
  "telefono": "51999888777",
  "cliente": "Carlos Pérez",
  "paciente": "Luna",
  "fecha": "2026-07-11",
  "hora": "10:00",
  "conversacionId": "uuid"
}
```

---

## Estados de Conversación (n8n)

El workflow mantiene un estado para saber en qué punto está cada conversación:

| Estado | Qué espera n8n | Próxima acción |
|---|---|---|
| `saludo_inicial` | Mensaje del cliente | Extraer teléfono o intención |
| `esperando_telefono` | Número de teléfono | Buscar paciente |
| `seleccionando_paciente` | Número de mascota (1, 2, 3...) | Asignar paciente |
| `registrando_dueno` | Nombre del dueño | Guardar y preguntar mascota |
| `registrando_mascota` | Nombre de mascota | Preguntar especie |
| `registrando_especie` | "perro" o "gato" | Guardar y preguntar raza |
| `registrando_raza` | Raza | Guardar y pasar a fecha |
| `seleccionando_fecha` | Fecha (texto libre) | Validar y mostrar horarios |
| `seleccionando_hora` | Hora específica | Validar slot |
| `confirmando` | "CONFIRMAR" o "CANCELAR" | Crear cita o reiniciar |
| `completada` | — | Conversación finalizada |
| `cancelada` | — | Usuario canceló, reiniciar |

En n8n, esto se implementa con:
- Una **variable de workflow** `${estado}` por conversación
- Un nodo **Switch** que dirige según el estado actual
- **Set** para actualizar el estado después de cada paso

---

## Dashboard de Conversaciones (Frontend — opcional, fase 2)

Página nueva en `/src/app/(dashboard)/whatsapp/`:

```
┌──────────────────────────────────────────┐
│  💬 Conversaciones WhatsApp               │
├──────────────────────────────────────────┤
│  Buscar...           [Filtrar por estado] │
├──────────┬───────────────────────────────┤
│ Chats    │  Mensajes                      │
│          │                                │
│ 📱 Carlos│  Cliente: Quiero agendar       │
│   519..  │           una cita             │
│   Último │                                │
│   hoy 10:│  Bot: ¡Bienvenido a...         │
│          │                                │
│ 📱 María │  ┌─────────────────────────┐   │
│   519..  │  │ Escribe un mensaje...   │▶️  │
│   Último │  └─────────────────────────┘   │
│   ayer   │                                │
└──────────┴───────────────────────────────┘
```

**Componentes:**
- `ConversationList` — Lista de conversaciones con último mensaje
- `ConversationView` — Historial de mensajes de la conversación
- `MessageInput` — Campo para responder manualmente

**Endpoint:** `GET /api/whatsapp/conversaciones` — devuelve conversaciones del día/semana

---

## n8n: Estructura del Workflow

```
[Webhook WhatsApp] → entrante
       ↓
[Switch: Estado actual]
  ├── saludo_inicial → [Extract Phone] → [HTTP: search paciente] → [Switch: existe?]
  │                      ├── sí → [Set estado: seleccionando_paciente] → [Send WhatsApp]
  │                      └── no → [Set estado: registrando_dueno] → [Send WhatsApp]
  │
  ├── esperando_telefono → [Extract Phone] → [HTTP: search paciente] → [Switch: existe?]
  │                      ├── sí → ...
  │                      └── no → ...
  │
  ├── seleccionando_paciente → [Parse número] → [Set pacienteId] → [Switch: siguiente]
  │                      ├── fecha → [HTTP: horarios disponibles] → [Send WhatsApp]
  │                      └── ...
  │
  ├── registrando_dueno → [Set dueno] → [Send: pregunta mascota]
  │
  ├── registrando_mascota → [Set mascota] → [Send: pregunta especie]
  │
  ├── registrando_especie → [Set especie] → [Send: pregunta raza]
  │
  ├── registrando_raza → [Set raza] → [HTTP: crear paciente] → [Send: pregunta fecha]
  │
  ├── seleccionando_fecha → [Parse fecha] → [HTTP: horarios disponibles] → [Send WhatsApp]
  │
  ├── seleccionando_hora → [Validar hora] → [Set hora] → [Send: confirmación]
  │
  ├── confirmando → [Switch: CONFIRMAR/CANCELAR]
  │       ├── CONFIRMAR → [HTTP: crear cita] → [Send: éxito] → [Set: completada]
  │       └── CANCELAR → [Send: reinicio] → [Set: saludo_inicial]
  │
  └── completada → [Send: mensaje fuera de flujo] → [End]
```

---

## Costos

### WhatsApp Cloud API (Meta)
| Concepto | Costo |
|---|---|
| Registro | Gratis |
| Mensajes iniciados por cliente | Gratis (1000 conversaciones/mes free) |
| Mensajes iniciados por clínica (template) | ~$0.035-0.08 c/u según región |
| **Total estimado** | **$0-5/mes** (la mayoría son iniciadas por cliente) |

### n8n
| Opción | Costo |
|---|---|
| Self-hosted (Docker) | Solo servidor (~$5-10/mes VPS) |
| n8n Cloud | Desde $20/mes |

---

## Plan de Implementación

### Fase 1: Infraestructura (1-2 días)
- [ ] Registrar app en Meta Developer + WhatsApp Business API
- [ ] Configurar webhook de WhatsApp en Meta
- [ ] Desplegar n8n (Docker en mismo server o VPS)
- [ ] Crear conexión WhatsApp → n8n
- [ ] Verificar recepción de mensajes

### Fase 2: Endpoints Backend (1 día)
- [ ] Agregar `GET /api/horarios/disponibles?fecha=`
  - Leer `Configuracion.horario`
  - Generar slots de 30 min
  - Restar citas existentes
- [ ] Agregar `GET /api/pacientes/search?telefono=`
  - Buscar por campo teléfono
- [ ] Verificar endpoints con curl

### Fase 3: Workflow n8n (2-3 días)
- [ ] Workflow básico: recibir mensaje → responder saludo
- [ ] Búsqueda de paciente por teléfono
- [ ] Registro de paciente nuevo
- [ ] Consulta de horarios disponibles
- [ ] Creación de cita
- [ ] Flujo completo de principio a fin
- [ ] Pruebas con casos reales

### Fase 4: Dashboard (2-3 días — opcional)
- [ ] Crear página `/whatsapp` en Next.js
- [ ] Lista de conversaciones con último mensaje
- [ ] Vista de conversación individual
- [ ] Campo para responder manualmente

---

## Diagrama de Rutas (Frontend)

```
/src/app/(dashboard)/whatsapp/
  page.tsx                  ← Lista de conversaciones
  [id]/page.tsx             ← Vista de conversación individual

/src/components/whatsapp/
  conversation-list.tsx     ← Sidebar con chats
  conversation-view.tsx     ← Burbujas de mensajes
  message-input.tsx         ← Campo de respuesta
  new-conversation.tsx     ← Iniciar conversación manual
```

---

## Variables de Entorno (n8n)

```
WHATSAPP_TOKEN=EAAT... (token de acceso Meta)
WHATSAPP_PHONE_NUMBER_ID=123456789
VERIFY_TOKEN=vetxo-webhook-verify-123
VETXO_API_URL=https://api.vetxo.com/api
VETXO_API_KEY=sk-... (API key para autenticación server-to-server)
```

---

## Paso a Paso para Ejecutar

### Lo que necesito de ti

1. **Cuenta de Meta Developer** — para registrar la app de WhatsApp Business API (gratis, solo requiere cuenta de Facebook)
2. **Número de teléfono para WhatsApp** — puede ser uno existente (migración) o nuevo
3. **Servidor para n8n** — decidir si va en el mismo VPS que Vetxo (Docker) o en uno aparte
4. **Decidir si el dashboard de conversaciones va en Fase 1 o después**

### Lo que hago yo (sin depender de nadie)

| Paso | Qué | Archivos | Tiempo |
|---|---|---|---|
| 1 | Crear `GET /api/horarios/disponibles?fecha=` | Backend — nuevo controller/service | ~1h |
| 2 | Agregar `telefono` como filtro a `GET /api/pacientes` | Backend — modificar query existente | ~30min |
| 3 | Build + push DB si hay cambios | `npx nest build` | ~5min |
| 4 | Crear página `/whatsapp` + componentes de conversaciones | Frontend — ruta + componentes | ~2h |
| **Total código** | | | **~3-4h** |

### Lo que hacemos juntos

| Paso | Qué | Quién | Tiempo |
|---|---|---|---|
| 5 | Crear app en Meta Developer + WhatsApp Business API | Tú guías, yo ayudo | ~1h |
| 6 | Desplegar n8n con Docker (`docker compose`) | Yo | ~30min |
| 7 | Configurar webhook WhatsApp → n8n | Juntos | ~30min |
| 8 | Probar recepción de mensajes: enviar → llega a n8n | Juntos | ~15min |
| 9 | Crear workflow n8n: saludo → busca paciente → horarios → crear cita | Yo | ~3h |
| 10 | Probar flujo completo con casos reales | Tú pruebas | ~1h |
| **Total juntos** | | | **~6h** |

### Orden sugerido

```
Día 1: Pasos 1-4 (código, yo solo)
Día 2: Pasos 5-8 (setup Meta + n8n, juntos)
Día 3: Pasos 9-10 (workflow + pruebas, yo + tú)
```
