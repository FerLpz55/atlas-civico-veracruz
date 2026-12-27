# AGENTS.md — Atlas Cívico Veracruz

Guía técnica para colaboradores y agentes de código en este repositorio.

## 1. Arquitectura (Monolito Modular)

El proyecto es una aplicación estática en **React 19 + Vite 6 + TypeScript + MapLibre GL** desplegada en **AWS Amplify Gen 3**. No requiere servidor backend ni base de datos propia; los datasets pesados se procesan offline con Python y se sirven como JSON estáticos por estado.

Flujo estricto de dependencias (unidireccional):

```text
src/components/*  ──▶  src/state/*  ──▶  src/providers/*  ──▶  src/api/*
        │                   │                   │
        └───────────────────┴───────────────────┴──▶  src/domain/types.ts
```

### Reglas de límites entre módulos
1. **Ningún componente UI** (`src/components/**`) debe importar clientes crudos de APIs estatales (`src/api/orfis.ts`, etc.). Toda consulta externa entra por `src/providers/registry.ts` usando el contrato `StateAuditProvider` en `src/domain/types.ts`.
2. **Datos estáticos por estado** van bajo `public/data/states/{cve_ent}/` (`index.json`, `munis.json`, `topology.json`, `stats-2026.json`, `pobreza-2020.json`, `obras-2026.json`) para carga bajo demanda sin inflar el bundle JS.
3. **Cartografía cacheada por estado:** `src/utils/cartography.ts` cachea en `Map<string, PreparedCartography>`.

---

## 2. Buenas Prácticas de Código

- **Tamaño de archivo:** todo archivo de código (`.ts`, `.tsx`, `.css`, `.py`) debe mantenerse idealmente **< 500 líneas** (y estrictamente **< 1,000 líneas**). La única excepción histórica es geometría GeoJSON precomputada (`src/data/municipalGeometries.ts`).
- **TypeScript estricto:** `tsc` debe compilar con **0 errores**. Evita `any` salvo en límites explícitos de librerías externas sin tipado.
- **Sin duplicación:** extrae helpers o componentes compartidos en lugar de copiar lógica.
- **Comentarios y copy:**
  - En la interfaz de usuario usa **español claro para usuario final** (sin jerga técnica como `z-score`, `Lorenz`, `Gini`, `P25–P75`, `ciencia de datos` ni citas a artículos de ley en el aviso legal).
  - En el código, escribe comentarios sobrios explicando el *porqué*, sin etiquetas promocionales ni ruido de desarrollo.

---

## 3. Estándares UX / UI y Diseño

- **Tipografía:** `Public Sans` (con `tabular-nums` en todas las cifras, tablas y coordenadas).
- **Iconos:** exclusivamente **Microsoft Fluent UI Icons** (`@fluentui/react-icons`) a través de `src/components/Icon.tsx`. No reintroducir `lucide-react`.
- **Layout del panel:** panel lateral izquierdo anclado a altura completa en escritorio (`border-radius: 0`), y bottom sheet GPU (`translate3d` + `requestAnimationFrame`) en móvil (`<= 860px`).
- **Prohibido:** bento grids, tarjetas flotantes redundantes, divisores decorativos innecesarios o viñetas de puntos de colores en listas.
- **Accesibilidad:** mantener `WCAG 2.2 AA`, `:focus-visible`, `.sr-only`, `overscroll-behavior-y: contain` en móvil y `@media (prefers-contrast: more)`.

---

## 4. Veracidad de Datos

- **Solo fuentes oficiales verificables:** ORFIS (SIMVERP), INEGI (Censo 2020 / Marco Geoestadístico), CONEVAL (Pobreza Municipal 2020), SEFIPLAN, SIOP, IMT/SICT, CAPUFE, Open-Meteo y RainViewer.
- **Prohibido inventar datos o geometrías:** nunca generar polígonos ficticios, presupuestos estimados ni eventos no verificables para rellenar municipios faltantes.
- **Validación obligatoria antes de publicar datos nuevos:** ejecutar `python scripts/pipeline/validate_state.py --state <cve_ent>` y confirmar **0 errores**.

---

## 5. Comandos de Desarrollo y Verificación (Windows PowerShell)

```powershell
# Desarrollo local
npm run dev -- --port 5173

# Verificación de tipos y build de producción
npm run build

# Auditoría de datasets estatales
python scripts/pipeline/validate_state.py --state 30
```

Antes de hacer `git push origin main`:
1. Verifica que `npm run build` termine con código `0`.
2. Verifica que `validate_state.py` reporte `0` errores.
3. Si tocaste UI o mapa, valida en navegador (escritorio `1440×900` y móvil `390×844`) con **0 errores en consola**.
