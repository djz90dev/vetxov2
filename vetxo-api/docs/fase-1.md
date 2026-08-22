# Vetxo API — Fase 1: Documentación Completa

> **Stack:** NestJS 11 · Prisma 6 · PostgreSQL 16 · JWT · Swagger  
> **Frontend:** Next.js 16 + shadcn/ui (localhost:3000)  
> **API:** `http://localhost:3001/api` · **Swagger:** `http://localhost:3001/api/docs`  
> **Contenedor DB:** `vetxo-saas-db` (puerto 5433, db: `vetxosaas`)

---

## Índice

1. [Inicio rápido](#1-inicio-rápido)
2. [Seed (datos semilla)](#2-seed-datos-semilla)
3. [Arquitectura del sistema](#3-arquitectura-del-sistema)
4. [Sistema de Planes y Suscripciones](#4-sistema-de-planes-y-suscripciones)
5. [Diagrama de tablas (ERD)](#5-diagrama-de-tablas-erd)
6. [Especificación de tablas](#6-especificación-de-tablas)
7. [Alcance de Fase 1](#7-alcance-de-fase-1)
8. [Pendientes y mejoras](#8-pendientes-y-mejoras)
9. [Postman Collection](#9-postman-collection)

---

## 1. Inicio rápido

### Requisitos
- Node.js 22+
- Docker Desktop
- npm

### Paso a paso

```bash
# 1. Iniciar PostgreSQL
npm run docker:db

# 2. Instalar dependencias
npm install

# 3. Generar Prisma Client + migración
npx prisma migrate dev --name init

# 4. Poblar BD con datos semilla
npx prisma db seed

# 5. Iniciar servidor
npm run start:dev
```

### Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run docker:db` | Inicia solo PostgreSQL |
| `npm run docker:up` | Inicia DB + API en Docker |
| `npm run start:dev` | Servidor con hot-reload (puerto 3001) |
| `npx prisma studio` | Explorador visual de datos |
| `npx prisma db seed` | Re-ejecuta seed (borra todo y recrea) |
| `npx prisma migrate dev` | Nueva migración después de cambiar schema |
| `npm run build` | Compilación a JS |

### Variables de entorno (`.env`)

```env
DATABASE_URL=postgresql://vetxosaas:vetxosaas123@localhost:5433/vetxosaas
JWT_SECRET=super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=super-secret-refresh-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PORT=3001
```

---

## 2. Seed (datos semilla)

El seed (`prisma/seed.ts`) usa `crypto.randomUUID()` para todos los IDs.  
Cada ejecución **borra todos los datos** y recrea desde cero en orden inverso a las FK.

### Orden de borrado
```
prescripciones → tratamientos → visitas → historiales → citas
→ medicamentos → pacientes → configuracion → usuarios → clinicas → planes
```

### Planes creados

| Nombre | Precio/mes | Precio/año | maxPacientes | maxUsuarios |
|---|---|---|---|---|
| **Free** | $0 | $0 | 20 | 2 |
| **Pro** | $29 | $290 | 100 | 5 |
| **Enterprise** | $99 | $990 | ∞ | ∞ |

**Features por plan:**

| Feature | Free | Pro | Enterprise |
|---|---|---|---|
| Pacientes | ✅ | ✅ | ✅ |
| Citas | ✅ | ✅ | ✅ |
| Historiales | ✅ | ✅ | ✅ |
| Medicamentos | ✅ | ✅ | ✅ |
| Tratamientos | ❌ | ✅ | ✅ |
| Prescripciones | ❌ | ✅ | ✅ |
| Export PDF | ❌ | ✅ | ✅ |
| API Access | ❌ | ❌ | ✅ |
| Branding personalizado | ❌ | ❌ | ✅ |
| Soporte prioritario | ❌ | ❌ | ✅ |

### Clínicas creadas

| Nombre | Plan | planStatus |
|---|---|---|
| **Vetxo Platform** | Enterprise | active |
| **Vetxo Centro** | Pro | active |
| **PetCare Lima** | Free | active |

### Usuarios (todos con contraseña: `password123`)

| Email | Rol | Clínica |
|---|---|---|
| `super@vetxo.com` | **SUPER_ADMIN** | Vetxo Platform |
| `carlos@vetxo.com` | **ADMIN** | Vetxo Centro |
| `maria@petcare.com` | **ADMIN** | PetCare Lima |
| `ana@vetxo.com` | **VETERINARIO** | Vetxo Centro |
| `luis@vetxo.com` | **VETERINARIO** | Vetxo Centro |
| `pedro@petcare.com` | **VETERINARIO** | PetCare Lima |

### Datos demo

| Recurso | Cantidad | Clínica |
|---|---|---|
| Pacientes | 8 | Vetxo Centro |
| Pacientes | 3 | PetCare Lima |
| Citas | 8 | Vetxo Centro |
| Historiales | 5 | Vetxo Centro |
| Visitas | 4 | Vetxo Centro |
| Medicamentos | 8 | Vetxo Centro |
| Configuraciones | 2 | Vetxo Centro + PetCare Lima |

---

## 3. Arquitectura del sistema

### Multi-tenencia

```
                    ┌──────────────────────────────┐
                    │        JWT Payload            │
                    │  ┌───────────────────────┐    │
                    │  │  sub: "user-uuid"     │    │
                    │  │  email: "..."         │    │
                    │  │  rol: "ADMIN"         │    │
                    │  │  clinicaId: "clinic-uuid" │
                    │  └───────────────────────┘    │
                    └──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────┐
│              Base de datos compartida            │
│                                                  │
│  clinicas ──── plan ──── planes (global)        │
│     │                                            │
│     ├── usuarios (clinicaId)                     │
│     ├── pacientes (clinicaId)                    │
│     ├── citas (clinicaId)                        │
│     ├── historiales (clinicaId)                  │
│     │   ├── visitas (via historialId)            │
│     │   ├── tratamientos (via historialId)       │
│     │   └── prescripciones (via historialId)     │
│     ├── medicamentos (clinicaId)                 │
│     └── configuracion (clinicaId, 1:1)           │
└─────────────────────────────────────────────────┘
```

- **Modelo:** Base de datos compartida con columna `clinicaId` en cada tabla con alcance por clínica
- **Extracción:** El `clinicaId` viene del JWT, extraído por el decorador `@CurrentClinicaId()`
- **Filtrado:** Cada **service** recibe el `clinicaId` explícitamente y filtra en cada query
- **No hay middleware mágico** — es intencional para mantener el código explícito, debugeable y type-safe

### Flujo de autenticación

```
Register:
  POST /auth/register { nombre, apellido, email, clinica, password }
    → Busca plan Free por defecto
    → Crea clínica + config por defecto + usuario ADMIN
    → Genera JWT { accessToken (15m), refreshToken (7d) }
    → Devuelve { user, accessToken, refreshToken }

Login:
  POST /auth/login { email, password }
    → Busca usuario + clínica
    → Compara bcrypt
    → Actualiza ultimoAcceso
    → Genera JWT
    → Devuelve { user, accessToken, refreshToken }

Refresh:
  POST /auth/refresh { refreshToken }
    → Verifica refresh token con JWT_REFRESH_SECRET
    → Busca usuario, verifica activo
    → Genera nuevos tokens

Profile:
  GET /auth/profile (Bearer token)
    → Devuelve datos del usuario + { clinica: { nombre, planId } }
```

### Roles y permisos

| Rol | Acceso | Endpoints típicos |
|---|---|---|
| **SUPER_ADMIN** | Plataforma completa | CRUD planes, admin clínicas, forzar planes |
| **ADMIN** | Dueño de clínica | Su clínica: usuarios, pacientes, citas, config |
| **VETERINARIO** | Staff clínica | Su clínica: pacientes, citas, historiales |

- `JwtAuthGuard` se aplica **globalmente** a todos los endpoints
- Endpoints públicos se marcan con `@Public()` (login, register, listar planes)
- Roles se protegen con `@Roles(Rol.SUPER_ADMIN)` + `RolesGuard`
- El `RolesGuard` lee `user.rol` del request (seteado por JWT)

### Estructura de respuestas

**Éxito** (pasa por `TransformInterceptor`):
```json
{
  "data": { ... },
  "meta": { "total": 50, "page": 1 }  // opcional, para paginación
}
```

**Error** (pasa por `HttpExceptionFilter`):
```json
{
  "statusCode": 400,
  "message": "Descripción del error",
  "timestamp": "2026-07-04T..."
}
```

### Capas del backend

```
Controlador (valida input con DTOs + class-validator)
    │
    ▼
Servicio (lógica de negocio, llama a Prisma)
    │
    ▼
PrismaService (ORM → PostgreSQL)
```

**Cross-cutting:**
- `JwtAuthGuard` + `RolesGuard` — protegen endpoints
- `@CurrentUser()`, `@CurrentClinicaId()` — extraen datos del request
- `HttpExceptionFilter` — formato uniforme de errores
- `TransformInterceptor` — envuelve respuestas en `{ data }`

---

## 4. Sistema de Planes y Suscripciones

### Modelo conceptual

```
Plan (catálogo de productos)
  ├── Free:     $0,   20 pacientes, 2 usuarios, features básicas
  ├── Pro:      $29,  100 pacientes, 5 usuarios, features medias
  └── Enterprise: $99, ∞ pacientes, ∞ usuarios, features totales

Clinica (instancia de cliente)
  ├── planId → Plan (qué plan tiene contratado)
  ├── planStatus → trialing | active | cancelled | past_due
  └── trialEndsAt → fecha de fin de prueba gratuita
```

### Ciclo de vida de una clínica

```
Registro
    │
    ▼
planStatus = "trialing"
planId = Free (default)
trialEndsAt = fecha_actual + 14 días
    │
    ├── Upgrade (elegir plan)
    │       ▼
    │   planStatus = "active"
    │   planId = nuevo plan
    │   trialEndsAt → null
    │
    ├── Cancelar
    │       ▼
    │   planStatus = "cancelled"
    │   (el planId se mantiene)
    │
    └── Admin force change (SUPER_ADMIN)
            ▼
        planStatus = "active"
        planId = plan elegido por admin
```

### Control de límites

El método `SubscriptionService.checkPlanLimit(clinicaId, tipo)` se ejecuta **antes** de crear un paciente o usuario:

```
checkPlanLimit(clinicaId, 'paciente'):
  1. Obtener clínica + plan
  2. Si plan.maxPacientes === null → OK (Enterprise, sin límite)
  3. Contar pacientes activos en la clínica
  4. Si count >= maxPacientes → lanzar BadRequestException
     "Límite de X pacientes alcanzado. Actualiza tu plan para agregar más."
```

### Endpoints de suscripción

| Endpoint | Autenticación | Descripción |
|---|---|---|
| `GET /subscription/current` | JWT (cualquier rol) | Plan actual + status + trialEndsAt |
| `GET /subscription/usage` | JWT (cualquier rol) | Uso actual vs límites en % |
| `PATCH /subscription/upgrade` | JWT (ADMIN) | Cambiar a otro plan |
| `POST /subscription/cancel` | JWT (ADMIN) | Cancelar suscripción |

### Respuesta de Usage

```json
{
  "data": {
    "pacientes": { "current": 8, "limit": 100, "percentage": 8 },
    "usuarios":  { "current": 3, "limit": 5, "percentage": 60 },
    "medicamentos": { "current": 8 }
  }
}
```

Si `limit` es `null` (Enterprise) → `percentage` es 0.

---

## 5. Diagrama de tablas (ERD)

```mermaid
erDiagram
    Plan ||--o{ Clinica : "tiene"
    Clinica |o--|| Configuracion : "1:1"
    Clinica ||--o{ Usuario : "tiene"
    Clinica ||--o{ Paciente : "tiene"
    Clinica ||--o{ Cita : "tiene"
    Clinica ||--o{ Historial : "tiene"
    Clinica ||--o{ Medicamento : "tiene"

    Usuario ||--o{ Cita : "asignada a"
    Usuario ||--o{ Visita : "realiza"
    Usuario ||--o{ Prescripcion : "firma"

    Paciente ||--o{ Cita : "asiste"
    Paciente ||--o{ Historial : "tiene"

    Historial ||--o{ Visita : "contiene"
    Historial ||--o{ Tratamiento : "contiene"
    Historial ||--o{ Prescripcion : "contiene"

    Medicamento ||--o{ Tratamiento : "referencia"

    Plan {
        String id PK
        String nombre UK
        String descripcion
        Int maxPacientes
        Int maxUsuarios
        Int maxStorageMb
        Json features
        Float precioMensual
        Float precioAnual
        Boolean activo
        DateTime created_at
    }

    Clinica {
        String id PK
        String nombre
        String plan_id FK
        String planStatus
        DateTime trialEndsAt
        String stripe_customer_id
        String stripe_subscription_id
        DateTime created_at
    }

    Configuracion {
        String id PK
        String clinica_id FK "unique"
        String nombre_clinica
        String direccion
        String telefono
        String email
        Json horario
        Json notificaciones
        String tema
    }

    Usuario {
        String id PK
        String clinica_id FK
        String nombre
        String apellido
        String email UK
        String password
        Enum rol "SUPER_ADMIN | ADMIN | VETERINARIO"
        String telefono
        String avatar
        Boolean activo
        DateTime ultimoAcceso
        DateTime created_at
    }

    Paciente {
        String id PK
        String clinica_id FK
        String nombre
        String especie
        String raza
        String sexo
        String fechaNacimiento
        Float peso
        String color
        String dueno
        String telefono
        String email
        String direccion
        String foto
        Boolean activo
        DateTime created_at
    }

    Cita {
        String id PK
        String clinica_id FK
        String paciente_id FK
        String paciente_nombre
        String dueno
        DateTime fecha
        String hora
        String motivo
        String estado "pendiente | confirmada | cancelada | completada"
        String notas
        String veterinario_id FK
        DateTime created_at
    }

    Historial {
        String id PK
        String clinica_id FK
        String paciente_id FK
        String paciente_nombre
        String especie
        String raza
        DateTime created_at
    }

    Visita {
        String id PK
        String historial_id FK
        DateTime fecha
        String motivo
        String diagnostico
        String notas
        String veterinario_nombre
        String veterinario_id FK
    }

    Tratamiento {
        String id PK
        String historial_id FK
        String medicamento_id FK
        String medicamento_nombre
        String dosis
        String frecuencia
        String duracion
        String via
        String notas
        String inicio
        String fin
        String estado "activo | completado | suspendido"
    }

    Prescripcion {
        String id PK
        String historial_id FK
        String paciente_nombre
        String dueno
        String especie
        String raza
        DateTime fecha
        Json medicamentos
        String indicaciones
        String veterinario_nombre
        String veterinario_id FK
        String vigencia
    }

    Medicamento {
        String id PK
        String clinica_id FK
        String nombre
        String laboratorio
        Int stock
        Int stock_minimo
        Float precio
        String expiracion
        String descripcion
        String presentacion
    }
```

---

## 6. Especificación de tablas

### 6.1. `planes` — Catálogo de planes de suscripción

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | Identificador único |
| `nombre` | `String` UK | Free, Pro, Enterprise |
| `descripcion` | `String?` | Texto descriptivo |
| `maxPacientes` | `Int?` | Máximo de pacientes (`null` = ilimitado) |
| `maxUsuarios` | `Int?` | Máximo de usuarios (`null` = ilimitado) |
| `maxStorageMb` | `Int?` | Almacenamiento en MB |
| `features` | `Json` | Objeto booleano: `{"pacientes": true, "citas": true, ...}` |
| `precioMensual` | `Float` | Precio mensual en USD |
| `precioAnual` | `Float` | Precio anual en USD |
| `activo` | `Boolean` | Soft delete: `true` = visible |
| `created_at` | `DateTime` | Fecha de creación |

### 6.2. `clinicas` — Clínicas multi-tenant

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | Identificador único |
| `nombre` | `String` | Nombre comercial |
| `plan_id` | `UUID?` FK → `planes.id` | Plan contratado |
| `planStatus` | `String` | `trialing` \| `active` \| `cancelled` \| `past_due` |
| `trialEndsAt` | `DateTime?` | Fin del período de prueba |
| `stripe_customer_id` | `String?` | ID de cliente en Stripe (reservado) |
| `stripe_subscription_id` | `String?` | ID de suscripción en Stripe (reservado) |
| `created_at` | `DateTime` | Fecha de creación |

### 6.3. `usuarios` — Staff de clínicas

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK → `clinicas.id` | Clínica a la que pertenece |
| `nombre` | `String` | Nombre completo |
| `apellido` | `String?` | Apellido |
| `email` | `String` UK | Email (único en toda la plataforma) |
| `password` | `String` | Hash bcrypt |
| `rol` | `Enum` | `SUPER_ADMIN` · `ADMIN` · `VETERINARIO` |
| `telefono` | `String?` | Teléfono de contacto |
| `avatar` | `String?` | URL del avatar |
| `activo` | `Boolean` | `true` = activo |
| `ultimoAcceso` | `DateTime?` | Última vez que inició sesión |
| `created_at` | `DateTime` | |

### 6.4. `pacientes` — Mascotas

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK → `clinicas.id` | |
| `nombre` | `String` | Nombre de la mascota |
| `especie` | `String` | perro, gato, conejo, etc. |
| `raza` | `String` | Labrador, Persa, etc. |
| `sexo` | `String` | macho / hembra |
| `fechaNacimiento` | `String?` | Fecha como texto ("15 Mar 2021") |
| `peso` | `Float?` | Peso en kg |
| `color` | `String?` | Color del pelaje |
| `dueno` | `String` | Nombre del dueño |
| `telefono` | `String?` | Teléfono del dueño |
| `email` | `String?` | Email del dueño |
| `direccion` | `String?` | Dirección del dueño |
| `foto` | `String?` | URL de foto |
| `activo` | `Boolean` | `true` = paciente activo |
| `created_at` | `DateTime` | |

### 6.5. `citas` — Agendamiento

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK → `clinicas.id` | |
| `paciente_id` | `UUID` FK → `pacientes.id` | Mascota que asiste |
| `paciente_nombre` | `String` | Nombre desnormalizado para queries rápidas |
| `dueno` | `String` | Nombre del dueño |
| `fecha` | `DateTime` | Fecha de la cita |
| `hora` | `String` | "09:00", "10:30", etc. |
| `motivo` | `String` | vacunacion, revision, cirugia, control, etc. |
| `estado` | `String` | `pendiente` · `confirmada` · `cancelada` · `completada` |
| `notas` | `String?` | Notas internas |
| `veterinario_id` | `String?` FK → `usuarios.id` | Veterinario asignado (set null on delete) |
| `created_at` | `DateTime` | |

### 6.6. `historiales` — Historial clínico

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK → `clinicas.id` | |
| `paciente_id` | `UUID` FK → `pacientes.id` (cascade delete) | |
| `paciente_nombre` | `String` | Nombre desnormalizado |
| `especie` | `String` | Desnormalizado |
| `raza` | `String` | Desnormalizado |
| `created_at` | `DateTime` | |

### 6.7. `visitas` — Consultas en historial

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `historial_id` | `UUID` FK → `historiales.id` (cascade) | |
| `fecha` | `DateTime` | Fecha de la consulta |
| `motivo` | `String` | Motivo de la visita |
| `diagnostico` | `String?` | Diagnóstico del veterinario |
| `notas` | `String?` | Notas adicionales |
| `veterinario_nombre` | `String` | Nombre desnormalizado |
| `veterinario_id` | `String?` FK → `usuarios.id` | |

### 6.8. `tratamientos` — Tratamientos en historial

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `historial_id` | `UUID` FK → `historiales.id` (cascade) | |
| `medicamento_id` | `String?` FK → `medicamentos.id` | Medicamento recetado |
| `medicamento_nombre` | `String` | Nombre desnormalizado |
| `dosis` | `String` | "500mg", "1 tableta", etc. |
| `frecuencia` | `String` | "Cada 12 horas", "Una vez al día" |
| `duracion` | `String` | "7 días", "2 semanas" |
| `via` | `String?` | Oral, tópica, intravenosa, etc. |
| `notas` | `String?` | Instrucciones adicionales |
| `inicio` | `String` | Fecha inicio |
| `fin` | `String?` | Fecha fin |
| `estado` | `String` | `activo` · `completado` · `suspendido` |

### 6.9. `prescripciones` — Recetas médicas

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `historial_id` | `UUID` FK → `historiales.id` (cascade) | |
| `paciente_nombre` | `String` | Desnormalizado |
| `dueno` | `String` | Dueño de la mascota |
| `especie` | `String` | |
| `raza` | `String` | |
| `fecha` | `DateTime` | Fecha de emisión |
| `medicamentos` | `Json` | Array de medicamentos recetados con dosis |
| `indicaciones` | `String?` | Instrucciones generales |
| `veterinario_nombre` | `String` | Desnormalizado |
| `veterinario_id` | `String?` FK → `usuarios.id` | |
| `vigencia` | `String?` | "30 días", etc. |

### 6.10. `medicamentos` — Inventario de clínica

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK → `clinicas.id` | |
| `nombre` | `String` | Nombre comercial |
| `laboratorio` | `String` | Fabricante |
| `stock` | `Int` | Cantidad actual |
| `stock_minimo` | `Int` | Alerta cuando stock < este valor |
| `precio` | `Float` | Precio unitario |
| `expiracion` | `String?` | Fecha de vencimiento |
| `descripcion` | `String?` | Descripción del medicamento |
| `presentacion` | `String` | Tabletas 500mg, Solución 0.5mg/kg, etc. |

### 6.11. `configuracion` — Configuración de clínica (1:1)

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `UUID` PK | |
| `clinica_id` | `UUID` FK UK | Una sola config por clínica |
| `nombre_clinica` | `String` | Nombre para mostrar |
| `direccion` | `String` | Dirección física |
| `telefono` | `String` | Teléfono de contacto |
| `email` | `String` | Email de contacto |
| `horario` | `Json` | `{ lunes: { inicio, fin, activo }, ... }` |
| `notificaciones` | `Json` | `{ recordatorioCitas, nuevoPaciente, stockBajo }` |
| `tema` | `String` | `light` / `dark` |

---

## 7. Alcance de Fase 1

### Módulos completos con endpoints

| Módulo | Endpoints | Autenticación |
|---|---|---|
| **Auth** | `POST /register` | Público |
| | `POST /login` | Público |
| | `POST /refresh` | Público |
| | `POST /forgot-password` | Público (placeholder) |
| | `GET /profile` | JWT |
| **Plans** | `GET /` | Público |
| | `GET /:id` | Público |
| | `POST /` | SUPER_ADMIN |
| | `PATCH /:id` | SUPER_ADMIN |
| | `DELETE /:id` | SUPER_ADMIN (soft delete) |
| **Subscription** | `GET /current` | JWT |
| | `GET /usage` | JWT |
| | `PATCH /upgrade` | JWT |
| | `POST /cancel` | JWT |
| **Admin** | `GET /clinicas` | SUPER_ADMIN |
| | `GET /clinicas/:id` | SUPER_ADMIN |
| | `PATCH /clinicas/:id/plan` | SUPER_ADMIN |

### Módulos scaffold (estructura creada, sin endpoints funcionales)

| Módulo | Directorio | Pendiente |
|---|---|---|
| ~~**Users**~~ | ~~`src/users/`~~ | ✅ Completado en Fase 2 |
| ~~**Patients**~~ | ~~`src/patients/`~~ | ✅ Completado en Fase 2 |
| ~~**Appointments**~~ | ~~`src/appointments/`~~ | ✅ Completado en Fase 2 |
| ~~**Medical Records**~~ | ~~`src/medical-records/`~~ | ✅ Completado en Fase 3 |
| ~~**Medications**~~ | ~~`src/medications/`~~ | ✅ Completado en Fase 4 |
| ~~**Clinic Config**~~ | ~~`src/clinic-config/`~~ | ✅ Completado en Fase 4 |
| ~~**Dashboard**~~ | ~~`src/dashboard/`~~ | ✅ Completado en Fase 4 |

### Infraestructura entregada

- ✅ Prisma Service con conexión a PostgreSQL
- ✅ JWT Strategy con Passport.js
- ✅ 4 decoradores custom: `@Public`, `@Roles`, `@CurrentUser`, `@CurrentClinicaId`
- ✅ 2 guards: `JwtAuthGuard` (maneja @Public), `RolesGuard` (maneja @Roles)
- ✅ HttpExceptionFilter — errores uniformes
- ✅ TransformInterceptor — respuestas envueltas en `{ data }`
- ✅ Swagger en `/api/docs`
- ✅ CORS origin `localhost:3000`
- ✅ ValidationPipe global (whitelist, forbidNonWhitelisted, transform)
- ✅ Docker Compose (DB + API)
- ✅ Dockerfile multi-stage
- ✅ Postman collection con 20 requests + scripts de variables

---

## 8. Pendientes y mejoras

### Funcional faltante

| Ítem | Impacto | Prioridad |
|---|---|---|
| ~~**Rate limiting** en auth (login/register)~~ | ~~Previene ataques de fuerza bruta~~ | ✅ Completado en Fase 5 |
| ~~**Validación de password** (mayúsculas, especiales)~~ | ~~Registros débiles~~ | ✅ Completado en Fase 5 |
| ~~**Forgot-password real** (enviar email + token)~~ | ~~Funcionalidad incompleta~~ | ✅ Completado en Fase 5 |
| ~~**Paginación** en listados~~ | ~~Con pocos datos no se nota, necesario escalar~~ | ✅ Completado en Fase 2 |
| ~~**Límites de plan** en módulos scaffold~~ | ~~Usuarios/Pacientes pueden exceder su plan~~ | ✅ Completado en Fase 2 |
| **Verificación de trial expirado** | Clínicas con trial vencido siguen usando el sistema | Media |
| ~~**Tests unitarios y e2e**~~ | ~~Sin tests no hay confianza en cambios~~ | ✅ Completado en Fase 5 |
| **Logging estructurado** | Dificulta debugging en producción | Media |
| **Refresh token rotación** | Mejora seguridad (invalidar viejo al refrescar) | Baja |

### Bugs conocidos

| Bug | Detalle |
|---|---|
| `forgotPassword` typo en el método del controller | No afecta al endpoint (el nombre del método es interno; el path es `POST /auth/forgot-password` correctamente) |

### Mejoras deseables

| Mejora | Razón |
|---|---|
| Migrar a `prisma.config.ts` | Prisma 7 depreca `package.json#prisma` |
| Scripts CI/CD | Automatizar lint + build + test |
| Prisma Studio | Exploración visual de datos |
| Documentación de respuestas en Postman | Mejor developer experience |
| Integración con Stripe | Pagos reales (futuro) |

---

## 9. Postman Collection

**Archivo:** `postman/phase-1.json`  
**20 requests** organizadas en 4 secciones:

### 🔓 Auth (6 requests)
| Request | Descripción |
|---|---|
| Register (crear clínica + admin) | Crea clínica + admin + config; guarda tokens |
| Login (ADMIN - Vetxo Centro) | Login como Carlos; guarda tokens |
| Login (SUPER_ADMIN) | Login como Super Admin; guarda tokens |
| Login (ADMIN - PetCare Free) | Login como María; guarda tokens |
| Refresh Token | Renueva access token |
| Forgot Password | Placeholder |
| Get Profile | Perfil del usuario autenticado |

### 🔓 Plans (5 requests)
| Request | Descripción |
|---|---|
| Listar todos los planes | Guarda automáticamente `planProId`, `planFreeId`, `planEnterpriseId` |
| Obtener plan por ID (Pro) | Usa `{{planProId}}` |
| Crear plan (SUPER_ADMIN) | Nuevo plan Starter |
| Actualizar plan (SUPER_ADMIN) | Modifica precio/mes de Pro |
| Eliminar plan (SUPER_ADMIN) | Soft delete de Pro |

### 🔒 Subscription (4 requests)
| Request | Descripción |
|---|---|
| Plan actual de mi clínica | Datos del plan contratado |
| Uso vs límites del plan | Pacientes, usuarios, medicamentos |
| Upgrade / cambiar plan | Usa `{{planEnterpriseId}}` |
| Cancelar suscripción | Cambia status a "cancelled" |

### 🔐 Admin (3 requests)
| Request | Descripción |
|---|---|
| Listar todas las clínicas | Guarda `clinicaCentroId`, `clinicaPetcareId`, `clinicaAdminId` |
| Detalle de clínica + conteos | Usa `{{clinicaCentroId}}` |
| Forzar cambio de plan en clínica | Cambia plan de PetCare a Enterprise |

### Cómo usar

1. Crear un **Environment** en Postman con variable `baseUrl = http://localhost:3001/api`
2. Ejecutar en orden lógico:
   ```
   1. Login (cualquiera) → guarda accessToken
   2. Listar planes → guarda planProId, etc.
   3. Listar clínicas → guarda clinicaCentroId, etc.
   4. Usar el resto de requests que referencian las variables
   ```
3. Las variables se almacenan en **Collection Variables** (no Environment), así persisten entre requests

### Ejemplo de flujo completo

```
Login como SUPER_ADMIN
  → Listar planes (se guardan UUIDs)
  → Listar clínicas (se guardan UUIDs)
  → Detalle de clínica Vetxo Centro
  → Plan actual de mi clínica
  → Logout implícito (hacer Login como carlos@vetxo.com)
  → Uso vs límites (Vetxo Centro)
  → Upgrade a Enterprise
```

---

*Documento generado para Vetxo API — Fase 1. Última actualización: Julio 2026.*
