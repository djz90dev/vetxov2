# 🧭 Vetxo — Roadmap

> **Origen:** Venezuela  
> **Stack:** Next.js 16 + NestJS 11 + PostgreSQL + Prisma  
> **Estado actual:** MVP funcional (~80% core completo)

---

## 1. Gaps Internos — Lo que falta en Vetxo

| # | Gap | Impacto | Prioridad |
|---|-----|---------|-----------|
<!-- | 1 | **Error boundaries** (`error.tsx`) | Si un componente crashea, toda la app se queda en blanco | 🔴 Crítica | -->

/------ TESTING----
| 2 | **Notificaciones backend** | Recordatorios de vacunas/desparasitaciones son frontend-only (keyword matching en visitas). No hay API ni programación real | 🔴 Alta |
/---------------

/-------Parcialmente
| 3 | **Trial expiration** | No se verifica si el trial expiró → usuarios con plan vencido siguen operando | 🔴 Alta |
/--------------

<!-- | 4 | **Upload de archivos** | `avatar`/`foto` existen en DB pero no hay endpoint — esperan base64. Sin soporte S3/multer | 🟡 Media | -->
<!-- | 5 | **Stripe / pagos reales** | `stripeCustomerId` y `stripeSubscriptionId` existen en `Clinica` pero no hay integración | 🟡 Media | -->
<!-- | 6 | **Audit trail** | Sin registro histórico de quién creó/modificó/eliminó qué | 🟡 Media | -->
<!-- | 7 | **Soft-deletes inconsistentes** | `Cita` y `Medicamento` usan hard delete. `Paciente`, `Usuario`, `Plan` usan soft delete | 🟢 Baja | -->
| 8 | **i18n** | Todo hardcoded en español. Sin soporte multi-idioma (next-intl / i18next) | 🟢 Baja |

<!-- | 9 | **Logging estructurado** | No hay Winston/Pino — solo `console.log` implícito en NestJS | 🟢 Baja | -->
<!-- | 10 | **Búsqueda global** | Solo busca pacientes desde el header. No busca historiales, medicamentos, usuarios | 🟢 Baja | -->
<!-- | 11 | **Facturación / Ingresos** | Stat card de "ingresos" en dashboard existe visualmente pero no hay endpoint con datos reales | 🟢 Baja | -->
/----- otra fase
| 12 | **2FA** | Badge "No configurado" en user detail — placeholder sin implementación | 🟢 Baja |
| 13 | **Operaciones bulk** | No hay selección múltiple, export masivo, ni acciones en lote en tablas | 🟢 Baja |
/-----
<!-- | 14 | **Refresh token rotation** | Los refresh tokens no se invalidan tras usarse | 🟡 Media | -->

---

## 2. Features vs OKVet — Lo que OKVet tiene y Vetxo no

| Feature OKVet | Prioridad Vetxo | Esfuerzo | Notas |
|---------------|----------------|----------|-------|
/-----PROXIMAMENTE
| **App móvil** (OkPet iOS/Android) | ⭐⭐⭐ | 🔴 2-3 sem | React Native / Expo. Cliente app + API adicional |
| **Facturación electrónica** (DIAN/SUNAT/SENIAT) | ⭐⭐⭐ | 🔴 3-5 sem | Depende del país. Requiere contador público + certificados fiscales |
| **Hospitalización / Kardex** | ⭐⭐⭐ | 🟡 1-2 sem | Ya existe `Visita` + `Tratamiento`. Extender con monitoreo, dosis schedule, constantes vitales |
| **Portal del paciente** (autogestión) | ⭐⭐ | 🔴 2-3 sem | Nuevo frontend (login, historial, citas propias) + auth independiente |
| **Citas online** (booking público) | ⭐⭐⭐ | 🟡 1-2 sem | Endpoint público + UI embebible + bloqueo de slots |
| **Firma digital** | ⭐⭐ | 🟢 3-5 días | Librería de firma PDF + envío por WhatsApp/email |
| **Seguimiento post-consulta** | ⭐⭐ | 🟡 1 sem | Workflow estados + recordatorios automáticos |
| **Odontogramas / Periodontogramas** | ⭐⭐ | 🟡 1-2 sem | UI específica con diagrama dental + DB |
| **Dietas nutricionales** | ⭐ | 🟢 2-3 días | CRUD + sugerencias por especie/raza/peso |
| **Peluquería / Spa** | ⭐ | 🟢 1 sem | Nuevo módulo (servicios, agenda, productos) |
| **Guardería** | ⭐ | 🟢 1 sem | Nuevo módulo (check-in/out, reportes diarios) |
| **Videoconsulta** | ⭐ | 🔴 3-4 sem | WebRTC (LiveKit / Daily) + sala virtual |
| **Mutuas / seguros** | ⭐ | 🟡 1-2 sem | Integración con aseguradoras (API o manual) |
| **Email marketing / campañas** | ⭐ | 🟢 3-5 días | Integración Mailchimp / SendGrid / Resend |
| **Datos antropométricos** | ⭐ | 🟢 2-3 días | Ya existe peso. Extender: IMC, percentiles, gráficas crecimiento |
| **Funcionalidades IA** | ⭐⭐ | 🟡 Varía | Diagnóstico asistido, predicción stock, recordatorios inteligentes |
/------------

---

## 3. Mejoras en Código Existente — Bugs, Deuda Técnica, UX

| # | Mejora | Archivos | Esfuerzo |
|---|--------|----------|----------|
<!-- | 1 | **Hardcoded "Lima"** → usar `clinicConfig` real (Venezuela) | `prescripciones/[prescripcionId]/page.tsx` | 🟢 15 min | -->
| 2 | **Error boundaries** (`error.tsx`) por ruta | Cada ruta dentro de `(dashboard)/` | 🟢 30 min |
| 3 | **Loading skeletons** en páginas que faltan | `citas`, `historiales`, `configuraciones`, `perfil` | 🟢 1h |
| 4 | **Revenue real** desde backend | `dashboard.service.ts` + endpoint `GET /dashboard/revenue` | 🟡 2h |
| 5 | **Soft-delete** en Citas y Medicamentos | `appointments.service.ts`, `medications.service.ts` | 🟢 1h |
| 6 | **Búsqueda global multi-entidad** | `header.tsx` + backend endpoint unificado | 🟡 3h |
| 7 | **Notificaciones backend** | Nuevo módulo + Prisma model `Notificacion` + cron/scheduler | 🟡 4h |
| 8 | **Structured logging** | Winston/Pino + interceptor global | 🟢 1h |
| 9 | **Stripe integración** | Webhooks + `subscription.service.ts` + checkout flow | 🔴 2-3 días |
| 10 | **Upload imágenes** (multer/S3) | Endpoint + avatar component + paciente foto | 🟡 4h |
| 11 | **Tests frontend** | Jest + React Testing Library / Cypress | 🟡 3-5 días |
| 12 | **PWA / offline support** | Service worker + manifest + next-pwa | 🟡 2h |
| 13 | **SEO** en landing | Metadatos dinámicos, sitemap, robots.txt | 🟢 1h |
| 14 | **Performance audit** | Lighthouse: lazy loading, bundle analysis, image optimization | 🟡 2h |
| 15 | **Dark mode polish** | Revisar contraste en componentes específicos | 🟢 1h |
| 16 | **Estados vacíos** en tabs de historial detail | Algunas tabs no muestran `EmptyState` si no hay datos | 🟢 30 min |

---

## 4. Arquitectura Propuesta para Próximos Features

### Módulo Notificaciones (Prioridad Alta)

```
Notificacion {
  id          UUID
  clinicaId   UUID FK
  tipo        Enum (recordatorio_cita, vacuna, desparasitacion, seguimiento, cumpleaños, stock_bajo)
  entidad     String ("cita", "paciente", "medicamento")
  entidadId   UUID
  mensaje     String
  programadaEn DateTime
  enviadaEn   DateTime?
  estado      Enum (pendiente, enviada, fallida)
  canal       Enum (email, whatsapp, sms)
  createdAt   DateTime
}
```

### Módulo Facturación (Prioridad Alta)

```
Factura {
  id            UUID
  clinicaId     UUID FK
  pacienteId    UUID FK
  citaId        UUID FK?
  numeroFactura String (auto-increment por clínica)
  subtotal      Float
  impuesto      Float
  total         Float
  metodoPago    Enum (efectivo, tarjeta, transferencia, seguro)
  estado        Enum (emitida, pagada, anulada, vencida)
  items         Json (array de {descripcion, cantidad, precioUnitario, total})
  emitidaEn     DateTime
  pagadaEn      DateTime?
  createdAt     DateTime
}
```

### Módulo Hospitalización / Kardex (Prioridad Alta)

```
Hospitalizacion {
  id            UUID
  clinicaId     UUID FK
  pacienteId    UUID FK
  historialId   UUID FK
  veterinarioId UUID FK
  ingreso       DateTime
  egreso        DateTime?
  motivo        String
  diagnostico   String?
  estado        Enum (activa, dada_de_alta, trasladada)
  jaula         String?
  notas         String?
}

KardexItem {
  id                UUID
  hospitalizacionId UUID FK
  tipo              Enum (medicamento, procedimiento, observacion, constante_vital)
  descripcion       String
  dosis             String?
  via               String?
  frecuencia        String?
  administradoPor   String
  constanteVital    Json? ({temperatura, frecuenciaCardiaca, frecuenciaRespiratoria, peso})
  aplicadoEn        DateTime
  observaciones     String?
  createdAt         DateTime
}
```

---

## 5. Timeline Sugerido

### Fase 1 — Estabilización (1-2 semanas)
- [ ] Error boundaries en todas las rutas
- [ ] Arreglar "Lima" hardcoded
- [ ] Soft-deletes consistentes
- [ ] Estados vacíos faltantes
- [ ] Loading skeletons

### Fase 2 — Core Completo (3-4 semanas)
- [ ] Notificaciones backend + scheduler
- [ ] Trial expiration enforcement
- [ ] Upload de archivos (avatars, fotos)
- [ ] Búsqueda global multi-entidad
- [ ] Revenue real en dashboard

### Fase 3 — Features Estratégicas (4-8 semanas)
- [ ] Hospitalización / Kardex
- [ ] Facturación electrónica (según país)
- [ ] Citas online (booking público)
- [ ] Portal del paciente

### Fase 4 — Competitividad (8-16 semanas)
- [ ] App móvil (React Native)
- [ ] Firma digital
- [ ] Odontogramas
- [ ] Peluquería / Spa
- [ ] Guardería
- [ ] Videoconsulta

### Fase 5 — Diferenciación (ongoing)
- [ ] IA: predicción de stock, diagnóstico asistido
- [ ] Marketing automation
- [ ] Dashboard avanzado con reportes exportables
- [ ] Integración con laboratorios y farmacias

---

## 6. OKVet Feature Parity Matrix

| Categoría | OKVet | Vetxo | Diferencia |
|-----------|-------|-------|------------|
| Historias clínicas | ✅ | ✅ | Equiparado |
| Agenda | ✅ | ✅ | Equiparado |
| Recordatorios | ✅ | 🟡 Frontend-only |
| Facturación electrónica | ✅ | ❌ | Brecha grande |
| Inventario | ✅ | ✅ | Equiparado |
| Citas online | ✅ | ❌ | Brecha media |
| App móvil | ✅ | ❌ | Brecha grande |
| Firma digital | ✅ | ❌ | Brecha media |
| Hospitalización | ✅ | 🟡 Básico (Visitas) |
| Marketing | ✅ | ❌ | Brecha media |
| Portal paciente | ✅ | ❌ | Brecha grande |
| Videoconsulta | ✅ | ❌ | Brecha grande |
| Peluquería/Spa | ✅ | ❌ | Brecha media |
| Guardería | ✅ | ❌ | Brecha media |
| Odontogramas | ✅ | ❌ | Brecha media |
| IA | ✅ | ❌ | Brecha media |
| Multi-idioma | ✅ (ES/EN/PT) | ❌ | Brecha media |
| Reportes | ✅ | 🟡 Básico |

**Brecha total estimada:** ~14 features diferencian a OKVet de Vetxo actualmente.  
**Las 3 más críticas para cerrar:** Facturación electrónica, App móvil, Citas online.

---

> 📌 **Nota:** Este roadmap es dinámico. Las prioridades pueden ajustarse según feedback de usuarios, cambios regulatorios (especialmente facturación electrónica por país) y recursos disponibles.
