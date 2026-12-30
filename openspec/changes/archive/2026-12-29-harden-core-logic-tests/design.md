# Design

## Context

La aplicación actual tiene 8 tests unitarios (security.test.ts y urlState.test.ts) y ninguno cubre la lógica de filtros de búsqueda, exportación CSV, resumen ORFIS ni utilidades de coordenadas. Esa lógica está dentro de componentes React y hooks de estado, imposibles de probar aisladamente con node:test. El flujo de dependencias del repo prohíbe que componentes o hooks importen frontend/src/api/orfis directamente; todo entra por frontend/src/providers/registry.ts. La arquitectura estática en Vercel/Amplify no usa servidor ni base de datos; los datos de Veracruz viven en frontend/public/data/states/30/. No se agregan nuevas dependencias de testing ni de producción.

## Goals / Non-Goals

**Goals:**
- Extraer lógica pura a frontend/src/utils/ para poder probarla con node:test + node:assert/strict.
- Cubrir con pruebas unitarias: búsqueda de municipios (NFD, clave INEGI, vacía), filtro de obras ORFIS, exportación CSV segura (11 columnas, BOM, fórmulas, comillas, Lat/Lng vacíos, EsObra), resumen ORFIS (resumir), coordenadas (obraLngLat) y DMS (formatDMS).
- Mantener npm run check y npm run build en verde (typecheck, check:arch, test, validate:data, build).
- No tocar la UI salvo actualizar importadores de normalizeSearchText.

**Non-Goals:**
- No reescribir App.tsx, RewindSidebar.tsx, OrfisSection.tsx ni useOrfisData.ts.
- No agregar Vitest, React Testing Library, Playwright ni ESLint.
- No implementar multiestatal (issue #10 pospuesto).
- No cambiar comportamiento visible al usuario final.

## Decisiones

1. Extraer normalizeSearchText de frontend/src/components/sidebar/types.tsx a frontend/src/utils/search.ts y reexportar desde types.tsx para no romper importadores existentes. Alternativa considerada: dejarlo en types.tsx y solo agregar tests. Rechazada porque el plan busca lógica reutilizable y probable sin arrastrar componentes.
2. Crear frontend/src/utils/orfis-csv.ts con buildOrfisCsv pura que reciba getWorkUrl como parámetro inyectado, para no importar getAuditProvider('30') en los tests y respetar el flujo unidireccional.
3. Crear frontend/src/utils/coords.ts con formatDMS puro extraído de frontend/src/components/map/mapStyle.ts (que importa maplibre-gl y no corre en node:test). mapStyle.ts reexportará desde coords.ts si se requiere.
4. Extender frontend/tests/run-tests.mjs para incluir los nuevos archivos *.test.ts en lugar de lista fija corta, manteniendo esbuild + node --test como runner.
5. No instalar @fission-ai/openspec como dependencia del proyecto (requiere Node >= 22.20.0 y el CI usa Node 20); se usa la CLI global standalone solo para planificación local.

## Risks / Trade-offs

[Risk] run-tests.mjs usa lista fija de testFiles; si se olvida agregar un nuevo archivo, sus pruebas no corren. → Mitigación: autodescubrir *.test.ts en frontend/tests/ o agregar explícitamente cada nuevo archivo.
[Risk] cartography.ts y municipalGeometries.ts importan @turf/turf y topojson-client; no se tocan en este cambio para no romper el bundle ni el typecheck. → Mitigación: alcance limitado a utils/search.ts, utils/orfis-csv.ts, utils/coords.ts y tests.
[Risk] noUnusedLocals y noUnusedParameters en tsconfig estricto pueden fallar si se dejan imports sin usar al reexportar normalizeSearchText. → Mitigación: verificar imports al finalizar.
[Risk] openspec validate --strict falla si una descripción de requisito supera 500 caracteres o un requisito carece de escenario. → Mitigación: ya validado y aprobado.

## Migration Plan

No aplica cambios de datos ni despliegue. Los artefactos OpenSpec quedan en openspec/changes/harden-core-logic-tests/ y se archivan al cerrar el cambio con openspec archive -y.

## Open Questions

Ninguna bloqueante. Se deja a criterio del agente de ejecución decidir si extiende run-tests.mjs con autodescubrimiento o lista explícita, sin afectar los specs.
