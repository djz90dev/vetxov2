# Vetxo API — Fase 3: Medical Records

> **Fase 1:** Auth · Plans · Subscription · Admin · Infraestructura base  
> **Fase 2:** Users · Patients · Appointments · Paginación · Cross-clinic SUPER_ADMIN  
> **Fase 3:** Medical Records (historiales, visitas, tratamientos, prescripciones)  
> **Siguiente:** Fase 4 — Medications · Clinic Config · Dashboard

---

## 1. Resumen

Módulo de **historiales clínicos** con 4 entidades anidadas:

| Entidad | Endpoints | Propósito |
|---|---|---|
| **Historial** | CRUD | Registro maestro del historial de un paciente |
| **Visitas** | CRUD anidado | Consultas, diagnósticos, notas del veterinario |
| **Tratamientos** | CRUD anidado | Medicamentos recetados, dosis, duración |
| **Prescripciones** | CRUD anidado | Recetas médicas para imprimir |

Todas las entidades se acceden a través del historial:  
`/medical-records/:historialId/visits`, `/treatments`, `/prescriptions`

---

## 2. Endpoints

### 2.1 Historial

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/medical-records` | ADMIN · SUPER_ADMIN · VETERINARIO | Lista paginada. SUPER_ADMIN ve todos. `?search=` por nombre de paciente |
| `GET` | `/medical-records/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Detalle con visitas, tratamientos y prescripciones incluidas |
| `PATCH` | `/medical-records/:id` | ADMIN · SUPER_ADMIN · VETERINARIO | Actualizar metadata del historial |

> **Nota:** No hay `POST /medical-records` — los historiales se crean **automáticamente** al crear un paciente (Fase 2).

### 2.2 Visitas (anidadas)

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/medical-records/:historialId/visits` | Todos | Lista de visitas ordenadas por fecha DESC |
| `POST` | `/medical-records/:historialId/visits` | Todos | Crear visita (motivo, diagnóstico, notas, veterinario) |
| `PATCH` | `/medical-records/:historialId/visits/:id` | Todos | Actualizar visita |
| `DELETE` | `/medical-records/:historialId/visits/:id` | ADMIN · SUPER_ADMIN | Eliminar visita |

### 2.3 Tratamientos (anidados)

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/medical-records/:historialId/treatments` | Todos | Lista de tratamientos con datos del medicamento |
| `POST` | `/medical-records/:historialId/treatments` | Todos | Crear tratamiento (medicamento, dosis, frecuencia, duración) |
| `PATCH` | `/medical-records/:historialId/treatments/:id` | Todos | Actualizar (ej: cambiar estado a "completado") |
| `DELETE` | `/medical-records/:historialId/treatments/:id` | ADMIN · SUPER_ADMIN | Eliminar tratamiento |

### 2.4 Prescripciones (anidadas)

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/medical-records/:historialId/prescriptions` | Todos | Lista de prescripciones |
| `GET` | `/medical-records/:historialId/prescriptions/:id` | Todos | Detalle completo (para vista de impresión) |
| `POST` | `/medical-records/:historialId/prescriptions` | Todos | Crear prescripción con array de medicamentos en JSON |
| `PATCH` | `/medical-records/:historialId/prescriptions/:id` | Todos | Actualizar indicaciones, vigencia, medicamentos |
| `DELETE` | `/medical-records/:historialId/prescriptions/:id` | ADMIN · SUPER_ADMIN | Eliminar prescripción |

---

## 3. DTOs

### CreateVisitaDto

```json
{
  "fecha": "2026-07-10T00:00:00.000Z",
  "motivo": "revision",
  "diagnostico": "Paciente saludable",
  "notas": "Vacunación anual",
  "veterinarioNombre": "Dr. Ana Torres",
  "veterinarioId": "uuid"
}
```

### CreateTratamientoDto

```json
{
  "medicamentoId": "uuid (opcional)",
  "medicamentoNombre": "Amoxicilina",
  "dosis": "500mg",
  "frecuencia": "Cada 12 horas",
  "duracion": "7 días",
  "via": "Oral",
  "notas": "Tomar con alimentos",
  "inicio": "2026-07-10",
  "fin": "2026-07-17 (opcional)",
  "estado": "activo"
}
```

### CreatePrescripcionDto

```json
{
  "fecha": "2026-07-10T00:00:00.000Z",
  "medicamentos": [
    { "nombre": "Amoxicilina", "dosis": "500mg", "frecuencia": "Cada 12h", "duracion": "7 días" },
    { "nombre": "Meloxicam", "dosis": "0.5mg/kg", "frecuencia": "Una vez al día", "duracion": "5 días" }
  ],
  "indicaciones": "Tomar con alimentos",
  "veterinarioNombre": "Dr. Ana Torres",
  "veterinarioId": "uuid",
  "vigencia": "30 días"
}
```

---

## 4. Arquitectura

### Relaciones

```
Paciente ── 1 ── Historial ── N ── Visitas
                        │
                        ├── N ── Tratamientos ── N:1 ── Medicamento
                        │
                        └── N ── Prescripciones
```

- **Visitas**, **Tratamientos** y **Prescripciones** se crean siempre dentro de un historial existente
- No tienen `clinicaId` propio — el acceso se valida contra el `clinicaId` del historial padre
- **Tratamiento** puede referenciar un `Medicamento` del inventario (FK opcional)
- **Prescripcion** almacena medicamentos como `Json` (array flexible, no FK)

### Seguridad

| Regla | Implementación |
|---|---|
| Acceso por clínica | `verifyHistorialAccess()` compara `clinicaId` del historial vs JWT |
| SUPER_ADMIN cross-clinic | Sálta la verificación de `clinicaId` si el rol es SUPER_ADMIN |
| Roles por operación | `@Roles` en cada endpoint (DELETE requiere ADMIN+) |

---

## 5. Seed actualizado

| Entidad | Centro | PetCare | Total |
|---|---|---|---|
| Pacientes | 8 | 5 | **13** |
| Historiales | 5 | 2 | **7** |
| Visitas | 4 | 2 | **6** |
| Tratamientos | 0 | 0 | **0** |
| Prescripciones | 0 | 0 | **0** |
| Medicamentos | 8 | 2 | **10** |

Los tratamientos y prescripciones se crean vía API (son datos de uso diario, no se seedean).

---

## 6. Postman Collection

**Archivo:** `postman/phase-3.json`  
**+16 requests nuevas** sobre la Fase 2 (total ~51 requests).

### 📋 Medical Records (16 requests)

| Request | Descripción |
|---|---|
| Listar historiales | Guarda `{{historialId}}` |
| Buscar historial por paciente | `?search=Max` |
| Detalle de historial | Con visitas, tratamientos, prescripciones incluidas |
| Listar visitas del historial | Guarda `{{visitaId}}` |
| Crear visita | Con motivo, diagnóstico, veterinario |
| Actualizar visita | PATCH diagnóstico/notas |
| Eliminar visita | DELETE |
| Listar tratamientos | Guarda `{{tratamientoId}}` |
| Crear tratamiento | Con medicamento, dosis, frecuencia |
| Actualizar tratamiento (completar) | Cambia estado a "completado" |
| Eliminar tratamiento | DELETE |
| Listar prescripciones | Guarda `{{prescripcionId}}` |
| Crear prescripción | Array de medicamentos en JSON — guarda `{{prescripcionId}}` |
| Detalle de prescripción | Para imprimir |
| **Actualizar prescripción** | **PATCH indicaciones/vigencia** |
| Eliminar prescripción | DELETE |

### Flujo recomendado

```
1. Login como ADMIN (carlos@vetxo.com)
2. Listar historiales → guarda historialId (ej: Max)
3. Ver detalle del historial (visitas, tratamientos, prescripciones)
4. Crear visita en ese historial
5. Crear tratamiento
6. Crear prescripción → guarda prescripcionId
7. Ver detalle de prescripción (vista para imprimir)
8. Actualizar prescripción (PATCH indicaciones)
9. Completar tratamiento (PATCH estado)
```

---

*Documento generado para Vetxo API — Fase 3. Última actualización: Julio 2026.*
