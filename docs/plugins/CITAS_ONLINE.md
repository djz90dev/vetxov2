# Plugin: Citas Online (Booking Público)

## Implementación completada

### ¿Qué se implementó?

Sistema de booking público que permite a los dueños de mascotas agendar citas desde un link compartible, sin necesidad de iniciar sesión. La clínica activa el plugin desde `/plugins` y recibe un slug único. Los dueños ven los slots disponibles según el horario configurado en la clínica y reservan en pocos pasos.

---

## Flujo

```
DUEÑO                             BACKEND                        CLÍNICA
─────                             ───────                        ───────
Abre link booking                 GET /public/clinicas/:slug
  ↓                                → nombre, dirección, teléfono, horario
Elige fecha                       GET /public/clinicas/:slug/slots?fecha=
  ↓                                → slots libres = horario − citas existentes
Elige hora                       
Ingresa teléfono                  GET /public/clinicas/:slug/dueno?telefono=
  ↓                                → si el dueño existe, devuelve sus pacientes
  ↓                                → si no, flujo de registro nuevo dueño + mascota
Completa datos y confirma         POST /public/citas
  ↓                                → busca o crea Paciente
  ↓                                → crea Cita (misma tabla, misma BD)
  ↓                                → visible en /citas con badge 🌐 Web
Cita agendada ✅                  ← retorna resumen de la cita
```

---

## Schema (Prisma)

### Modelos modificados

#### Clinica — nuevo campo `slug`
| Campo | Tipo | Descripción |
|-------|------|-------------|
| slug | String @unique | Identificador único para la URL pública. Se genera automáticamente (normalize(nombre) + sufijo corto). |

#### Configuracion — nuevo campo `booking` (JSON)
```json
{
  "activo": false,
  "duracionMinutos": 30,
  "autoConfirmar": true,
  "maxCitasPorDia": null
}
```

| Campo | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| activo | boolean | false | Habilita/deshabilita el booking |
| duracionMinutos | int | 30 | Minutos por slot (15/30/45/60) |
| autoConfirmar | boolean | true | Citas se crean como "confirmada" directo (si false, quedan "pendiente") |
| maxCitasPorDia | int? | null | Límite de citas por día vía booking (null = sin límite) |

---

## Endpoints públicos (`@Public()`)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/public/clinicas/:slug` | Datos de la clínica (nombre, dirección, teléfono, horario) |
| `GET` | `/public/clinicas/:slug/slots?fecha=YYYY-MM-DD` | Slots disponibles para una fecha |
| `GET` | `/public/clinicas/:slug/dueno?telefono=X` | Buscar dueño por teléfono (retorna pacientes si existe) |
| `POST` | `/public/citas` | Crear cita |

### GET /public/clinicas/:slug

**Response:**
```json
{
  "nombre": "Veterinaria Patitas",
  "direccion": "Av. Principal 123",
  "telefono": "+58 412 999 888 777",
  "horario": {
    "lunes": { "inicio": "08:00", "fin": "17:00", "activo": true },
    "martes": { "inicio": "08:00", "fin": "17:00", "activo": true },
    ...
  },
  "booking": {
    "activo": true,
    "duracionMinutos": 30,
    "autoConfirmar": true
  }
}
```

### GET /public/clinicas/:slug/slots?fecha=2026-07-20

**Lógica:**
1. Determinar día de la semana de la fecha
2. Obtener horario de `Configuracion.horario[dia]`
3. Si `activo === false` → `{ slots: [] }`
4. Generar slots cada `duracionMinutos` entre `inicio` y `fin`
5. Consultar citas existentes para esa fecha en la clínica
6. Filtrar slots ocupados

**Response:**
```json
{
  "fecha": "2026-07-20",
  "duracionMinutos": 30,
  "slots": ["08:00", "08:30", "09:00", "09:30", "10:00"],
  "horario": { "inicio": "08:00", "fin": "17:00" }
}
```

### GET /public/clinicas/:slug/dueno?telefono=999888777

**Response** (dueño existe):
```json
{
  "encontrado": true,
  "dueno": "Juan Pérez",
  "telefono": "999888777",
  "pacientes": [
    { "id": "uuid", "nombre": "Firulais", "especie": "perro", "raza": "Golden" },
    { "id": "uuid", "nombre": "Michi", "especie": "gato", "raza": "Siames" }
  ]
}
```

**Response** (dueño no existe):
```json
{
  "encontrado": false,
  "pacientes": []
}
```

### POST /public/citas

**Body:**
```json
{
  "slug": "veterinaria-patitas",
  "fecha": "2026-07-20",
  "hora": "10:00",
  "telefono": "999888777",
  "dueno": "Juan Pérez",
  "pacienteNombre": "Firulais",
  "especie": "perro",
  "raza": "Golden",
  "motivo": "Vacunación anual"
}
```

**Validaciones:**
- Booking activo para la clínica
- Slot libre (sin otra cita con misma fecha + hora + clinicaId)
- Máximo 1 cita por día por teléfono
- Fecha no pasada ni muy lejana (máx 30 días)

**Proceso interno:**
1. Buscar clínica por slug
2. Buscar paciente por `telefono` + `clinicaId` + `pacienteNombre`
   - Si existe → usa ese `pacienteId`
   - Si no → crea `Paciente` con los datos ingresados
3. Crear `Cita` con `pacienteId`, estado según `autoConfirmar`
4. Retornar cita creada

**Response:**
```json
{
  "id": "uuid",
  "fecha": "2026-07-20",
  "hora": "10:00",
  "paciente": { "nombre": "Firulais", "especie": "perro" },
  "dueno": "Juan Pérez",
  "motivo": "Vacunación anual",
  "estado": "confirmada",
  "clinica": { "nombre": "Veterinaria Patitas", "direccion": "..." }
}
```

---

## Endpoints admin (protegidos)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `PATCH` | `/configuracion/booking` | Actualizar config booking (activo, duracionMinutos, autoConfirmar) |
| `GET` | `/configuracion/booking` | Obtener config + link público + stats |
| `POST` | `/configuracion/booking/regenerar-slug` | Regenerar slug |

---

## Frontend

### Página pública — `/booking/[slug]`

Fuera del layout del dashboard, diseño minimalista mobile-first.

**Wizard 3 pasos:**

```
Paso 1: 📅 Elige fecha
  - Calendario mensual (componente existente ModernCalendar adaptado)
  - Días no laborables → deshabilitados (gris)
  - Días sin slots disponibles → deshabilitados
  - Al seleccionar → fetch a GET /slots?fecha=

Paso 2: 🕐 Elige hora
  - Grilla de horarios disponibles (botones, 3-4 por fila)
  - Al seleccionar uno, se resalta

Paso 3: 📋 Tus datos
  - Teléfono * (input con icono 📱)
  - Botón "Buscar" → GET /dueno?telefono=
  - Si existe:
      - Nombre del dueño (solo lectura, con check ✅)
      - Selector: "¿Cuál mascota?" con lista de pacientes registrados
  - Si no existe:
      - Tu nombre * (input)
      - Nombre de la mascota * (input)
      - Especie (Perro | Gato | Otro)
      - Motivo * (textarea)
  - Botón "Confirmar cita"

Pantalla de éxito:
  - ✅ Cita agendada con éxito
  - Resumen: clínica, fecha, hora, mascota, dueño
  - Botón "Agendar otra cita"
```

### Vista embebible — `/embed/booking/[slug]`

Mismo wizard pero:
- Sin header/footer de Vetxo
- Sin decoración externa
- Para iframe en web de la clínica

### Admin — en Configuraciones

Sección "Booking Público":
- **Link público** → `https://vetxo.app/booking/[slug]` con botón "Copiar"
- **Toggle** activar/desactivar
- **Duración de slot** (select: 15/30/45/60 min)
- **Auto confirmar** toggle
- **Regenerar slug** (con confirmación)
- **Citas agendadas vía web** — tabla con badge 🌐 Web (mismas acciones que citas normales)

### Dashboard — actualización automática

- Hook `useAppointments` con `refetchInterval: 15000`
- Citas creadas vía booking aparecen sin recargar página

---

## Plugin system

Registro en `PLUGINS_DISPONIBLES`:
```typescript
{
  key: "citas_online",
  nombre: "Citas Online",
  descripcion: "Link público para que tus pacientes agenden citas sin registro",
  icono: "CalendarCheck",
  planMinimo: "pro",
  categoria: "gestion",
  status: "proximamente",
}
```

Feature-gating:

| Plan | ¿Disponible? |
|------|-------------|
| Free | ❌ |
| Pro | ✅ |
| Stellar | ✅ |
| Enterprise | ✅ |

---

## Seguridad

| Medida | Implementación |
|--------|---------------|
| Rate limiting | ThrottlerModule (120 req/min global) + + restrictivo en `/public/*` |
| Validación slots | Backend recalcula — no confía en frontend |
| Anti-spam | Máx 1 cita/día/teléfono |
| Sin captcha (MVP) | Se puede agregar Cloudflare Turnstile después |

---

## Lo que NO cambia

- Dashboard `/citas` ya muestra todas las citas (incluye públicas automáticamente)
- La clínica confirma/reprograma/cancela desde el mismo flujo existente
- El horario laboral se toma de `Configuracion.horario` (ya configurado)
- Los pacientes se crean en la misma tabla `Paciente` con el mismo schema
- Los plugins se activan/desactivan desde `/plugins`

---

## Archivos relevantes

### Backend
| Archivo | Propósito |
|---------|-----------|
| `prisma/schema.prisma` | Campos `slug` en Clinica, `booking` en Configuracion |
| `src/booking/booking.module.ts` | Módulo NestJS |
| `src/booking/booking-public.controller.ts` | Endpoints públicos |
| `src/booking/booking-admin.controller.ts` | Endpoints admin |
| `src/booking/booking.service.ts` | Lógica de slots, creación de citas, búsqueda de dueño |
| `src/booking/dto/` | DTOs |

### Frontend
| Archivo | Propósito |
|---------|-----------|
| `src/app/(public)/booking/[slug]/page.tsx` | Página pública wizard |
| `src/app/(public)/booking/[slug]/layout.tsx` | Layout minimalista |
| `src/app/(public)/embed/booking/[slug]/page.tsx` | Vista embebible |
| `src/services/booking.service.ts` | Service público (sin auth) |
| `src/hooks/queries/use-booking.ts` | Hooks |
| `src/app/(dashboard)/configuraciones/page.tsx` | Sección admin booking |
