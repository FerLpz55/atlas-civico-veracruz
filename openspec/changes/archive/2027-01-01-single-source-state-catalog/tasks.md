# Tasks

## 1. OpenSpec y rama

- [x] 1.1 Crear la rama `refactor/single-source-catalog` apilada sobre `fix/data-veracity` (PR #14). Verificación: `git branch --show-current`.
- [x] 1.2 Crear el cambio `single-source-state-catalog` con `openspec new change`. Verificación: existe `.openspec.yaml` con `schema: spec-driven`.
- [x] 1.3 Escribir `proposal.md`, `design.md`, `specs/state-catalog/spec.md` y `tasks.md`. Verificación: `openspec validate single-source-state-catalog --strict`.

## 2. Datos de zonas (red → green)

- [x] 2.1 Escribir tests que fallen en `frontend/tests/state-catalog.test.ts` para los escenarios de zonas (geometría válida, ids únicos, municipio existente, fuentes existentes). Verificación: `npm run test` falla (red).
- [x] 2.2 Migrar `zones-2026.json` al formato de lista con un script de un solo uso fuera del repo y borrar `frontend/src/data/zones2026.ts`. Verificación: 7 zonas migradas con geometría.
- [x] 2.3 Actualizar `data-pipeline/validate_state.py` para el nuevo formato (id único, `theme` permitido, `municipalityId` en `munis.json`, `sourceIds` no vacío y sin `prensa_`, geometría válida). Verificación: `npm run validate:data` da 0 errores y 7 zonas.

## 3. Catálogo inmutable (red → green → refactor)

- [x] 3.1 Escribir tests que fallen para `buildStateCatalog` (212 municipios, claves únicas, `totalPopulation` = 8062579, inmutabilidad, `byId`/`zonesById`) y `loadStateCatalog` (una descarga por archivo, reintento tras fallo) con `fetch` simulado. Verificación: `npm run test` falla (red).
- [x] 3.2 Implementar `StateCatalog`, `buildStateCatalog` y `loadStateCatalog` en `frontend/src/data/veracruzCatalog.ts` y eliminar `MUNICIPALITIES`. Verificación: tests en verde.
- [x] 3.3 Crear `frontend/src/state/CatalogContext.tsx` y hacer que `useVeracruzCatalog` devuelva `{ catalog, error, retry }`. Verificación: `npm run typecheck`.

## 4. Consumidores

- [x] 4.1 `App.tsx`, `useUrlSync`, `useWeatherData` y `usePlacePhotos` usan el catálogo del contexto o por parámetro. Verificación: `npm run typecheck`.
- [x] 4.2 `AtlasSidebar`, `RegionalPanel`, `OrfisSection` y `MunicipalPanel` usan `useCatalog()`. Verificación: `npm run typecheck`.
- [x] 4.3 `utils/cartography.ts` y `components/map/mapLayers.ts` reciben el catálogo por parámetro; la cartografía deja de descargar `zones-2026.json`. Verificación: `npm run typecheck`.
- [x] 4.4 `RegionMap3D` y `mapStyle` toman la configuración de `getStateConfig()`; se eliminan `REGION_BOUNDS` y `CORRIDOR_SUMMARY` (queda `STATE_SUMMARY_COPY`, con la población tomada de `catalog.totalPopulation`). Verificación: el `grep` de los nombres viejos en `frontend/src` no encuentra nada.

## 5. Guardias y documentación

- [x] 5.1 `check_architecture.mjs` marca `.splice(` y `export let` en `frontend/src/data/`. Verificación: `npm run check:arch` pasa y falla con un caso de prueba manual.
- [x] 5.2 Mover las pruebas de zonas de `data-sources.test.ts` a `state-catalog.test.ts` sin duplicar y registrar el archivo en `run-tests.mjs`. Verificación: `npm run test`.
- [x] 5.3 Actualizar `AGENTS.md`, `README.md` y `docs/ARCHITECTURE.md` (formato de `zones-2026.json`, `CatalogContext`). Verificación: revisión de diff.

## 6. Gates finales y archivo OpenSpec

- [x] 6.1 `openspec validate single-source-state-catalog --strict`. Verificación: "is valid".
- [x] 6.2 `npm run check` y `npm run build`. Verificación: código 0.
- [x] 6.3 Navegador (Chromium headless sobre `vite preview`), en 1440×900 y 390×844: `/`, `?m=panuco`, `?m=orizaba` (2 zonas) y un enlace a obra. Verificación: 0 errores de consola y `zones-2026.json` descargado una vez.
- [x] 6.4 `openspec archive single-source-state-catalog -y`. Verificación: existe `openspec/specs/state-catalog/spec.md` y el cambio queda en `openspec/changes/archive/`.

## Notas de ejecución

- 2.1 y 3.1: el paso rojo no fue estricto. `buildStateCatalog`/`loadStateCatalog` se escribieron antes de leer la convención OpenSpec del repo; los tests se derivaron después de los escenarios del spec y pasaron a la primera. La cobertura de cada escenario se confirmó a mano: `validate_state.py` rechaza prensa y municipios inexistentes, y `check_architecture.mjs` rechaza `export let` en `src/data`.
- 6.3: Chromium headless 1254 sobre `vite preview`. Escritorio y móvil con 0 errores de consola; `zones-2026.json` se descarga 1 vez por carga (antes 2); el enlace `?m=orizaba&obra=252728` abre la obra; el clic en una zona abre su panel.

## Workflow follow-up

- Commitear código, tests y artefactos OpenSpec; pushear y abrir PR con base `fix/data-veracity` (se reapunta a `main` cuando se fusione el #14).
- La check `verify` de CI debe pasar; `main` requiere 1 review aprobada. Sin push directo a `main` ni `--admin`.
