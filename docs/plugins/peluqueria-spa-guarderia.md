# Plugin: Peluquería / Spa

## Estado
✅ **Activo** — disponible desde plan Pro

## ¿Qué es?
Catálogo digital de servicios de estética canina y felina. Permite dar de alta los servicios que ofrece la clínica (baño, corte, cepillado, spa) con sus precios. Es solo un catálogo — no hay agendamiento, check-in, ni historial por mascota.

### Funcionalidad actual (todo implementado)
- CRUD de servicios de peluquería/spa (crear, listar, ver detalle, editar, eliminar)
- Campos por servicio: nombre, descripción, duración en minutos, precio base
- Precios diferenciados por tamaño del animal (pequeño, mediano, grande) almacenados como JSON
- Lista paginada con búsqueda por nombre
- Vista detalle con edición in-place y confirmación de eliminación

## Arquitectura
- **Modelo DB**: `ServicioPeluqueria` en Prisma — `id`, `clinicaId`, `nombre`, `descripcion` (nullable), `duracionMinutos` (nullable int), `precioBase` (float), `precios` (JSON nullable — ej: `{ "grande": 50, "mediano": 40, "pequeno": 30 }`), `activo` (default true), `createdAt`, `updatedAt`
- **Backend**: módulo NestJS completo en `vetxo-api/src/modules/peluqueria/` — service, controller, dtos (create, update, pagination)
- **Frontend**: 
  - Lista: `/vetxo/src/app/(dashboard)/peluqueria/page.tsx`
  - Detalle/edición: `/vetxo/src/app/(dashboard)/peluqueria/[id]/page.tsx`
  - Hooks: `use-peluqueria.ts`
  - Servicio: `peluqueria.service.ts`
- **Sidebar**: con icono Scissors, featureKey `peluqueria`

### Feature key
`peluqueria` — presente en plan Pro, Stellar y Enterprise.

## Ideas a futuro (no implementado)

### Peluquería / Spa
- Agendamiento de citas de estética (integrar con el módulo de citas)
- Check-in de mascota para servicio (registrar llegada y entrega)
- Fotos del antes/después por servicio
- Plantillas de servicios rápidos (paquetes: "Baño + Corte + Cepillado")
- Productos utilizados (shampoo, acondicionador, perfumes) con inventario
- Historial de servicios por paciente
- Ficha de requerimientos del animal (agresivo, nervioso, necesita bozal, etc.)

### Guardería (módulo independiente)
- Check-in / check-out con registro de hora
- Jaulas o áreas asignadas por animal
- Reporte diario de actividades (comió, durmió, jugó, medicación)
- Precios por hora, medio día, día completo, semana

### General
- Reportes de ingresos por servicio
- Dashboard con servicios del día
- Personal asignado a cada servicio

## Dependencias
- Clinica — aislamiento multi-clínica por `clinicaId`
