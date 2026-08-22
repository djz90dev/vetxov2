# Plugin: Hospitalización / Kardex

## Implementación completada

### ¿Qué se implementó?

Sistema completo de hospitalización con kardex clínico digital: pacientes hospitalizados, registro de constantes vitales, administración de medicamentos con schedule automático, observaciones, y timeline clínico en tiempo real.

---

## Schema (Prisma)

### Modelos nuevos

```
Hospitalizacion ──1:N── KardexItem
   │
   ├── Clinica (FK)
   ├── Paciente (FK)
   ├── Historial (FK, opcional)
   └── Usuario/veterinario (FK, opcional)
```

### Hospitalizacion
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | PK |
| clinicaId | UUID FK | Clínica |
| pacienteId | UUID FK | Paciente |
| historialId | UUID FK? | Historial (se crea automáticamente si no existe) |
| veterinarioId | UUID FK? | Médico a cargo |
| ingreso | DateTime | Fecha/hora de ingreso |
| egreso | DateTime? | Fecha/hora de alta |
| motivo | String | Motivo de hospitalización |
| diagnostico | String? | Diagnóstico |
| estado | Enum | activa / dada_de_alta / trasladada |
| jaula | String? | Ubicación (ej: "Jaula 3-A") |
| notas | String? | Observaciones |

### KardexItem
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | PK |
| hospitalizacionId | UUID FK | Hospitalización relacionada |
| tipo | Enum | medicamento / procedimiento / observacion / constante_vital |
| descripcion | String | Descripción del evento |
| dosis | String? | Dosis (para medicamentos) |
| via | String? | Vía de administración |
| frecuencia | String? | Frecuencia (ej: "cada_8_horas") |
| administradoPor | String? | Quién administró/registró |
| constanteVital | Json? | Datos estructurados: temperatura, FC, FR, peso, SpO2 |
| aplicadoEn | DateTime | Cuándo ocurrió |
| programadoPara | DateTime? | Cuándo está programado (futuro) |
| completado | Boolean | False = pendiente, True = administrado |
| skipped | Boolean | True = dosis saltada |

### Relación con modelos existentes

| Modelo | Relación | Notas |
|--------|----------|-------|
| **Paciente** | 1:N | Un paciente puede tener múltiples hospitalizaciones a lo largo del tiempo |
| **Historial** | 1:N | La hospitalización se linkea al historial automáticamente (se crea si no existe) |
| **Clinica** | 1:N | Alcance multi-clínica |
| **Usuario** | 1:N | Veterinario a cargo |
| **Notificacion** | tipo `hospitalizacion` | Alertas de constantes fuera de rango + avisos de ingreso/egreso |
| **AuditLog** | entidad `hospitalizacion`/`kardex_item` | Trazabilidad completa |

---

## Endpoints (Backend)

### CRUD Hospitalización

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/hospitalizaciones` | Listar (filtros: estado, pacienteId, paginación) |
| `GET` | `/api/hospitalizaciones/activas` | Solo pacientes hospitalizados ahora |
| `GET` | `/api/hospitalizaciones/:id` | Detalle con kardex items |
| `POST` | `/api/hospitalizaciones` | Ingreso (crea hospitalización + historial si falta) |
| `PATCH` | `/api/hospitalizaciones/:id` | Actualizar datos |
| `POST` | `/api/hospitalizaciones/:id/egreso` | Dar de alta |

### Kardex

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/:id/constantes` | Registrar constantes vitales (con alertas automáticas si hay valores anómalos) |
| `POST` | `/:id/medicamento` | Administrar medicamento (dosis única) |
| `POST` | `/:id/schedule` | Programar tomas futuras (genera N items con `programadoPara`) |
| `POST` | `/:id/observaciones` | Agregar observación al kardex |
| `PATCH` | `/:id/kardex/:kardexId` | Marcar como completado/saltado |

### Schedule automático

El endpoint `POST /schedule` recibe medicamento, dosis, vía, frecuencia y duración (días). El backend calcula el intervalo y genera automáticamente los KardexItems futuros con `programadoPara`.

**Frecuencias soportadas:**
- `cada_4_horas` → 6 dosis/día
- `cada_6_horas` → 4 dosis/día
- `cada_8_horas` → 3 dosis/día
- `cada_12_horas` → 2 dosis/día
- `cada_24_horas` / `cada_dia` → 1 dosis/día

---

## Frontend

### Páginas nuevas

| Ruta | Descripción |
|------|-------------|
| `/hospitalizaciones` | Listado de hospitalizaciones con sección destacada de activas y acciones de ingreso/egreso |
| `/hospitalizaciones/[id]` | Kardex timeline completo con acciones para registrar constantes, administrar medicamentos, programar tomas, agregar observaciones y dar de alta |

### Componentes incluidos en cada página

- **List page**: Cards de pacientes activos, tabla de historial, diálogo de ingreso, confirmación de egreso
- **Kardex page**: Timeline visual con iconos por tipo, badges de estado (completado/pendiente/saltado), acciones inline, diálogos para cada tipo de registro, sección de próximas tomas

### Sidebar

Nueva entrada "Hospitalización" con icono `Bed` entre Peluquería y Medicamentos. Se oculta automáticamente si el plugin no está activo (feature-gating via `modulosActivos`).

### Paciente detail

- Nueva sección "Hospitalización" con timeline de ingresos/egresos entre Dietas y Peluquería
- Badge animado si el paciente está actualmente hospitalizado
- Botón de acción rápida "Hospitalización" en el panel de Acciones Rápidas

---

## Plugin System

```typescript
{
  key: 'hospitalizacion',
  nombre: 'Hospitalización / Kardex',
  descripcion: 'Gestión de pacientes hospitalizados con registro de constantes vitales, administración de medicamentos y timeline clínico',
  icono: 'Activity',  // Bed en frontend
  planMinimo: 'pro',
  categoria: 'especialidades',
  status: 'proximamente',
}
```

### Feature-gating por plan

| Plan | ¿Disponible? |
|------|-------------|
| Free | ❌ |
| Pro | ✅ |
| Stellar | ✅ |
| Enterprise | ✅ |

---

## Hooks (React Query)

```typescript
useHospitalizaciones(filters?)         // Lista paginada
useHospitalizacionesActivas()          // Solo activas
useHospitalizacion(id)                 // Detalle con kardex
useCrearHospitalizacion()              // Ingreso
useUpdateHospitalizacion()             // Actualizar
useEgresoHospitalizacion()             // Dar de alta
useRegistrarConstantes()               // Registrar constantes
useAdministrarMedicamento()            // Admin medicamento
useScheduleMedicacion()                // Programar tomas
useAgregarObservacion()                // Agregar observación
useUpdateKardexItem()                  // Marcar completado/saltado
```

---

## Archivos tocados

### Backend (vetxo-api)

| Archivo | Cambio |
|---------|--------|
| `prisma/schema.prisma` | +2 modelos, +2 enums, relaciones en Clinica/Paciente/Usuario/Historial |
| `src/app.module.ts` | + import HospitalizacionModule |
| `src/hospitalizacion/hospitalizacion.module.ts` | Nuevo módulo |
| `src/hospitalizacion/hospitalizacion.controller.ts` | 10 endpoints |
| `src/hospitalizacion/hospitalizacion.service.ts` | Toda la lógica de negocio |
| `src/hospitalizacion/dto/*.ts` | 6 DTOs |
| `src/plugins/plugins.config.ts` | + entry hospitalizacion |

### Frontend (vetxo)

| Archivo | Cambio |
|---------|--------|
| `src/app/(dashboard)/hospitalizaciones/page.tsx` | Nueva — list page |
| `src/app/(dashboard)/hospitalizaciones/[id]/page.tsx` | Nueva — kardex detail |
| `src/app/(dashboard)/hospitalizaciones/error.tsx` | Error boundary |
| `src/app/(dashboard)/hospitalizaciones/loading.tsx` | Loading skeleton |
| `src/app/(dashboard)/hospitalizaciones/[id]/error.tsx` | Error boundary |
| `src/app/(dashboard)/hospitalizaciones/[id]/loading.tsx` | Loading skeleton |
| `src/app/(dashboard)/pacientes/[id]/page.tsx` | + sección hospitalización + botón acción rápida |
| `src/components/layout/sidebar.tsx` | + nav item hospitalizacion |
| `src/app/(dashboard)/plugins/page.tsx` | + icono Bed |
| `src/lib/plugins.config.ts` | + entry hospitalizacion |
| `src/types/api.ts` | + HospitalizacionAPI, KardexItemAPI, enums, tipo notificación |
| `src/services/hospitalizacion.service.ts` | Nuevo — service layer |
| `src/hooks/queries/use-hospitalizacion.ts` | Nuevo — 11 hooks |

---

## Notificaciones integradas

El sistema dispara notificaciones automáticas en 3 escenarios:

1. **Ingreso** — "Paciente X hospitalizado: motivo / jaula"
2. **Alerta de constantes** — Si temperatura > 39.5°C o < 37.5°C, FC > 160 o < 60, FR > 40
3. **Egreso** — "Alta hospitalaria: X después de N días"

Todas las notificaciones aparecen en el campanita del header, tipo `hospitalizacion`.

---

## Seguridad

- Todos los endpoints protegidos con `JwtAuthGuard` + `RolesGuard` + `FeatureGuard`
- Feature-gate `@Feature('hospitalizacion')` — solo accesible si el plugin está activo
- Scoping por `clinicaId` — un usuario solo ve hospitalizaciones de su clínica
- Validación: no se puede crear una segunda hospitalización activa para el mismo paciente
