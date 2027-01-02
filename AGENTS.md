# AGENTS.md — Atlas Cívico Veracruz

Guía técnica para colaboradores y agentes de código en este repositorio.

## 1. Arquitectura (Monolito Modular)

El proyecto es una aplicación estática en **React 19 + Vite 6 + TypeScript + MapLibre GL** bajo el workspace `frontend/`, acompañada de `data-pipeline/` (Python/Node) y desplegada en **AWS Amplify Gen 3** (`dist/`). No requiere servidor backend ni base de datos propia; revisa `docs/ARCHITECTURE.md` para detalles.

**Alcance actual:** solo el estado de Veracruz (`cve_ent = 30`) con todos sus municipios (212); no incluye otros estados. Aunque el contrato `StateAuditProvider` anticipa soporte multiestatal, la implementación tiene rutas `data/states/30/`, geometrías y el código `'30'` fijos; ver `docs/ARCHITECTURE.md` §3 antes de tocar ese supuesto.

Flujo estricto de dependencias (unidireccional):

```text
frontend/src/components/*  ──▶  frontend/src/state/*  ──▶  frontend/src/providers/*  ──▶  frontend/src/api/*
             │                           │                            │
             └───────────────────────────┴────────────────────────────┴──▶  frontend/src/domain/types.ts
```

### Reglas de límites entre módulos
1. **Ningún componente UI** (`frontend/src/components/**`), hook de estado (`frontend/src/state/**`) ni `App.tsx` debe importar clientes crudos (`frontend/src/api/orfis.ts`) ni proveedores concretos (`frontend/src/providers/orfisProvider.ts`). Toda consulta externa entra por `frontend/src/providers/registry.ts` usando `StateAuditProvider` en `frontend/src/domain/types.ts`, sin re-exports crudos desde el proveedor.
2. **Sin dependencias inversas hacia UI:** los hooks de datos viven en `frontend/src/state/` (nunca dentro de `components/`), y ningún archivo en `state/`, `providers/` o `api/` debe hacer imports runtime desde `components/`.
3. **Datos estáticos sin duplicar en el bundle:** los datasets del estado 30 van bajo `frontend/public/data/states/30/` (`munis.json`, `topology.json`, `zones-2026.json`, `stats-2026.json`, `pobreza-2020.json`, `obras-2026.json`, `photos-2026.json`) y el catálogo en `frontend/public/data/states/index.json`, para carga bajo demanda (`fetch`) sin duplicarlos en `frontend/src/data/` ni inflar el bundle JS. Municipios y zonas llegan como `StateCatalog` inmutable vía `CatalogProvider`/`useCatalog()` (`frontend/src/state/CatalogContext.tsx`); no exportes arreglos mutables ni uses `splice` en `frontend/src/data/`.
4. **Cartografía bajo demanda cacheada por estado:** `frontend/src/utils/cartography.ts` descarga `/data/states/{code}/topology.json` y cachea el resultado en `Map<string, PreparedCartography>` (limpiando la promesa cacheada si el `fetch` falla para permitir reintento).
5. **Hosting estático en producción (AWS Amplify):** en `PROD`, no hagas `fetch` a rutas de proxy local (`/api/...`) que en Amplify devuelven `200 text/html` (`index.html`); lee directo el snapshot estático en `frontend/public/data/states/30/photos-2026.json`. Al integrar APIs o tiles externos nuevos (Open-Meteo, RainViewer, etc.), actualiza en el mismo cambio tanto `frontend/security/cspPolicy.mjs` como `customHttp.yml`.

---

## 2. Buenas Prácticas de Código

- **Tamaño de archivo:** todo archivo de código (`.ts`, `.tsx`, `.css`, `.py`) debe mantenerse **< 500 líneas** (y estrictamente **< 1,000 líneas**, sin excepciones).
- **TypeScript estricto en app y tests:** `npm run typecheck` debe compilar con **0 errores** tanto `tsconfig.json` como `tsconfig.test.json` (este último debe conservar `"types": ["vite/client", "node"]` para módulos transitivos que usan `import.meta.env`). Evita `any` salvo en límites explícitos de librerías externas sin tipado.
- **Extracción de hooks y helpers:** al mover lógica fuera de un componente, revisa todas las referencias en JSX y confirma que no queden parámetros sin usar (`noUnusedParameters: true`) ni variables huérfanas antes de empujar.
- **Uso de `openspec/`:** reservar `openspec/` para cambios grandes o ambiguos de producto (ej. issue `#10` multiestatal), convirtiendo sus escenarios `WHEN/THEN` en tests ejecutables en CI. Para fixes pequeños o refactors internos, usar `/plan` y `npm run check` sin acumular specs congeladas.
- **Cero código muerto o andamiaje sin conectar:** no dejes hooks, proveedores o utilidades "preparadas para después" sin al menos un consumidor real en `src/` o `tests/` (`noUnusedLocals` de `tsc` no detecta archivos exportados huérfanos). Si se recorta o difiere alcance, elimina los archivos sin consumidores en el mismo cambio.
- **Sin duplicación:** extrae helpers o componentes compartidos en lugar de copiar lógica.
- **Búsqueda y filtros en español:** normaliza diacríticos (`NFD` sin tildes) mediante `normalizeSearchText()` para que `"panuco"`, `"cordoba"` o `"pavimentacion"` coincidan aunque el usuario omita acentos.
- **Claves únicas en mapas multi-entidad:** nunca uses el `slug` del municipio solo como clave global (`actopan`, `acatlan`, `emiliano-zapata` se repiten entre estados); usa `inegiCode` o `${stateCode}:${id}`.
- **Propiedades completas en etiquetas MapLibre:** si un handler de `hover`/`click` escucha sobre `muni-labels-layer`, incluye `population`, `inegiCode` y `subregion` en los puntos de etiqueta, no solo en los polígonos.
- **Comentarios y copy:**
  - En la interfaz de usuario usa **español claro para usuario final** (sin jerga técnica como `z-score`, `Lorenz`, `Gini`, `P25–P75`, `ciencia de datos` ni citas a artículos de ley en el aviso legal).
  - En el código, escribe comentarios sobrios explicando el *porqué*, sin etiquetas promocionales ni ruido de desarrollo.

---

## 3. Estándares UX / UI y Diseño

- **Tipografía:** `Public Sans` (con `tabular-nums` en todas las cifras, tablas y coordenadas).
- **Iconos:** exclusivamente **Microsoft Fluent UI Icons** (`@fluentui/react-icons`) a través de `src/components/Icon.tsx`. No reintroducir `lucide-react`.
- **Layout del panel:** panel lateral izquierdo anclado a altura completa en escritorio (`border-radius: 0`), y bottom sheet GPU (`translate3d` + `requestAnimationFrame`) en móvil (`<= 860px`).
- **Despeje de barra fija móvil:** compensa el desplazamiento `translate3d` en `.gm-panel-scroll` con `padding-bottom` suficiente para que el último control (ej. enlace legal) nunca quede oculto detrás de `.mobile-bottom-nav` ni `.gm-legend` tape la escala o el botón `i`.
- **Prohibido:** bento grids, tarjetas flotantes redundantes, divisores decorativos innecesarios o viñetas de puntos de colores en listas.
- **Accesibilidad:** mantener `WCAG 2.2 AA`, `:focus-visible`, `.sr-only`, `overscroll-behavior-y: contain` en móvil y `@media (prefers-contrast: more)`.

---

## 4. Veracidad de Datos

- **Solo fuentes oficiales verificables:** ORFIS (SIMVERP), INEGI (Censo 2020 / Marco Geoestadístico), CONEVAL (Pobreza Municipal 2020), SEFIPLAN, SIOP, IMT/SICT, CAPUFE, Open-Meteo y RainViewer.
- **Sin prensa como fuente:** notas periodísticas no respaldan cifras ni zonas; `frontend/tests/state-catalog.test.ts` rechaza `sourceIds` de prensa o inexistentes (spec `openspec/specs/state-catalog`).
- **Prohibido inventar datos o geometrías:** nunca generar polígonos ficticios, presupuestos estimados ni eventos no verificables para rellenar municipios faltantes.
- **Validación obligatoria antes de publicar datos nuevos:** ejecutar `python data-pipeline/validate_state.py --state 30` y confirmar **0 errores**.

---

## 5. Comandos de Desarrollo y Verificación (Linux / macOS / Windows)

```bash
# Desarrollo local
npm run dev -- --port 5173

# Verificación de tipos y build de producción
npm run build

# Verificación de arquitectura, tipos, lint (Biome) y datos
npm run check

# Smoke test de interfaz (Playwright, escritorio y móvil; requiere build)
npm run build && npm run test:e2e

# Auditoría directa de datasets estatales
python data-pipeline/validate_state.py --state 30
```

Flujo de integración (`develop` integra, `main` es producción; ambas protegidas con `verify`, `e2e` y 1 revisión):
1. Crea tu rama desde `develop` y abre el Pull Request hacia `develop`. `main` solo recibe cambios desde `develop`. Nunca te saltes la protección con `--admin` desde un agente.
2. Verifica que `npm run check` y `npm run build` terminen con código `0` (o supervisa CI en el PR con `gh run watch` / `gh run view --log-failed` si el entorno local no tiene acceso a npm).
3. Si tocaste UI o mapa, corre `npm run test:e2e` (escritorio `1440×900` y móvil `390×844`, **0 errores en consola**; spec `openspec/specs/quality-gates`) y revisa a ojo el cambio en navegador.
