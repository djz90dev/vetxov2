<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:vetxo-context -->
## Goal
Evolve Vetxo UX with reusable components for sortable tables, illustrated empty states, skeleton loaders, and page-numbered pagination.

## Key Decisions
- `PaginationControls` component uses smart ellipsis — shows first, last, and pages around current.
- `EmptyState` component uses a rounded icon container with optional action button; `icon` defaults to `Inbox` but `Search` or custom can be passed.
- `TableSkeleton` renders configurable rows (default 5) and columns via `<Skeleton>` placeholder.
- `useSortable` hook works with any data type `T[]`, compares by `String.localeCompare('es')` for locale-aware sorting. Default sort is by first column (ascending) when no `defaultKey` provided.
- Sorting in `historiales/[id]` defaults to `fecha` for visitas and prescripciones, no default for tratamientos.
- Removed all `[...array].reverse()` calls since default sort order handles display order now.

## What Was Done (UX Polish Batch)
1. **Reusable `useSortable` hook** (`src/hooks/use-sortable.ts`)
2. **`EmptyState` component** (`src/components/ui/empty-state.tsx`)
3. **`TableSkeleton` component** (`src/components/ui/table-skeleton.tsx`)
4. **`PaginationControls` component** (`src/components/ui/pagination-controls.tsx`) — page number buttons with ellipsis

### Pages Updated
- `pacientes/page.tsx` — Sortable headers (nombre, especie, raza, dueno, telefono); `EmptyState` with action and search-aware messaging; `TableSkeleton` loading; `PaginationControls`.
- `medicamentos/page.tsx` — Sortable headers (nombre, presentacion, laboratorio, stock, precio, expiracion); `EmptyState` with action; `TableSkeleton`; `PaginationControls`.
- `usuarios/page.tsx` — Sortable headers (nombre, rol, email, telefono); `EmptyState` with action; `TableSkeleton`; `PaginationControls`.
- `historiales/[id]/page.tsx` — Sortable headers on all three tabs (visitas: fecha, motivo, veterinarioNombre; tratamientos: medicamentoNombre, dosis, frecuencia, duracion, via, inicio, estado; prescripciones: veterinarioNombre, fecha); `EmptyState` with actions on all three tabs; removed `[...].reverse()` calls.

## Relevant Files
- `src/hooks/use-sortable.ts`
- `src/components/ui/empty-state.tsx`
- `src/components/ui/table-skeleton.tsx`
- `src/components/ui/pagination-controls.tsx`
- `src/app/(dashboard)/pacientes/page.tsx`
- `src/app/(dashboard)/medicamentos/page.tsx`
- `src/app/(dashboard)/usuarios/page.tsx`
- `src/app/(dashboard)/historiales/[id]/page.tsx`

## Features Added
### 6. Timeline Visual
- `Timeline` component (`src/components/features/timeline.tsx`) merges visitas + tratamientos + prescripciones sorted chronologically (newest first).
- Each entry shows type icon (Stethoscope/Syringe/Pill), date, title, description, and "Ver detalle" link.
- Color-coded dots: blue for visits, green for treatments, purple for prescriptions.
- Added as 4th tab "Línea de Tiempo" in historiales/[id] page.

### 7. Export Historial to PDF
- `exportHistorialToPdf()` utility (`src/lib/export-pdf.ts`) generates A4 PDF with jspdf + html2canvas.
- Report includes: patient info header, visitas (with motivo/diagnostico/notas), tratamientos (table), prescripciones.
- "Descargar PDF" button next to "Imprimir" in historiales/[id].
- Multi-page support with automatic page breaks.

### 8. Reminders (Frontend)
- `Reminders` component (`src/components/features/reminders.tsx`) scans visitas for keywords: vacuna, desparasitacion, seguimiento.
- Calculates next due dates (1 year for vaccines, 3 months for deworming, 1 month for follow-up).
- Shows urgency badges: "Vencido" (overdue), "Próximo" (≤14 days), "Programado".
- Deduplicates by type, shows max 3, links back to the source visita.
- Renders above the tabs in historiales/[id].

### 9. Dashboard Charts
- `WeekdayChart` (`src/components/dashboard/weekday-chart.tsx`) shows appointment distribution across days of the week.
- Replaced decorative `Slideshow` with data-driven `WeekdayChart` in the dashboard.
- Bar chart with rounded tops, max bar size 32px.

## Known Limitations
- Backend `PaginationDto` caps `limit` at `@Max(100)` — DayAppointments previously sent `limit: 200` causing 400 error (fixed).
- Revenue charts and monthly patient trends need backend endpoints (not yet available).
- Reminders are frontend-inferred from keyword matching; no dedicated backend model exists.

## Pre-existing Context
- `CreateVisitaDto` whitelisted fields: `fecha`, `motivo`, `diagnostico`, `notas`, `veterinarioNombre`, `veterinarioId`.
- Peso stored in `notas` as `[Peso:X.X]` prefix (no `peso` field in DTO).
- Detail pages (`visitas/[visitaId]`, `tratamientos/[tratamientoId]`) find entity in `useHistorial()` array.
- Shared dialogs: `src/components/dialogs/visita-dialog.tsx`, `tratamiento-dialog.tsx`, `prescripcion-dialog.tsx`.

## Planes y Suscripciones

### Planes disponibles
| Plan   | Precio/mes | Pacientes | Usuarios | Features clave                     |
|--------|------------|-----------|----------|-------------------------------------|
| Free   | S/ 0       | 10        | 2        | Citas, historiales, medicamentos    |
| Pro    | S/ 29      | 100       | 5        | + Tratamientos, prescripciones, recordatorios |
| Stellar| S/ 59      | 500       | 15       | + PDF, reportes, soporte prioritario |
| Enterprise | S/ 99  | ∞         | ∞        | + API, branding, multi-sede, 24/7   |

### Backend (vetxo-api)
- `Plan` model en Prisma (`planes`): nombre, maxPacientes, maxUsuarios, features (JSON), precioMensual, precioAnual
- `Clinica` model: planId, planStatus (trialing|active|cancelled), trialEndsAt, billingPeriod (monthly|annual)
- `SubscriptionModule`: `GET /subscription/current`, `GET /subscription/usage`, `PATCH /subscription/upgrade`, `POST /subscription/cancel`
- `PlansModule`: CRUD de planes (SUPER_ADMIN)
- `checkPlanLimit()` se llama en `PatientsService.create()` y `UsersService.create()` antes de crear
- Registro asigna plan Free + 14 días trial automáticamente

### Frontend (vetxo)
- `src/types/api.ts`: `Plan`, `SubscriptionCurrent`, `UsageResponse` types alineados con backend
- `src/services/clinic-config.service.ts`: `plansService.list()`, `.getSubscription()`, `.getUsage()`, `.changePlan(planId, billingPeriod?)`
- `src/hooks/queries/use-clinic-config.ts`: `usePlans()`, `useCurrentSubscription()`, `useSubscriptionUsage()`, `useChangePlan()`
- `src/hooks/use-plan-features.ts`: `usePlanFeatures()` devuelve `canAccess(feature)`, `getLimit(resource)`, `planName`, `isUnlimited`
- `configuraciones/page.tsx`: `SubscriptionCard` con barras de uso reales, badge billingPeriod, alerta de trial próximo a vencer
- `sidebar.tsx`: Filtra "Medicamentos" según `canAccess("medicamentos")`
- `pricing.tsx` (landing): 4 planes (Free, Pro, Stellar, Enterprise) con toggle mensual/anual
- `PLANES.md`: Documentación completa de planes
<!-- END:vetxo-context -->
