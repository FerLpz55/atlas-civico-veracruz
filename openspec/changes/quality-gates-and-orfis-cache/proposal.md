# Proposal

## Why

Tres guardias de calidad del repo existen en papel pero no funcionan. `biome.json` nunca se ejecuta: Biome no está instalado y sus globs `{ts,tsx}` no los reconoce Biome 1.9, así que solo vería 14 de 56 archivos. El smoke test de Playwright (`frontend/e2e/smoke.spec.ts`) no corre porque `@playwright/test` no está en dependencias ni en CI, a pesar de que AGENTS §5 exige validar la UI con 0 errores de consola. Y el bot de triage falló al arrancar en sus 8 ejecuciones (`startup_failure`). Aparte, el cliente ORFIS (`frontend/src/api/orfis.ts`) acepta un `AbortSignal` que ningún llamador usa y que, si se usara, se compartiría entre todos los que piden la misma ruta cacheada.

## What Changes

- Instalar `@biomejs/biome` como devDependency, corregir los globs de `biome.json` y correr `biome lint` en CI (formateador apagado). Corregir los errores de lint existentes, incluidos 19 de accesibilidad (controles con `onClick` sin teclado y roles ARIA en lugar de elementos semánticos).
- Instalar `@playwright/test`, agregar el script `test:e2e` y un job `e2e` en CI que corra el smoke test en escritorio (1440×900) y móvil (390×844) contra `vite preview`.
- Quitar el parámetro `signal` sin uso de `get()` en `api/orfis.ts` y cubrir su caché con tests: solicitudes simultáneas comparten descarga y un fallo permite reintentar.
- Cambiar el bot de triage de `pull_request_target` a `pull_request`. Si en este PR sigue sin arrancar, se elimina junto con sus menciones en README y CONTRIBUTING.
- Alcance limitado a Veracruz (`cve_ent = '30'`). Sin multiestatal.

## Capabilities

### New Capabilities

- `orfis-client`: caché de solicitudes al API público de ORFIS (una descarga por ruta, reintento tras fallo).
- `quality-gates`: guardias automáticas de CI sobre el código y la interfaz (lint sin errores, smoke test en escritorio y móvil sin errores de consola).

### Modified Capabilities

- (ninguno)

## Impact

- Código: `frontend/src/api/orfis.ts`, los componentes señalados por Biome (`AtlasSidebar`, `MapOverlays`, `OrfisSection`, `RegionalPanel`, diálogos), `frontend/src/main.tsx`, `frontend/src/state/usePlacePhotos.ts` y `useWeatherData.ts`, `frontend/src/utils/search.ts` y `orfis-csv.ts`, y los scripts `data-pipeline/*.mjs` y `frontend/dev-proxy/orfisPlugin.ts`.
- CI: `.github/workflows/ci.yml` (lint y job `e2e`) y `.github/workflows/triage-bot.yml`.
- Dependencias de desarrollo nuevas: `@biomejs/biome@1.9.4` y `@playwright/test`. No cambian las de producción.
- La interfaz no cambia de aspecto. Mejora la accesibilidad por teclado y lector de pantalla.
