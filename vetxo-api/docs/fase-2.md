# Vetxo API — Fase 2: Users + Patients + Appointments

> **Fase 1:** Auth · Plans · Subscription · Admin · Infraestructura base  
> **Fase 2:** Users CRUD · Patients CRUD · Appointments CRUD · Paginación · Cross-clinic SUPER_ADMIN  
> **Siguiente:** Fase 4 — Medications · Clinic Config · Dashboard

---

## Índice

1. [Nuevos módulos](#1-nuevos-módulos)
2. [Users](#2-users)
3. [Patients](#3-patients)
4. [Appointments](#4-appointments)
5. [Mejoras cross-cutting](#5-mejoras-cross-cutting)
6. [Seed actualizado](#6-seed-actualizado)
7. [Postman Collection](#7-postman-collection)
8. [Pendientes resueltos](#8-pendientes-resueltos)

---

## 1. Nuevos módulos

| Módulo | Endpoints | Archivos |
|---|---|---|
| **Users** | `GET /users` · `GET /users/:id` · `POST /users` · `PATCH /users/:id` · `DELETE /users/:id` | `src/users/` (6 archivos) |
| **Patients** | `GET /patients` · `GET /patients/:id` · `POST /patients` · `PATCH /patients/:id` · `DELETE /patients/:id` | `src/patients/` (6 archivos) |
| **Appointments** | `GET /appointments` · `GET /appointments/:id` · `POST /appointments` · `PATCH /appointments/:id` · `DELETE /appointments/:id` | `src/appointments/` (6 archivos) |

### Características comunes

| Feature | Users | Patients | Appointments |
|---|---|---|---|
| Paginación (`page`/`limit`) | ✅ | ✅ | ✅ |
| Búsqueda (`search`) | ✅ (nombre/email) | ✅ (nombre/owner) | — |
| Filtros | `rol`, `activo`, `clinicaId` | `especie`, `activo`, `clinicaId` | `fechaDesde`/`fechaHasta`, `estado`, `veterinarioId`, `clinicaId` |
| SUPER_ADMIN cross-clinic | ✅ (sin filtro de clínica) | ✅ | ✅ |
| Plan limits | ✅ (`checkPlanLimit`) | ✅ (`checkPlanLimit`) | — |
| Roles protegidos | @Roles en cada endpoint | @Roles en cada endpoint | @Roles en cada endpoint |

---

## 2. Users

### Endpoints

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/users` | ADMIN · SUPER_ADMIN · VETERINARIO | Lista paginada. SUPER_ADMIN ve todos, puede filtrar por `?clinicaId=` |
| `GET` | `/users/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Detalle con datos de clínica |
| `POST` | `/users` | ADMIN · SUPER_ADMIN | Crear usuario. Valida email único + `checkPlanLimit` |
| `PATCH` | `/users/:id` | ADMIN · SUPER_ADMIN | Actualizar datos. SUPER_ADMIN puede modificar cualquier clínica |
| `DELETE` | `/users/:id` | ADMIN · SUPER_ADMIN | Soft delete (`activo = false`). Bloquea auto-desactivación |

### DTOs

**`POST /users` (CreateUserDto):**
```json
{
  "nombre": "Dr. Juan Pérez",
  "apellido": "Pérez",
  "email": "juan@vetxo.com",
  "password": "password123",
  "rol": "VETERINARIO",
  "telefono": "+51 999 888 006"
}
```

**`PATCH /users/:id` (UpdateUserDto):** Parcial, mismo schema sin `password` obligatorio.

**`GET /users` (QueryUserDto):**
```json
{
  "page": 1,
  "limit": 10,
  "search": "ana",
  "rol": "VETERINARIO",
  "activo": "true",
  "clinicaId": "uuid"   // solo SUPER_ADMIN
}
```

### Reglas de negocio

- **ADMIN** solo puede gestionar usuarios de su propia clínica
- **SUPER_ADMIN** puede gestionar usuarios de cualquier clínica
- **VETERINARIO** solo puede ver la lista, no crear/editar/eliminar
- **Email único** en toda la plataforma (valida al crear y al cambiar email)
- **Límite del plan**: verifica `maxUsuarios` antes de crear (excepto SUPER_ADMIN)
- **Auto-desactivación protegida**: un ADMIN no puede eliminarse a sí mismo

---

## 3. Patients

### Endpoints

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/patients` | ADMIN · SUPER_ADMIN · VETERINARIO | Lista paginada. SUPER_ADMIN ve todos |
| `GET` | `/patients/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Detalle con conteo de citas e historiales |
| `POST` | `/patients` | ADMIN · SUPER_ADMIN · VETERINARIO | Crear paciente + auto-crea Historial. Valida `checkPlanLimit` |
| `PATCH` | `/patients/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Actualizar datos |
| `DELETE` | `/patients/:id` | ADMIN · SUPER_ADMIN | Soft delete (`activo = false`) |

### DTOs

**`POST /patients` (CreatePatientDto):**
```json
{
  "nombre": "Rex",
  "especie": "perro",
  "raza": "Pastor Alemán",
  "sexo": "macho",
  "fechaNacimiento": "10 Ene 2024",
  "peso": 15.0,
  "color": "Negro",
  "dueno": "Martín Torres",
  "telefono": "+51 999 888 666",
  "email": "martin@ejemplo.com",
  "direccion": "Jr. Las Begonias 500, Lima"
}
```

### Auto-creación de Historial

Al crear un paciente vía `POST /patients`, el sistema automáticamente:

```
1. Crea el paciente en la BD
2. Crea un Historial vacío con:
   - clinicaId, pacienteId, pacienteNombre, especie, raza
```

Esto asegura que **todo paciente tenga un historial** desde el momento de registro, listo para agregar visitas, tratamientos y prescripciones.

### Reglas de negocio

- **ADMIN + VETERINARIO** pueden crear/editar pacientes de su clínica
- **SUPER_ADMIN** puede CRUD cualquier paciente
- **Límite del plan**: verifica `maxPacientes` antes de crear (excepto SUPER_ADMIN)

---

## 4. Appointments

### Endpoints

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/appointments` | ADMIN · SUPER_ADMIN · VETERINARIO | Lista paginada, ordenada por fecha+hora ASC |
| `GET` | `/appointments/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Detalle con datos del paciente y veterinario |
| `POST` | `/appointments` | ADMIN · SUPER_ADMIN · VETERINARIO | Crear cita |
| `PATCH` | `/appointments/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Actualizar estado, notas, veterinario |
| `DELETE` | `/appointments/:id` | ADMIN · SUPER_ADMIN | Hard delete |

### DTOs

**`POST /appointments` (CreateAppointmentDto):**
```json
{
  "pacienteId": "uuid",
  "pacienteNombre": "Max",
  "dueno": "Laura García",
  "fecha": "2026-07-07T00:00:00.000Z",
  "hora": "10:00",
  "motivo": "revision",
  "estado": "pendiente",
  "notas": "Primera consulta",
  "veterinarioId": "uuid"
}
```

**`PATCH /appointments/:id` (UpdateAppointmentDto):** Parcial. Permite cambiar solo:
- `fecha`, `hora`, `motivo`, `estado`, `notas`, `veterinarioId`

### Filtros disponibles

```
GET /appointments?fechaDesde=2026-06-24&fechaHasta=2026-06-26
                  &estado=pendiente
                  &veterinarioId=uuid
                  &page=1&limit=10
```

### Estados de cita

| Valor | Significado |
|---|---|
| `pendiente` | Cita creada, esperando confirmación |
| `confirmada` | Cita confirmada por la clínica |
| `completada` | Cita atendida |
| `cancelada` | Cita cancelada |

---

## 5. Mejoras cross-cutting

### Paginación en listados

Todos los endpoints `GET` de Fase 2 aceptan:

| Parámetro | Default | Descripción |
|---|---|---|
| `page` | 1 | Número de página (mínimo 1) |
| `limit` | 10 | Items por página (máximo 100) |

Respuesta con paginación:
```json
{
  "data": [ ... ],
  "meta": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

### SUPER_ADMIN cross-clinic

Antes: SUPER_ADMIN solo veía datos de su clínica (Vetxo Platform) porque el `clinicaId` venía del JWT.

Ahora:
- **SUPER_ADMIN** omite el filtro de `clinicaId` en todos los listados
- Puede opcionalmente filtrar por `?clinicaId=uuid` para ver datos de una clínica específica
- Puede crear/editar/eliminar datos de cualquier clínica

### Protección de auto-desactivación

`DELETE /users/:id` ahora verifica que `id !== currentUserId`, evitando que un ADMIN se desactive a sí mismo. Lanza `403 Forbidden`.

### Auto-creación de Historial

`POST /patients` ahora crea automáticamente un registro en `historiales` con los datos básicos del paciente. Así no queda ningún paciente sin historial.

---

## 6. Seed actualizado

### Nuevos datos para PetCare Lima

| Recurso | Fase 1 | Fase 2 |
|---|---|---|
| Pacientes PetCare | 3 (Simba, Canela, Pelusa) | 5 (+ Copito, Kitty) |
| Citas PetCare | 0 | 3 (desparasitación, vacunación, revisión) |
| Historiales PetCare | 0 | 2 (Simba, Pelusa) |
| Visitas PetCare | 0 | 2 (desparasitación, conjuntivitis) |
| Medicamentos PetCare | 0 | 2 (Ivermectina, Colirio Antibiótico) |

### Totales del seed

| Tabla | Cantidad |
|---|---|
| Planes | 3 |
| Clínicas | 3 |
| Usuarios | 6 |
| Pacientes | 13 (8 Centro + 5 PetCare) |
| Citas | 11 (8 Centro + 3 PetCare) |
| Historiales | 7 (5 Centro + 2 PetCare) |
| Visitas | 6 (4 Centro + 2 PetCare) |
| Medicamentos | 10 (8 Centro + 2 PetCare) |
| Configuraciones | 2 |

---

## 7. Postman Collection

**Archivo:** `postman/phase-2.json`  
**35 requests** organizadas en 7 secciones:

### Secciones de Fase 1 (20 requests — sin cambios)
- 🔓 Auth (7)
- 🔓 Plans (5)
- 🔒 Subscription (4)
- 🔐 Admin (3)

### Nuevas secciones de Fase 2 (15 requests)

**👥 Users (8 requests):**
| Request | Descripción |
|---|---|
| Listar usuarios de mi clínica | Guarda primer `userId` |
| Buscar usuario por nombre o email | `?search=ana` |
| Filtrar usuarios por rol (VETERINARIO) | `?rol=VETERINARIO` |
| Obtener usuario por ID | Usa `{{userId}}` |
| Crear usuario (VETERINARIO) | Guarda `{{veterinarioId}}` |
| Actualizar usuario (nombre/rol) | PATCH parcial |
| Desactivar usuario (soft delete) | DELETE |

**🐾 Patients (7 requests):**
| Request | Descripción |
|---|---|
| Listar pacientes de mi clínica | Guarda primer `{{pacienteId}}` |
| Buscar paciente por nombre o dueño | `?search=Max` |
| Filtrar pacientes por especie (gato) | `?especie=gato` |
| Obtener paciente por ID | Usa `{{pacienteId}}` |
| Crear paciente (perro) | Crea + auto-historial |
| Actualizar paciente (peso/color) | PATCH parcial |
| Desactivar paciente (soft delete) | DELETE |

**📅 Appointments (8 requests):**
| Request | Descripción |
|---|---|
| Listar citas de hoy | Guarda primer `{{citaId}}` |
| Citas por rango de fechas | `?fechaDesde&fechaHasta` |
| Filtrar citas por estado (pendiente) | `?estado=pendiente` |
| Obtener cita por ID | Usa `{{citaId}}` |
| Crear cita | Usa `{{pacienteId}}` + `{{veterinarioId}}` |
| Actualizar estado de cita (completada) | PATCH |
| Asignar veterinario a cita | PATCH |
| Eliminar cita (hard delete) | DELETE |

### Flujo recomendado

```
1. Login como ADMIN (carlos@vetxo.com)
2. Listar usuarios → guarda userId
3. Crear usuario → guarda veterinarioId
4. Listar pacientes → guarda pacienteId
5. Crear paciente → tiene historial auto-creado
6. Crear cita → usa pacienteId + veterinarioId
7. Actualizar estado de cita → completada
8. Login como SUPER_ADMIN
9. Listar todos los pacientes (sin filtro de clínica)
10. Listar pacientes de Vetxo Centro (?clinicaId=...)
```

---

## 8. Pendientes resueltos

### Resueltos en Fase 2

| Pendiente Fase 1 | Estado |
|---|---|
| **Paginación en listados** | ✅ Implementada en Users, Patients, Appointments |
| **Límites de plan en módulos scaffold** | ✅ `checkPlanLimit` en creación de usuarios y pacientes |
| **Users scaffold vacío** | ✅ CRUD completo |
| **Patients scaffold vacío** | ✅ CRUD completo + auto-historial |
| **Appointments scaffold vacío** | ✅ CRUD completo + filtros |

### Bugs corregidos

| Bug Fase 1 | Solución |
|---|---|
| SUPER_ADMIN no podía gestionar datos de otras clínicas | Ahora `findAll` omite filtro `clinicaId` si es SUPER_ADMIN. `update`/`remove` también saltan el check |
| Al crear paciente no se creaba historial | `POST /patients` auto-crea `Historial` |
| ADMIN podía eliminarse a sí mismo | `DELETE /users/:id` lanza `403` si `id === currentUserId` |

### Pendientes para Fases siguientes

| Ítem | Fase |
|---|---|
| Rate limiting en auth | Fase 5 |
| Validación de password | Fase 5 |
| Forgot-password real (email + token) | Fase 5 |
| Verificación de trial expirado | Fase 5 |
| Tests unitarios y e2e | Fase 5 |
| Medical Records (visitas, tratamientos, prescripciones) | ✅ Completado en Fase 3 |
| Medications CRUD + stock alerts | **Fase 4** |
| Clinic Config CRUD | **Fase 4** |
| Dashboard stats | **Fase 4** |
| Logging estructurado | Fase 5 |
| Refresh token rotación | Fase 5 |
| Migrar a `prisma.config.ts` | Fase 5 |

---

*Documento generado para Vetxo API — Fase 2. Última actualización: Julio 2026.*
