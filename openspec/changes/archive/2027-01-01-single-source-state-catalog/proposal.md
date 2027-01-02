# Proposal

## Why

El catálogo de Veracruz tiene dos fuentes de verdad y estado global mutable. Los metadatos de las zonas curadas viven en `frontend/src/data/zones2026.ts` (dentro del bundle JS) y sus geometrías en `frontend/public/data/states/30/zones-2026.json`, unidos solo por `id`. Además, `MUNICIPALITIES` es un arreglo del módulo que `loadVeracruzCatalog` rellena con `splice`, y lo leen directamente 10 módulos. Funciona solo porque `App` espera a `ready`. Esto viola AGENTS §1.3 (datos estáticos sin duplicar en el bundle) y deja pasar errores silenciosos: una zona sin geometría desaparece del mapa sin aviso, y un módulo que lea `MUNICIPALITIES` antes de tiempo ve un arreglo vacío.

## What Changes

- **BREAKING (formato de datos):** `zones-2026.json` pasa de `{ telefericoLine, zones: { id: geometry } }` a `{ telefericoLine, zones: [ { id, name, municipalityId, municipalityName, theme, status2026, keyFigure, summary, sourceIds, geometry } ] }`. Se elimina `frontend/src/data/zones2026.ts`.
- Nuevo catálogo inmutable `StateCatalog` (`municipalities`, `byId`, `zones`, `zonesById`, `telefericoLine`, `totalPopulation`) que arma `buildStateCatalog()` (pura) y carga `loadStateCatalog(stateCode)` una sola vez, con reintento si falla.
- Se elimina el arreglo mutable `MUNICIPALITIES`. El catálogo se entrega por `CatalogProvider` / `useCatalog()` (`frontend/src/state/CatalogContext.tsx`) a componentes y hooks, y por parámetro a los módulos no React (`utils/cartography.ts`, `components/map/mapLayers.ts`).
- `utils/cartography.ts` deja de descargar `zones-2026.json` por su cuenta: usa las zonas del catálogo (una sola descarga).
- Se elimina `REGION_BOUNDS` (duplicaba `STATE_CONFIGS['30']` de `providers/registry.ts`). `CORRIDOR_SUMMARY` se reduce a `STATE_SUMMARY_COPY` (solo textos) y la población estatal se calcula a partir del catálogo en vez de ir fija.
- `data-pipeline/validate_state.py` valida el nuevo formato de zonas. `check_architecture.mjs` impide reintroducir `splice` o arreglos mutables exportados en `frontend/src/data/`.
- Alcance limitado a Veracruz (`cve_ent = '30'`, 212 municipios). Sin multiestatal (issue #10).

## Capabilities

### New Capabilities

- `state-catalog`: carga, inmutabilidad e integridad del catálogo estatal (municipios y zonas curadas) y reglas de fuentes citables, con pruebas unitarias sobre su comportamiento observable.

### Modified Capabilities

- (ninguno; `core-logic` no cambia de requisitos: la búsqueda sigue operando sobre la lista de municipios)

## Impact

- Código afectado: `frontend/src/data/` (`veracruzCatalog.ts`, `types.ts`; se borra `zones2026.ts`), `frontend/src/state/` (`useVeracruzCatalog.ts`, nuevo `CatalogContext.tsx`, `useUrlSync.ts`, `useWeatherData.ts`, `usePlacePhotos.ts`), `frontend/src/App.tsx`, `frontend/src/components/` (`AtlasSidebar`, `RegionMap3D`, `map/mapLayers.ts`, `map/mapStyle.ts`, `sidebar/*Panel.tsx`, `sidebar/OrfisSection.tsx`), `frontend/src/utils/cartography.ts`.
- Datos: `frontend/public/data/states/30/zones-2026.json` (mismo contenido, nuevo formato).
- Pipeline y CI: `data-pipeline/validate_state.py`, `data-pipeline/check_architecture.mjs`, `frontend/tests/`.
- Dependencias: ninguna nueva.
- Sin cambio visible para el usuario final: las mismas 7 zonas, 212 municipios y textos.
