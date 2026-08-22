# Vetxo API — Fase 5: Tests · Auth Refinement · Rate Limiting

> **Fase 1:** Auth · Plans · Subscription · Admin · Infraestructura base  
> **Fase 2:** Users · Patients · Appointments · Paginación · Cross-clinic SUPER_ADMIN  
> **Fase 3:** Medical Records (historiales, visitas, tratamientos, prescripciones)  
> **Fase 4:** Medications · Clinic Config · Dashboard  
> **Fase 5:** Tests · Auth Refinement · Rate Limiting  
> **Siguiente:** Fase 6 — Frontend stores + API client

---

## Índice

1. [Nuevas funcionalidades de auth](#1-nuevas-funcionalidades-de-auth)
2. [Rate limiting](#2-rate-limiting)
3. [Validación de password](#3-validación-de-password)
4. [Forgot / Reset password](#4-forgot--reset-password)
5. [Tests](#5-tests)
6. [Cómo probar](#6-cómo-probar)
7. [Postman Collection](#7-postman-collection)
8. [Pendientes resueltos](#8-pendientes-resueltos)
9. [Arquitectura de tests](#9-arquitectura-de-tests)

---

## 1. Nuevas funcionalidades de auth

| Funcionalidad | Endpoints | Archivos nuevos/modificados |
|---|---|---|
| **Rate limiting** | Global + login (5/min) + forgot-password (3/min) | `app.module.ts`, `auth.controller.ts` |
| **Password validation** | `POST /auth/register`, `POST /auth/reset-password` | `is-strong-password.decorator.ts`, `register.dto.ts`, `reset-password.dto.ts` |
| **Forgot password real** | `POST /auth/forgot-password` | `auth.service.ts` |
| **Reset password** | `POST /auth/reset-password` | `auth.service.ts`, `auth.controller.ts`, `reset-password.dto.ts` |
| **Unit tests** | Servicios Auth + Patients | `auth.service.spec.ts`, `patients.service.spec.ts` |
| **E2E tests** | API completa | `test/app.e2e-spec.ts`, `test/jest-e2e.json`, `test/setup.ts` |

---

## 2. Rate Limiting

### 2.1 Configuración global

```typescript
// app.module.ts
ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])
```

Todas las rutas heredan el límite de **60 requests por minuto**. Los endpoints sensibles tienen límites más estrictos vía `@Throttle()`.

### 2.2 Límites por endpoint

| Recurso | Límite | Strategy |
|---|---|---|
| `POST /auth/login` | **5 requests/minuto** | `@Throttle({ default: { limit: 5, ttl: 60000 } })` |
| `POST /auth/forgot-password` | **3 requests/minuto** | `@Throttle({ default: { limit: 3, ttl: 60000 } })` |
| `POST /auth/register` | 60/min (heredado) | Sin override |
| Todas las demás rutas | 60/min (heredado) | Sin override |

### 2.3 Paquete instalado

```
@nestjs/throttler
```

Se registra como `APP_GUARD` global — todas las rutas están protegidas por defecto.

---

## 3. Validación de Password

### 3.1 Regla

**Requisitos mínimos:**
- Mínimo **8 caracteres**
- Al menos **1 mayúscula** (A-Z)
- Al menos **1 minúscula** (a-z)
- Al menos **1 número** (0-9)
- Al menos **1 caracter especial** (`!@#$%^&*(),.?":{}|<>_-`)

### 3.2 Decorador custom

```typescript
// src/common/decorators/is-strong-password.decorator.ts
export function IsStrongPassword(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      // valida: length >= 8, mayúscula, minúscula, número, especial
    });
  };
}
```

### 3.3 Aplicado en

```typescript
// register.dto.ts
@IsStrongPassword()
password!: string;

// reset-password.dto.ts
@IsStrongPassword()
newPassword!: string;
```

### 3.4 Ejemplos

```
✅ Pass123!       → Válido
✅ MyStr0ng!Pass  → Válido
❌ password123    → Falta mayúscula y especial
❌ SHORT1!        → Muy corto
❌ weak           → Muy corto, falta número y especial
```

---

## 4. Forgot / Reset Password

### 4.1 Flujo

```
POST /auth/forgot-password { email } 
  → Busca usuario (sin leak si no existe)
  → Genera JWT firmado con type: 'password_reset', expira en 15 min
  → Devuelve { message, resetToken }

POST /auth/reset-password { token, newPassword }
  → Verifica JWT + type + expiración
  → Hashea nueva password con bcrypt
  → Actualiza en DB
  → Devuelve { message: 'Password reset successfully' }
```

### 4.2 Implementación

```typescript
// auth.service.ts
async forgotPassword(email: string) {
  const user = await this.prisma.usuario.findUnique({ where: { email } });
  if (!user) return { message: 'If the email exists, a reset link has been sent' };

  const resetToken = this.jwtService.sign(
    { sub: user.id, email: user.email, type: 'password_reset' },
    { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '15m' },
  );

  return { message: 'If the email exists, a reset link has been sent', resetToken };
}

async resetPassword(token: string, newPassword: string) {
  const payload = this.jwtService.verify(token, { ... });
  if (payload.type !== 'password_reset') throw new BadRequestException();
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await this.prisma.usuario.update({ where: { id: payload.sub }, data: { password: hashedPassword } });
  return { message: 'Password reset successfully' };
}
```

### 4.3 Seguridad

- **No leak de emails**: siempre devuelve el mismo mensaje exista o no el email
- **Token temporal**: expira a los 15 minutos
- **Token con propósito**: verifica `type: 'password_reset'` para evitar reuso de access tokens
- **En desarrollo**: el token se devuelve en la respuesta para testing
- **En producción**: se enviaría por email (integrar con SendGrid, Resend, etc.)

---

## 5. Tests

### 5.1 Unit Tests

**AuthService** (`src/auth/auth.service.spec.ts`) — **13 tests**

| # | Test | Escenario | Verifica |
|---|---|---|---|
| 1 | register - email duplicado | Email ya registrado | `ConflictException` |
| 2 | register - creación exitosa | Datos válidos | user + accessToken + refreshToken |
| 3 | login - usuario no existe | Email incorrecto | `UnauthorizedException` |
| 4 | login - usuario inactivo | `activo: false` | `UnauthorizedException` |
| 5 | login - password incorrecto | Wrong password | `UnauthorizedException` |
| 6 | login - login exitoso | Credenciales correctas | user + tokens |
| 7 | forgotPassword - email no existe | Email no registrado | Mensaje sin leak |
| 8 | forgotPassword - email existe | Email válido | `resetToken` generado |
| 9 | resetPassword - token inválido | JWT inválido | `BadRequestException` |
| 10 | resetPassword - wrong token type | Token de acceso reusado | `BadRequestException` |
| 11 | resetPassword - reset exitoso | Token válido + propósito correcto | Password actualizado |
| 12 | refreshToken - token inválido | Refresh token corrupto | `UnauthorizedException` |
| 13 | refreshToken - refresh exitoso | Token válido | Nuevos tokens |

**PatientsService** (`src/patients/patients.service.spec.ts`) — **14 tests**

| # | Test | Escenario | Verifica |
|---|---|---|---|
| 1 | findAll - paginated | Listado normal | `data` + `meta.total` + `meta.totalPages` |
| 2 | findAll - search by name/owner | `?search=Max` | `OR` filter applied |
| 3 | findAll - filter by especie | `?especie=gato` | `where.especie` filter |
| 4 | findAll - SUPER_ADMIN bypass | `?clinicaId=otra` | Cross-clinic query |
| 5 | findOne - encontrado | ID existe | Retorna paciente |
| 6 | findOne - no encontrado | ID no existe | `NotFoundException` |
| 7 | create - paciente + historial | Creación normal | Paciente creado + historial auto-creado |
| 8 | create - plan limit check | ADMIN crea | `checkPlanLimit` llamado |
| 9 | create - SUPER_ADMIN skip | SUPER_ADMIN crea | `checkPlanLimit` NO llamado |
| 10 | update - no encontrado | ID no existe | `NotFoundException` |
| 11 | update - actualización | Datos nuevos | Campos actualizados |
| 12 | remove - no encontrado | ID no existe | `NotFoundException` |
| 13 | remove - soft-delete | Eliminación normal | `activo: false` |
| 14 | remove - cross-clinic block | Otra clínica | `NotFoundException` |

### 5.2 E2E Tests

**`test/app.e2e-spec.ts`** — **18 tests** contra DB real con seed data

#### Auth (6 tests)

| Test | Request | Valida |
|---|---|---|
| Login exitoso | `POST /auth/login` | `200` + `accessToken` + `refreshToken` |
| Login inválido | Wrong password | `401` |
| Refresh token | `POST /auth/refresh` | `200` + nuevos tokens |
| Profile autenticado | `GET /auth/profile` | `200` + `email` |
| Profile sin token | `GET /auth/profile` | `401` |
| Forgot password | `POST /auth/forgot-password` | `200` + mensaje |

#### Protected endpoints (9 tests)

| Test | Request | Valida |
|---|---|---|
| List patients autenticado | `GET /patients` | `200` + `data` + `meta` |
| List patients sin auth | `GET /patients` | `401` |
| List appointments | `GET /appointments` | `200` + `data` |
| List medications | `GET /medications` | `200` + `data` |
| Dashboard stats | `GET /dashboard/stats` | `200` + `totalPacientes` + `totalCitas` + `citasHoy` + `totalMedicamentos` + `totalUsuarios` |
| Clinic config | `GET /clinic-config` | `200` + `nombreClinica` |
| Medical records | `GET /medical-records` | `200` + `data` |
| Stock bajo filter | `GET /medications?stockBajo=true` | `200` + `data` |
| Soft-delete patient | `DELETE /patients/:id` | `200` + `activo: false` |

#### SUPER_ADMIN (1 test)

| Test | Request | Valida |
|---|---|---|
| List clinics | `GET /admin/clinicas` | `200` + array con >= 2 clínicas |

#### Password validation (2 tests)

| Test | Request | Valida |
|---|---|---|
| Reject weak password | Register con `password: 'short'` | `400` |
| Reject no uppercase | Register con `password: 'nouppercase123!'` | `400` |

---

## 6. Cómo probar

### 6.1 Unit tests (rápidos, sin DB)

```bash
# Ejecutar todos los unit tests
npm test

# Output esperado:
# PASS src/auth/auth.service.spec.ts
# PASS src/patients/patients.service.spec.ts
# Tests: 27 passed, 27 total
```

### 6.2 E2E tests (requieren DB)

```bash
# 1. Asegurar DB corriendo
docker compose up -d db

# 2. Aplicar migrations + seed
npx prisma migrate dev --name init
npx prisma db seed

# 3. Ejecutar e2e tests
npm run test:e2e

# Output esperado:
# PASS test/app.e2e-spec.ts
# Tests: 18 passed, 18 total
```

### 6.3 Probar manualmente con curl

```bash
# 1. Login como ADMIN
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"carlos@vetxo.com","password":"password123"}' | node -e "
  process.stdin.on('data', d => console.log(JSON.parse(d).accessToken));
")

# 2. Listar pacientes
curl -s http://localhost:3000/patients -H "Authorization: Bearer $TOKEN" | jq .

# 3. Dashboard stats
curl -s http://localhost:3000/dashboard/stats -H "Authorization: Bearer $TOKEN" | jq .

# 4. Listar medicamentos con stock bajo
curl -s "http://localhost:3000/medications?stockBajo=true" -H "Authorization: Bearer $TOKEN" | jq .

# 5. Forgot password (devuelve token en desarrollo)
curl -s -X POST http://localhost:3000/auth/forgot-password \
  -H 'Content-Type: application/json' \
  -d '{"email":"carlos@vetxo.com"}' | jq .

# 6. Reset password (usar el token del paso anterior)
RESET_TOKEN="<token_del_paso_anterior>"
curl -s -X POST http://localhost:3000/auth/reset-password \
  -H 'Content-Type: application/json' \
  -d "{\"token\":\"$RESET_TOKEN\",\"newPassword\":\"NewStr0ng!Pass\"}" | jq .
```

### 6.4 Probar rate limiting

```bash
# Login 6 veces seguidas — la 6ta debe fallar con 429 Too Many Requests
for i in $(seq 1 6); do
  echo "Request $i:"
  curl -s -o /dev/null -w "HTTP %{http_code}\n" -X POST http://localhost:3000/auth/login \
    -H 'Content-Type: application/json' \
    -d '{"email":"carlos@vetxo.com","password":"password123"}'
done
```

### 6.5 Probar validación de password

```bash
# Password débil
curl -s -X POST http://localhost:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Test","apellido":"User","email":"test@test.com","clinica":"Test","password":"short"}' | jq .

# Password sin mayúscula
curl -s -X POST http://localhost:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Test","apellido":"User","email":"test2@test.com","clinica":"Test","password":"nouppercase123!"}' | jq .

# Password válido
curl -s -X POST http://localhost:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Test","apellido":"User","email":"test3@test.com","clinica":"Test","password":"ValidPass123!"}' | jq .
```

### 6.6 Probar con Swagger UI

```
http://localhost:3000/api/docs
```

Endpoints a probar:
- `POST /auth/forgot-password` → ver `resetToken` en response
- `POST /auth/reset-password` → resetear con ese token
- `GET /dashboard/stats` → ver métricas agregadas
- `GET /medications?stockBajo=true` → filtrar stock bajo

---

## 7. Postman Collection

**Archivo:** `postman/phase-5.json`  
**Total ~63 requests** (Fase 1-5).

### Cambios respecto a Fase 4

| Request | Cambio | Variable que setea |
|---|---|---|
| **Forgot Password** | ✅ Actualizado — ahora llama al servicio real y guarda el token | `{{resetToken}}` |
| **Reset Password** | ✅ Nuevo — usa `{{resetToken}}` + nueva contraseña | — |

### Flujo para probar reset password

```
1. 🔓 Auth → Forgot Password (carlos@vetxo.com)
   → Response: { resetToken: "eyJ..." }
   → Test script guarda {{resetToken}} automáticamente

2. 🔓 Auth → Reset Password
   → Body: { token: "{{resetToken}}", newPassword: "NewStrongPass123!" }
   → Response: { message: "Password reset successfully" }

3. 🔓 Auth → Login (ADMIN - Vetxo Centro)
   → Usar nueva contraseña: NewStrongPass123!
   → Verificar que login funciona con la nueva password
```

### Requests disponibles por sección

| Sección | Requests |
|---|---|
| 🔓 Auth | 8 (Register, 3 Logins, Refresh, Forgot, **Reset**, Profile) |
| 🔓 Plans | 2 |
| 🔒 Subscription | 5 |
| 🔐 Admin | 3 |
| 👥 Users | 8 |
| 🐾 Patients | 7 |
| 📅 Appointments | 8 |
| 📋 Medical Records | 16 |
| 💊 Medications | 7 |
| ⚙️ Clinic Config | 2 |
| 📊 Dashboard | 1 |

---

## 8. Pendientes resueltos (de Fase 1)

| Ítem | Estado | Implementación |
|---|---|---|
| Rate limiting en auth | ✅ | `@nestjs/throttler` con 5/min login + 3/min forgot-password |
| Validación de password | ✅ | `@IsStrongPassword()` decorator custom |
| Forgot-password real | ✅ | JWT reset token, 15min expiry, reset endpoint |
| Tests unitarios | ✅ | 27 tests (Auth 13 + Patients 14) |
| Tests e2e | ✅ | 18 tests contra DB real |
| Paginación en listados | ✅ | Completado en Fase 2 |

### Aún pendiente

| Ítem | Prioridad | Nota |
|---|---|---|
| Refresh token rotación | Baja | Invalidar refresh token viejo al refrescar |
| Logging estructurado | Media | Winston/Pino para producción |
| Stripe integración | Baja | Pagos reales (futuro) |
| Verificación de trial expirado | Media | Middleware que bloquee clínicas con trial vencido |

---

## 9. Arquitectura de tests

### 9.1 Estructura de archivos

```
src/
  auth/
    auth.service.spec.ts        → 13 unit tests
  patients/
    patients.service.spec.ts    → 14 unit tests
test/
  jest-e2e.json                 → Configuración de Jest para e2e
  setup.ts                      → Variables de entorno para tests
  app.e2e-spec.ts               → 18 e2e tests
```

### 9.2 Configuración de Jest

```json
// test/jest-e2e.json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": "..",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" },
  "moduleNameMapper": { "^@/(.*)$": "<rootDir>/src/$1" },
  "setupFiles": ["<rootDir>/test/setup.ts"]
}
```

### 9.3 Dependencias instaladas

| Paquete | Uso |
|---|---|
| `jest` | Test runner |
| `ts-jest` | TypeScript transformer para Jest |
| `@types/jest` | Type definitions |
| `supertest` | HTTP assertions para e2e |
| `@types/supertest` | Type definitions |
| `@nestjs/testing` | NestJS testing utilities |

### 9.4 Cómo agregar nuevos tests

```typescript
// 1. Unit test para un nuevo servicio
// src/<module>/<service>.spec.ts
import { Test } from '@nestjs/testing';

describe('NewService', () => {
  let service: NewService;
  let prisma: any;

  beforeEach(async () => {
    prisma = { /* mock methods */ };
    const module = await Test.createTestingModule({
      providers: [NewService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(NewService);
  });

  it('should do something', async () => {
    // test
  });
});
```

```typescript
// 2. E2E test para nuevo endpoint
// test/app.e2e-spec.ts (agregar dentro de describe('Vetxo API (e2e)'))
it('GET /new-endpoint - should return data', async () => {
  const res = await request(app.getHttpServer())
    .get('/new-endpoint')
    .set('Authorization', `Bearer ${accessToken}`)
    .expect(200);
  expect(res.body).toHaveProperty('data');
});
```

### 9.5 Buenas prácticas

- **Unit tests**: mockear PrismaService y servicios externos, testear lógica de negocio
- **E2E tests**: usar DB real con seed, testear integración completa
- **No hardcodear IDs**: obtener datos de responses anteriores
- **Testear casos borde**: 404, 401, 403, validación, paginación vacía
- **Independencia**: cada test debe poder correr solo

---

*Documento generado para Vetxo API — Fase 5. Última actualización: Julio 2026.*
