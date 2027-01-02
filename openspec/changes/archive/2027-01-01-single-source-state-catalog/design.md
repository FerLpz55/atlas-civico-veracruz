# Design

## Context

El PR #14 dejó el catálogo municipal construido solo desde `munis.json` y retiró la prensa como fuente. Quedan tres problemas estructurales: (1) los metadatos de las zonas están en el bundle (`zones2026.ts`) y las geometrías en `zones-2026.json`; (2) `MUNICIPALITIES` es un arreglo global mutable que se rellena con `splice` tras el `fetch`; (3) `REGION_BOUNDS` duplica `STATE_CONFIGS['30']`, y `CORRIDOR_SUMMARY` trae una población fija (`8062579`) más campos sin uso. El flujo de dependencias (components → state → providers → api) y la prohibición de importar `orfisProvider` fuera de `registry.ts` se mantienen.

## Goals / Non-Goals

**Goals:**
- Una sola fuente de verdad por dato: zonas completas en `zones-2026.json` y configuración de mapa en `providers/registry.ts`.
- Catálogo inmutable, cargado una vez por estado, que llega a los consumidores por React o por parámetro explícito.
- Población estatal derivada del catálogo y verificada contra el Censo 2020 (8,062,579).
- Integridad de zonas validada tanto en Python (`validate_state.py`) como en TS (tests).

**Non-Goals:**
- No cambiar el contrato `StateAuditProvider` ni su índice slug↔orfisId (`getOrfisEntityId`, `getMunicipalitySlugByOrfisId`), que sigue como índice del módulo `data/`.
- No mover `SOURCES_CATALOG`, `THEME_META` ni `EMERGENCY_CONTACTS` a JSON (son textos de interfaz y referencias, no datasets).
- No implementar multiestatal (issue #10).
- No cambiar el comportamiento visible.

## Decisiones

1. **Zonas en un solo JSON con lista ordenada.** Pasar de un objeto `{ id: geometry }` a una lista de zonas completas conserva el orden de presentación y hace imposible una zona sin geometría. Alternativa considerada: mantener el objeto y agregar `meta`. Rechazada porque el orden de las claves de un objeto JSON no es un contrato.
2. **`buildStateCatalog()` pura + `loadStateCatalog()` con caché de promesa por estado.** La parte pura se prueba con `node:test` leyendo los JSON del repo. La carga reutiliza el patrón existente de limpiar la promesa si falla (AGENTS §1.4).
3. **`Object.freeze` en el catálogo, sus listas y `ReadonlyMap`.** `readonly` en los tipos impide mutaciones en compilación y `freeze` las impide en ejecución. Alternativa considerada: solo tipos. Rechazada porque el bug original era precisamente una mutación en ejecución.
4. **`CatalogContext` en `frontend/src/state/`.** Respeta que los hooks de datos vivan en `state/` (AGENTS §1.2). `useCatalog()` lanza error fuera del proveedor porque `App` solo monta la app cuando el catálogo ya existe. Los módulos no React reciben el catálogo por parámetro para seguir siendo puros.
5. **Cartografía sin segunda descarga.** `loadPreparedCartography(stateCode, catalog)` solo descarga `topology.json`, y la caché sigue siendo por estado.
6. **Configuración desde `getStateConfig()`.** `RegionMap3D` y `mapStyle` leen centro, zooms y `maxBounds` del registro. Pitch y bearing iniciales (0) quedan como constantes locales del mapa.
7. **Guardia de arquitectura.** `check_architecture.mjs` marca `.splice(` y `export let` en `frontend/src/data/` para que no vuelva el estado global mutable.

## Risks / Trade-offs

[Risk] Un consumidor podría quedar leyendo el catálogo fuera del proveedor. → Mitigación: `useCatalog()` lanza error explícito, y `grep` de `MUNICIPALITIES`/`MAPPED_ZONES_2026`/`REGION_BOUNDS`/`CORRIDOR_SUMMARY` vacío como verificación.
[Risk] Las dependencias de `useEffect` cambian al pasar de global a prop o contexto. → Mitigación: el catálogo es estable (una sola instancia por carga), así que los efectos no se re-ejecutan. Se agrega a las listas de dependencias para cumplir `useExhaustiveDependencies`.
[Risk] El formato nuevo de `zones-2026.json` rompe herramientas externas que lean el viejo. → Mitigación: el archivo solo lo consumen la app y `validate_state.py`, ambos actualizados en este cambio.
[Risk] El índice slug↔orfisId sigue siendo estado del módulo. → Mitigación: se documenta como no-goal; se llena una vez, antes de montar la app, y su contrato es síncrono.

## Migration Plan

Un script de un solo uso (fuera del repo) genera el nuevo `zones-2026.json` desde `zones2026.ts` y el JSON anterior, verificando que las 7 zonas tengan geometría. No hay migración de datos en producción: el despliegue estático en Amplify publica el nuevo JSON junto con el bundle que lo lee. `index.html` tiene `max-age=60` y los assets llevan hash, así que un cliente con el bundle viejo lo reemplaza en menos de un minuto.

## Open Questions

Ninguna bloqueante.
