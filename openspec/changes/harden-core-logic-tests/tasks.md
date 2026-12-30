# Tasks

## 1. Infraestructura de pruebas y OpenSpec

- [ ] 1.1 Instalar OpenSpec CLI global y verificar `openspec --version` imprime 2.5.0. Verificación: `openspec --version`.
- [ ] 1.2 Inicializar OpenSpec en el repo con `openspec init --tools none --language es`. Verificación: existe `openspec/config.yaml` y no se modificó `src/`.
- [ ] 1.3 Crear el cambio `harden-core-logic-tests` con `openspec new change`. Verificación: existe `openspec/changes/harden-core-logic-tests/.openspec.yaml` con `schema: spec-driven`.
- [ ] 1.4 Extender `frontend/tests/run-tests.mjs` para incluir los nuevos archivos `*.test.ts` en `frontend/tests/`. Verificación: `npm run test` pasa de 8 a más tests sin romper los existentes.

## 2. H1 — Búsqueda de municipios (red → green → refactor)

- [ ] 2.1 Escribir test que falle en `frontend/tests/search.test.ts`: `normalizeSearchText("Pánuco") === "panuco"` y `filterMunicipalities` con "panuco" devuelve Pánuco. Verificación: `npm run test` muestra el test fallando (red).
- [ ] 2.2 Extraer `normalizeSearchText` de `frontend/src/components/sidebar/types.tsx` a `frontend/src/utils/search.ts` sin cambiar comportamiento; actualizar importadores en `RewindSidebar.tsx` y `OrfisSection.tsx`. Verificación: `npm run typecheck` pasa.
- [ ] 2.3 Implementar `matchesMunicipalityQuery` y `filterMunicipalities` en `frontend/src/utils/search.ts`. Verificación: `npm run test` pasa los tests de búsqueda (green).
- [ ] 2.4 Refactor: asegurar que `filterMunicipalities` no muta el array de entrada y consulta vacía devuelve `[]`. Verificación: `npm run test` y `npm run check:arch` pasan.

## 3. H2 y H3 — Filtros ORFIS y exportación CSV (red → green → refactor)

- [ ] 3.1 Escribir test que falle en `frontend/tests/orfis-filters.test.ts`: filtro por "pavimentacion" coincide sin tilde; límite 25; filtro vacío devuelve todas. Verificación: `npm run test` muestra fallo (red).
- [ ] 3.2 Escribir test que falle en `frontend/tests/orfis-csv.test.ts`: cabecera 11 columnas, BOM, fórmulas =+-@, comillas escapadas, Lat/Lng 0 como "", EsObra mapeado. Verificación: `npm run test` muestra fallo (red).
- [ ] 3.3 Implementar `matchesOrfisQuery`, `filterOrfisObras` y `buildOrfisCsv` en `frontend/src/utils/orfis-csv.ts`; `buildOrfisCsv` recibe `getWorkUrl` inyectado. Verificación: `npm run test` pasa (green).
- [ ] 3.4 Refactor: `buildOrfisCsv` no accede al DOM ni a `window`; es pura y serializable. Verificación: `npm run test` y `npm run check:arch` pasan.

## 4. H4 — Resumen ORFIS (resumir) (red → green)

- [ ] 4.1 Escribir test que falle en `frontend/tests/orfis-resumen.test.ts`: inactivas no cuentan, monto 0/undefined, "Sin fondo", orden descendente, conGps, no mutación. Verificación: `npm run test` muestra fallo (red).
- [ ] 4.2 Confirmar que `resumir()` en `frontend/src/api/orfis.ts` (líneas 140-166) ya es puro y pasa las pruebas sin cambios de implementación. Verificación: `npm run test` pasa (green).
- [ ] 4.3 Verificación cruzada: `npm run typecheck` pasa.

## 5. H5 y H6 — Coordenadas y DMS (red → green → refactor)

- [ ] 5.1 Escribir test que falle en `frontend/tests/coords.test.ts`: `obraLngLat` GPS, fallback localidad, null; `formatDMS` hemisferio, redondeo, borde 60 segundos. Verificación: `npm run test` muestra fallo (red).
- [ ] 5.2 Extraer `formatDMS` a `frontend/src/utils/coords.ts` (puro, sin maplibre-gl) y reexportar desde `mapStyle.ts` si se requiere. Verificación: `npm run typecheck` pasa.
- [ ] 5.3 Implementar/confirmar `obraLngLat` (ya puro en `frontend/src/domain/types.ts` líneas 144-153) y `formatDMS` en `coords.ts`. Verificación: `npm run test` pasa (green).
- [ ] 5.4 Refactor: `formatDMS` puro, sin efectos secundarios. Verificación: `npm run test` y `npm run check:arch` pasan.

## 6. Gates finales y archivo OpenSpec

- [ ] 6.1 Completar `proposal.md`, `specs/core-logic/spec.md`, `design.md`, `tasks.md` en `openspec/changes/harden-core-logic-tests/`. Verificación: `openspec status --change harden-core-logic-tests` muestra plan completo.
- [ ] 6.2 Ejecutar `openspec validate harden-core-logic-tests --strict`. Verificación: sale "is valid" con 0 errores.
- [ ] 6.3 Ejecutar `npm run check` completo (typecheck, check:arch, test, validate:data). Verificación: 0 errores.
- [ ] 6.4 Ejecutar `npm run build`. Verificación: termina con código 0.
- [ ] 6.5 Archivar el cambio con `openspec archive harden-core-logic-tests -y`. Verificación: `openspec/specs/core-logic/spec.md` queda como spec vivo y el cambio se mueve a `openspec/changes/archive/`.

## Workflow follow-up

- Crear rama feature desde `main`, commitear todos los cambios (código, tests, artefactos openspec), pushear y abrir PR con `gh pr create`.
- La check `verify` de CI debe pasar antes del merge; `main` requiere 1 approving review.
- No hacer push directo a `main` ni bypass de la check `verify`.
