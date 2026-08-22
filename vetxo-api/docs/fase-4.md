# Vetxo API — Fase 4: Medications · Clinic Config · Dashboard

> **Fase 1:** Auth · Plans · Subscription · Admin · Infraestructura base  
> **Fase 2:** Users · Patients · Appointments · Paginación · Cross-clinic SUPER_ADMIN  
> **Fase 3:** Medical Records (historiales, visitas, tratamientos, prescripciones)  
> **Fase 4:** Medications · Clinic Config · Dashboard  
> **Siguiente:** Fase 5 — Tests (unit + e2e) · Auth refinement

---

## 1. Resumen

Tres módulos que completan el backend de negocio:

| Módulo | Modelo | Endpoints | Propósito |
|---|---|---|---|
| **Medications** | `Medicamento` | 5 CRUD | Inventario de medicamentos con alerta de stock bajo |
| **Clinic Config** | `Configuracion` | 2 (get/patch) | Configuración singleton por clínica |
| **Dashboard** | — | 1 (stats) | Conteos agregados para la vista principal |

---

## 2. Medications

### 2.1 Endpoints

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/medications` | ADMIN · SUPER_ADMIN · VETERINARIO | Lista paginada. Filtros: `?search=`, `?stockBajo=true`. SUPER_ADMIN ve todos con `?clinicaId=` |
| `GET` | `/medications/:id` | Todos | Detalle con `_count.tratamientos` |
| `POST` | `/medications` | Todos | Crear medicamento (sin plan limit) |
| `PATCH` | `/medications/:id` | Todos | Actualizar stock, precio, etc. |
| `DELETE` | `/medications/:id` | ADMIN · SUPER_ADMIN | Eliminar del inventario |

### 2.2 DTOs

**CreateMedicationDto** — todos los campos requeridos:
```json
{
  "nombre": "Amoxicilina",
  "laboratorio": "Genfar",
  "stock": 50,
  "stockMinimo": 10,
  "precio": 25.99,
  "presentacion": "Caja x 10 tabletas de 500mg",
  "expiracion": "2027-06-15",
  "descripcion": "Antibiótico de amplio espectro"
}
```

**QueryMedicationDto**: `search`, `stockBajo` (`?stockBajo=true` filtra donde `stock < stockMinimo`), `page`, `limit`, `clinicaId` (SUPER_ADMIN).

---

## 3. Clinic Config

### 3.1 Endpoints

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/clinic-config` | Todos | Obtiene configuración. **Crea defaults automáticos** si no existe |
| `PATCH` | `/clinic-config` | ADMIN · SUPER_ADMIN | Actualiza campos de configuración |

### 3.2 DTO

**UpdateClinicConfigDto** — todos opcionales (merge parcial):
```json
{
  "nombreClinica": "Vetxo Centro Veterinario",
  "direccion": "Av. Siempre Viva 742, Lima",
  "telefono": "+51 999 888 777",
  "email": "contacto@vetxo.com",
  "horario": { "lun": "9:00-18:00", "mar": "9:00-18:00" },
  "notificaciones": { "email": true, "sms": false },
  "tema": "light"
}
```

### 3.3 Defaults al crear

```json
{
  "nombreClinica": "",
  "direccion": "",
  "telefono": "",
  "email": "",
  "horario": {},
  "notificaciones": { "email": true, "sms": true },
  "tema": "light"
}
```

---

## 4. Dashboard

### 4.1 Endpoint

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Todos | Conteos agregados para la clínica actual |

### 4.2 Response

```json
{
  "totalPacientes": 8,
  "totalCitas": 8,
  "citasHoy": 2,
  "citasSemana": 5,
  "citasMes": 8,
  "totalHistoriales": 5,
  "totalMedicamentos": 8,
  "medicamentosStockBajo": 2,
  "totalUsuarios": 3
}
```

### 4.3 Comportamiento cross-clinic

SUPER_ADMIN puede pasar `?clinicaId=` para obtener stats de cualquier clínica. Sin el query param, usa la clínica del token.

---

## 5. Seed

Sin cambios — la seed existente ya crea 10 medicamentos (8 en Vetxo Centro + 2 en PetCare Lima), configuración se crea via API (singleton auto-create en GET).

---

## 6. Postman Collection

**Archivo:** `postman/phase-4.json`  
**+10 requests nuevas** sobre la Fase 3.

| Sección | Requests | Descripción |
|---|---|---|
| 💊 Medications | 7 | List, search, stockBajo, detail, create, update, delete |
| ⚙️ Clinic Config | 2 | Get (auto-create), update |
| 📊 Dashboard | 1 | Stats endpoint |

### Flujo recomendado

```
1. Login como ADMIN (carlos@vetxo.com)
2. 💊 Medications → Listar → Crear → Buscar → Stock bajo → Actualizar → Eliminar
3. ⚙️ Clinic Config → Obtener → Actualizar nombre/horario/tema
4. 📊 Dashboard → Stats (ver conteos actualizados)
```

---

## 7. Resumen de Fases Completadas

| Fase | Módulos | Endpoints |
|---|---|---|
| **1** | Auth, Plans, Subscription, Admin, infra | ~20 |
| **2** | Users, Patients, Appointments | ~35 |
| **3** | Medical Records (visitas, tratamientos, prescripciones) | ~51 |
| **4** | Medications, Clinic Config, Dashboard | ~61 |
| **5+** | Tests, Auth refinement, Frontend | — |

---

*Documento generado para Vetxo API — Fase 4. Última actualización: Julio 2026.*
