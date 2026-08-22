# Seguridad — Hotfixes HIGH

## Contexto

Auditoría de robustez del backend realizada el 20/07/2026. Se identificaron 5 issues de severidad HIGH que fueron corregidos.

---

## Issue 1 — `forgotPassword` devolvía reset token en la response HTTP

**Archivo:** `src/auth/auth.service.ts`

**Problema:** El endpoint `POST /auth/forgot-password` retornaba el token de reset en el body de la respuesta:
```json
{ "message": "...", "resetToken": "eyJ..." }
```
Cualquier persona que conociera un email podía obtener un token válido y cambiar la contraseña (account takeover).

**Solución:**
1. Se creó `MailService` (`src/mail/mail.service.ts`) con nodemailer para envío de emails vía SMTP.
2. El token ahora se envía exclusivamente por email al dueño de la cuenta.
3. La response solo devuelve `{ message }`, sin el token.
4. Si no hay SMTP configurado, el servicio loggea el link en consola (modo dev).

**Env vars nuevas:**
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

---

## Issue 2 — Google OAuth incrustaba tokens en query string de la URL

**Archivos:** `src/auth/auth.controller.ts`, `vetxo/src/app/(auth)/auth/callback/page.tsx`

**Problema:** La redirect URL usaba `?accessToken=...&refreshToken=...`. Los tokens quedaban expuestos en:
- Browser history
- Server access logs
- Referer header hacia recursos de terceros en la página de callback

**Solución:**
- Backend: Cambió `?` → `#` en la URL de redirect (los fragmentos no se envían en Referer ni se loggean).
- Frontend: El callback ahora lee de `window.location.hash` en vez de `useSearchParams()`.

---

## Issue 3 — Hardcoded fallback para `JWT_REFRESH_SECRET`

**Archivo:** `src/auth/auth.service.ts`

**Problema:** 4 lugares usaban `process.env.JWT_REFRESH_SECRET || 'super-secret-refresh-key'`. Sin la env var, se usaba una clave conocida públicamente, permitiendo forjar refresh tokens.

**Solución:**
- Se agregó un getter privado `refreshSecret` que lanza `Error` si la env var no está definida.
- Los 4 usos fueron reemplazados por `this.refreshSecret`.
- Env var documentada en `.env.example`.

---

## Issue 4 — Double-booking por race condition en booking público

**Archivos:** `prisma/schema.prisma`, `src/booking/booking.service.ts`

**Problema:** `POST /booking/citas` (endpoint público sin auth) verificaba disponibilidad del slot y luego creaba la cita en operaciones separadas. Dos requests concurrentes podían pasar el check y crear dos citas en el mismo horario.

**Solución:**
1. Se agregó unique constraint en Prisma: `@@unique([clinicaId, fecha, hora])` en el modelo `Cita`.
2. `db push` ejecutado.
3. La verificación + creación se movió a una `$transaction` de Prisma.
4. Si la constraint única se viola (código P2002), se captura y devuelve `ConflictException`.

---

## Issue 5 — `HospitalizacionService.findAll` sin límite de paginación

**Archivo:** `src/hospitalizacion/hospitalizacion.service.ts`

**Problema:** El parámetro `limit` no tenía cota superior. Un request con `?limit=999999` podía causar degradación/memoria.

**Solución:**
```typescript
const limit = Math.min(rawLimit, 100)
```
Consistente con el resto de endpoints paginados del sistema que usan `@Max(100)`.
