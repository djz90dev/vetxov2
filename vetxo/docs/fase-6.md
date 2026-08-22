# Fase 6 — Frontend Integration

## Resumen
Conexión del frontend Next.js con la API real de NestJS. Se reemplazaron datos mock + localStorage por llamadas reales al backend usando Zustand, TanStack Query y Axios.

## Sub-fases

### 6.1 — Infraestructura
- **Dependencias:** `zustand`, `@tanstack/react-query`, `axios`
- **API Client:** `src/lib/api-client.ts` — Axios instance con:
  - `baseURL` desde `NEXT_PUBLIC_API_URL` + `/api`
  - Interceptor de request: adjunta `Authorization: Bearer <token>`
  - Interceptor de response: refresh automático en 401, logout si falla
- **QueryClient:** en `src/components/providers.tsx` con staleTime 5min, retry 1
- **Env:** `.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:3000`

### 6.2 — Auth Store (Zustand)
- **Store:** `src/stores/auth-store.ts`
  - Estado: `user`, `accessToken`, `refreshToken`, `isLoading`, `error`
  - Acciones: `login()`, `logout()`, `refreshAccessToken()`, `loadFromStorage()`
  - Persistencia en localStorage bajo key `vetxo-auth`
- **Login page:** reemplaza mock por `authStore.login()` → redirect a `/dashboard`
- **AuthGuard:** `src/components/layout/auth-guard.tsx` — redirige a `/login` si no hay session
- **Header:** usa `authStore.user` para nombre/rol/avatar + logout

### 6.3 — API Service Layer (`src/services/`)
| Archivo | Endpoints |
|---|---|
| `auth.service.ts` | login, register, refresh, profile, forgot/reset password |
| `patients.service.ts` | CRUD + search + especie filter + pagination |
| `appointments.service.ts` | CRUD + date range + estado + veterinarioId + pagination |
| `medical-records.service.ts` | CRUD historiales + nested visitas/tratamientos/prescripciones |
| `medications.service.ts` | CRUD + search + stock bajo + pagination |
| `users.service.ts` | CRUD + search + rol filter + pagination |
| `dashboard.service.ts` | stats endpoint |
| `clinic-config.service.ts` | get/update config + plans + subscription |

Cada servicio retorna el `AxiosResponse` completo (`.data` para acceder al body).

### 6.4 — TanStack Query Hooks (`src/hooks/queries/`)
Un archivo por módulo que expone:

- **Queries:** `useList(filters?)`, `useGet(id)` — auto-enabled, caching 5min
- **Mutations:** `useCreate()`, `useUpdate()`, `useDelete()` — invalidación automática

| Hooks | Queries | Mutations |
|---|---|---|
| `use-auth` | — | login, register, forgot/reset password |
| `use-patients` | `usePatients`, `usePatient` | create, update, delete |
| `use-appointments` | `useAppointments`, `useAppointment` | create, update, delete |
| `use-medical-records` | `useHistoriales`, `useHistorial`, `useTratamientos`, `usePrescripciones`, `usePrescripcion` | create/update/delete for historial, visita, tratamiento, prescripcion |
| `use-medications` | `useMedications`, `useMedication` | create, update, delete |
| `use-users` | `useUsers`, `useUser` | create, update, delete |
| `use-dashboard` | `useDashboardStats` | — |
| `use-clinic-config` | `useClinicConfig`, `usePlans`, `useCurrentSubscription` | update config, change plan |

### 6.5 — Pages conectadas
| Page | Hook principal | Cambios |
|---|---|---|
| `/dashboard` | `useDashboardStats`, `useAppointments`, `usePatients` | Stats cards reales, citas próximas, últimos pacientes |
| `/pacientes` | `usePatients(filters)` | Búsqueda + filtro especie + paginación real |
| `/citas` | `useAppointments`, `useCreateAppointment`, `useDeleteAppointment` | Calendario con datos reales, crear/eliminar citas |
| `/medicamentos` | `useMedications`, `useCreateMedication` | CRUD real, stock bajo, paginación |
| `/usuarios` | `useUsers(filters)` | Búsqueda + filtro rol + paginación |
| `/historiales` | `useHistoriales` | Lista con visitas count, paginación |
| `/configuraciones` | `useClinicConfig`, `useUpdateClinicConfig` | Info clínica + horarios + tema persistente |

## Types
- **`src/types/index.ts`** — tipos originales del frontend (no modificados)
- **`src/types/api.ts`** — nuevos tipos que reflejan la respuesta exacta del backend:
  - `User`, `LoginResponse`, `RefreshResponse`, `ApiError`
  - `PaginatedResponse<T>` con `data` + `meta: { total, page, limit, totalPages }`
  - `PacienteAPI`, `CitaAPI`, `HistorialAPI`, `VisitaAPI`, `TratamientoAPI`, `PrescripcionAPI`, `MedicamentoAPI`, `DashboardStats`, `Plan`, `SubscriptionCurrent`

## Cómo probar
1. Backend: `docker compose up -d db --remove-orphans` → `npx prisma migrate dev --name init` → `npx prisma db seed` → `npm run start:dev`
2. Frontend: `npm run dev`
3. Abrir `http://localhost:4200/login`
4. Credenciales: `carlos@vetxo.com` / `password123`
