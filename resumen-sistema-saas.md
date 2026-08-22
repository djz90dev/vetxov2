# Vetxo SaaS - Resumen de Arquitectura

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 16 + React 19 + Tailwind 4 |
| UI | shadcn/ui + Lucide Icons |
| Estado | Zustand (global) + React Query (servidor) |
| Formularios | React Hook Form + Zod |
| Backend | NestJS 11 (Node.js) |
| ORM | Prisma 6 |
| Base de datos | PostgreSQL 16 |
| Auth | JWT + Google OAuth2 |
| Pagos | PayPal SDK |
| Containerización | Docker + Docker Compose |

## Frontend (`vetxo/`)

```
src/app/(auth)/          → Login, registro, recuperar contraseña
src/app/(dashboard)/     → Pacientes, citas, historiales, medicamentos, 
                           hospitalizaciones, dietas, peluquería, 
                           configuraciones, auditoría, plugins
src/app/(public)/        → Booking público, widget embebido
src/components/ui/       → 27 componentes shadcn/ui
src/hooks/queries/       → 21 hooks React Query (use-*.ts)
src/services/            → 21 servicios HTTP (uno por dominio)
src/stores/              → Zustand: auth, sede, ui
src/lib/api-client.ts    → Axios con auto-refresh JWT
```

**Patrón:** `services/ → hooks/queries/ → pages`

## Backend (`vetxo-api/`)

```
src/auth/        → Login, registro, Google OAuth, forgot/reset password
src/patients/    → CRUD pacientes (paginado, búsqueda por dueño)
src/appointments/→ CRUD citas médicas (filtrado por sede)
src/medical-records/ → Historiales + Visitas + Tratamientos + Prescripciones
src/medications/ → Inventario de medicamentos (FeatureGuard)
src/hospitalizacion/ → Ingreso/egreso, kardex, constantes vitales
src/stock/       → Inventario y movimientos entre sedes
src/dietas/      → Planes nutricionales
src/peluqueria/  → Servicios de estética
src/booking/     → Reserva pública de citas
src/subscription/→ Plan, uso, PayPal (create/capture/webhook)
src/plans/       → CRUD planes (SUPER_ADMIN)
src/admin/       → Panel administrativo global
src/audit/       → Logs de auditoría (@Audit decorator)
```

**Prefijo API:** `/api/*` | **Docs:** `localhost:3001/api/docs`

## Base de Datos (26 tablas)

```
Plan → Clinica → Sede
                ↓
  Paciente → Historial → Visita → Tratamiento
                        → Prescripción
                        → Inmunización

  Medicamento → StockSede (por sede) → MovimientoStock
  Sede → Cita → Paciente
  Sede → Hospitalización → KardexItem
  Sede → CitaPeluqueria → ServicioPeluqueria
```

## Arquitectura Clave

| Concepto | Implementación |
|----------|---------------|
| Multi-tenancy | Cada registro lleva `clinicaId` |
| Multi-sede | Stock y citas separados por `Sede` |
| Plugins | `@Feature()` + `FeatureGuard` según plan |
| RBAC | 3 roles: OWNER, ADMIN, VETERINARIO |
| Auditoría | Decorador `@Audit()` en escrituras |
| API Proxy | Next.js rewrites `/api/*` → NestJS |
| JWT Auto-refresh | Cola de peticiones pendientes |

## Planes de Suscripción

- **Free** → Límites básicos
- **Pro** → Features intermedias
- **Stellar** → Features avanzadas
- **Enterprise** → Sin límites
