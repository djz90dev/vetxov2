# Plugin: Dietas Nutricionales

## Estado
✅ **Activo** — disponible desde plan Pro

## ¿Qué es?
Sistema de prescripción y seguimiento de dietas nutricionales para pacientes veterinarios. Permite crear dietas personalizadas asociadas a un paciente con tipo de dieta, ingredientes y notas.

### Funcionalidad actual
- CRUD completo de dietas (crear, listar, ver detalle, editar, eliminar)
- Asociación de cada dieta a un paciente (`Paciente`) y clínica (`Clinica`)
- Campos: nombre, tipo (enum: `mantenimiento`, `perdida_peso`, `renal`, `hepatico`, `gastrointestinal`, `alergia`, `diabetes`, `cachorro`, `geriatrico`, `personalizado`), ingredientes, notas, activo/inactivo
- Búsqueda por nombre, tipo, nombre del paciente o propietario
- Búsqueda global: las dietas aparecen en el buscador del header cuando el plugin está activo
- Paginación (10 por página)
- Sidebar con icono Apple, featureKey `dietas`

## Arquitectura
- **Modelo DB**: `Dieta` en Prisma — `id`, `clinicaId`, `pacienteId`, `nombre`, `tipo`, `ingredientes` (text), `notas` (text), `activo`, `createdAt`, `updatedAt`
- **Backend**: módulo NestJS completo en `vetxo-api/src/modules/dietas/` — service, controller, dtos (create, update, pagination query)
- **Frontend**: 
  - Lista: `/vetxo/src/app/(dashboard)/dietas/page.tsx`
  - Detalle/edición: `/vetxo/src/app/(dashboard)/dietas/[id]/page.tsx`
  - Hooks: `use-dietas.ts`
  - Servicio: `dietas.service.ts`
- **Búsqueda global**: backend query en `search.service.ts`, frontend en `header.tsx` con feature gating

### Feature key
`dietas` — presente en plan Pro, Stellar y Enterprise.

## Posibles expansiones
- Plantillas de dietas prediseñadas por especie/tamaño
- Generación automática de PDF con la dieta para entregar al cliente
- Tabla nutricional con requerimientos diarios (kcal, proteínas, grasas)
- Historial de dietas anteriores por paciente
- Programación de recordatorios para cambio de dieta
- Compatibilidad con proveedores de alimento (recomendación de marcas)
- Reportes: "pacientes en dieta renal", "dietas más prescritas", etc.
- Valoración nutricional guiada (checklist por especie)
- Módulo de recetas con ingredientes y modo de preparación
- Integración con el módulo de citas: "recordar evaluar dieta en próxima cita"

## Dependencias
- Pacientes — cada dieta se asocia a un paciente existente
- Clinica — aislamiento multi-clínica por `clinicaId`
