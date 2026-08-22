# Plugin: Calculadoras

## Estado
✅ **Activo** — disponible desde plan Pro

## ¿Qué es?
Herramientas de cálculo veterinario agrupadas en un solo lugar. Originalmente se llamó "Herramientas" y se renombró a "Calculadoras" para ser más descriptivo.

### Funcionalidad actual
- Página principal `/calculadoras` con una grilla de tarjetas que enlazan a cada herramienta
- Redirección automática desde la ruta anterior `/herramientas`
- Acceso por sidebar con `featureKey: "herramientas"` (se mantiene el feature key legacy para no romper permisos existentes)

### Herramientas incluidas
No hay herramientas de cálculo implementadas aún — la página es un landing con cards placeholder listas para enlazar calculadoras veterinarias concretas.

## Arquitectura
- **Frontend**: `/vetxo/src/app/(dashboard)/calculadoras/page.tsx`
- **Sidebar**: entrada en `sidebar.tsx` con icono Wrench
- **Config**: `plugins.config.ts` (frontend y backend) — status `activo`, href `/calculadoras`, planMinimo `pro`

## Posibles expansiones
- Calculadora de dosis (pondera dosis por peso del animal)
- Calculadora de fluidoterapia
- Calculadora de índices corporales (BCS)
- Conversor de unidades veterinarias
- Calculadora de diluciones
- Calculadora de intervalos de medicación
- Cada calculadora podría ser un subplugin independiente con toggle individual
- Historial de cálculos recientes por clínica
- Favoritos por usuario

## Dependencias
- Ninguna externa (solo UI propia)
