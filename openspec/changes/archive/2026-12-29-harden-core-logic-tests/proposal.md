# Proposal

## Why

La aplicación tiene solo 8 tests unitarios y ninguno cubre la lógica de filtros de búsqueda, exportación CSV, resumen ORFIS ni utilidades de coordenadas. Esa lógica está atrapada dentro de componentes React (`RewindSidebar`, `OrfisSection`) y hooks de estado (`useOrfisData`), lo que la hace imposible de probar de forma aislada y deja la suite sin cobertura sobre los flujos críticos de consulta ciudadana de Veracruz. Se necesita extraer esa lógica pura a `frontend/src/utils/` y escribir pruebas unitarias primero (red → green → refactor) para cerrar la brecha de tests poco profundos.

## What Changes

- Extraer `normalizeSearchText` de `frontend/src/components/sidebar/types.tsx` a `frontend/src/utils/search.ts` sin cambiar su comportamiento.
- Crear `frontend/src/utils/search.ts` con `matchesMunicipalityQuery` y `filterMunicipalities` (búsqueda de municipios por nombre, nombre oficial y clave INEGI, normalización NFD sin acentos, consulta vacía devuelve `[]`).
- Crear `frontend/src/utils/orfis-csv.ts` con `matchesOrfisQuery`, `filterOrfisObras` y `buildOrfisCsv` (filtro de obras ORFIS por `Descripcion`/`Programa`/`Fondo`/`Localidad`, límite visible 25, CSV con cabecera de 11 columnas, BOM `\uFEFF`, neutralización de fórmulas `=+-@`, escape de comillas, `Lat`/`Lng` vacíos como `""`, `EsObra` mapeado a `Obra fisica` / `Accion/Servicio`).
- Agregar pruebas unitarias en `frontend/tests/search.test.ts`, `frontend/tests/orfis-filters.test.ts`, `frontend/tests/orfis-csv.test.ts`, `frontend/tests/orfis-resumen.test.ts` y `frontend/tests/coords.test.ts` usando `node:test` + `node:assert/strict` (sin nuevas dependencias de testing).
- Extender `frontend/tests/run-tests.mjs` para autodescubrir o incluir los nuevos archivos `*.test.ts` en `frontend/tests/`.
- Probar `resumir()` (ya puro en `frontend/src/api/orfis.ts`, líneas 140–166), `obraLngLat()` (líneas 144–153 de `domain/types.ts`) y `formatDMS()` (extraído a `frontend/src/utils/coords.ts` pura, sin MapLibre).
- No modificar la UI ni los componentes salvo actualizar importadores de `normalizeSearchText`.
- No agregar dependencias de testing nuevas (Vitest, RTL, Playwright, ESLint quedan para fases futuras).
- Alcance limitado a Veracruz (`cve_ent = '30'`, 212 municipios). Sin multiestatal.

## Capabilities

### New Capabilities

- `core-logic`: filtros de búsqueda de municipios y obras ORFIS, exportación CSV segura, resumen ORFIS y utilidades de coordenadas, con pruebas unitarias que cubran su comportamiento observable.

### Modified Capabilities

- (ninguno; no hay specs preexistentes bajo `openspec/specs/` que requieran delta)

## Impact

- Código afectado: `frontend/src/utils/` (nuevos archivos), `frontend/src/components/sidebar/types.tsx` (reexportación de `normalizeSearchText`), `frontend/src/components/RewindSidebar.tsx` y `frontend/src/components/sidebar/OrfisSection.tsx` (importadores actualizados), `frontend/tests/` (nuevos archivos de prueba y ajuste del runner), `openspec/changes/harden-core-logic-tests/` (artefactos OpenSpec).
- APIs: ninguna API pública cambia; solo se extraen funciones puras y se agregan pruebas.
- Dependencias: ninguna nueva dependencia de producción ni de testing.
- Sistemas: CI `verify` (typecheck, check:arch, test, validate:data, build) debe seguir pasando con 0 errores.
