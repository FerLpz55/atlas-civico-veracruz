# Arquitectura del Sistema — Atlas Cívico Veracruz

Este documento registra las decisiones arquitectónicas (ADR) que definen la estructura actual del repositorio.

## 1. Por qué NO hay `backend/` (Arquitectura Static-First)

El proyecto utiliza una arquitectura **Static-First + Data Pipeline Offline (JAMstack)** con `npm workspaces`, separada en:

- `frontend/`: Aplicación web estática (React 19 + Vite 6 + TypeScript + MapLibre GL).
- `data-pipeline/`: ETL offline en Python (`>= 3.10`, biblioteca estándar) y Node.js que descarga, depura, cruza y valida los datos oficiales del **ejercicio 2026**.
- `docs/`: Documentación técnica y decisiones de diseño.

No se mantiene un servidor `backend/` 24/7 por cuatro motivos concretos:

1. **Datos 100% públicos de solo lectura:** Los cortes oficiales (ORFIS 2026, INEGI 2020, CONEVAL 2020) cambian por mes/año y se sirven mejor como JSON estáticos cacheados en CDN. Las consultas en vivo (`sistemas.orfis.gob.mx`, `api.open-meteo.com`, `api.rainviewer.com`) tienen CORS abierto.
2. **Costo operativo mínimo y escalabilidad inmediata:** Al desplegar `dist/` en AWS Amplify Gen 3 + CloudFront, un pico de visitas no satura ninguna base de datos ni requiere autoescalado.
3. **Seguridad:** Sin base de datos ni sesiones de usuario, la superficie de ataque queda acotada por `Content-Security-Policy` (`customHttp.yml`).
4. **Auditabilidad cívica:** Cada dataset 2026 bajo `frontend/public/data/states/30/` vive versionado en Git y se audita automáticamente en CI mediante `data-pipeline/validate_state.py`.

> **Nota sobre `frontend/dev-proxy/orfisPlugin.ts`:** Este archivo reemplaza la antigua carpeta `server/` para dejar claro que es exclusivamente un middleware local de `vite dev` / `vite preview`. En producción estática (`PROD`), el frontend lee el snapshot preindexado `frontend/public/data/states/30/photos-2026.json`.

## 2. Flujo interno del frontend (Monolito Modular)

```text
frontend/src/components/*  ──▶  frontend/src/state/*  ──▶  frontend/src/providers/*  ──▶  frontend/src/api/*
             │                           │                            │
             └───────────────────────────┴────────────────────────────┴──▶  frontend/src/domain/types.ts
```

- `data-pipeline/check_architecture.mjs` impide que `components/`, `state/` o `App.tsx` importen clientes crudos de `api/`.
- El mismo script prohíbe `lucide-react`, módulos huérfanos e imports directos a `providers/orfisProvider`, y vigila el límite de tamaño por archivo (`< 500` líneas recomendado, `< 1,000` estricto, sin excepciones).

### Catálogo estatal inmutable

- `loadStateCatalog(stateCode)` (`frontend/src/data/veracruzCatalog.ts`) descarga una sola vez `munis.json` y `zones-2026.json` y arma con `buildStateCatalog()` un `StateCatalog` congelado: `municipalities`, `byId`, `zones`, `zonesById`, `telefericoLine` y `totalPopulation` (derivada, nunca fija). Si falla, limpia la promesa para permitir reintento.
- `App` monta la aplicación solo cuando el catálogo existe y lo entrega con `CatalogProvider` (`frontend/src/state/CatalogContext.tsx`). Los componentes y hooks lo leen con `useCatalog()`, y los módulos no React (`utils/cartography.ts`, `components/map/mapLayers.ts`) lo reciben por parámetro.
- `zones-2026.json` es una lista de zonas completas (`id`, `name`, `municipalityId`, `municipalityName`, `theme`, `status2026`, `keyFigure`, `summary`, `sourceIds`, `geometry`). No hay datos de zonas en el bundle JS.
- La configuración del mapa (centro, zooms, `maxBounds`) sale de `getStateConfig()` en `providers/registry.ts`.
- `check_architecture.mjs` rechaza `.splice(` y `export let` en `frontend/src/data/`. El comportamiento está especificado en `openspec/specs/state-catalog/spec.md` y se prueba en `frontend/tests/state-catalog.test.ts`.

## 3. Alcance actual: solo el estado de Veracruz (clave 30, 212 municipios)

Decisión de producto: el visor atiende **exclusivamente el estado de Veracruz** (`cve_ent = 30`) con **todos sus municipios (212)**; no incluye otras entidades federativas. El contrato `StateAuditProvider` y la carpeta `frontend/public/data/states/30/` dejan espacio para crecer, pero la implementación actual **no es multiestatal** y no debe presentarse como tal:

- `frontend/src/providers/registry.ts` solo registra el estado `30` (`DEFAULT_STATE_CODE = '30'`).
- Hay rutas `/data/states/30/...` fijas en `frontend/src/api/orfis.ts`, `frontend/src/state/useOrfisData.ts`, `frontend/src/state/usePovertyData.ts`, `frontend/src/data/veracruzCatalog.ts`, `frontend/src/state/useVeracruzCatalog.ts`, `frontend/src/utils/cartography.ts` y `frontend/src/components/VeracruzAnalytics.tsx`.
- `munis.json`, `topology.json`, `zones-2026.json`, `stats-2026.json`, `pobreza-2020.json`, `obras-2026.json` y `photos-2026.json` se cargan bajo demanda desde `/data/states/30/` sin duplicarlos en `frontend/src/data/`.
- `frontend/src/components/sidebar/OrfisSection.tsx` invoca `getAuditProvider('30')` de forma explícita.
- `data-pipeline/validate_state.py` valida únicamente el esquema de los archivos de Veracruz (`--state 30`).

Integrar otra entidad federativa es un **refactor de arquitectura**, no solo agregar datos: implica parametrizar esas dependencias fijas, registrar un proveedor que cumpla `StateAuditProvider`, generalizar el validador y contar con fuentes oficiales verificables. Cualquier propuesta debe abrirse con la plantilla *Propuesta de soporte multiestatal (refactor)*; el plan de trabajo y el checklist están en el issue [#10](https://github.com/FerLpz55/atlas-civico-veracruz/issues/10).

## 4. Cuándo agregar un `backend/` en el futuro

Solo se justifica crear un nuevo workspace `backend/` si el proyecto evoluciona hacia alguno de estos requerimientos:

1. **Integrar estados cuyos portales bloqueen CORS** o exijan caché/scraping del lado servidor (preferiblemente funciones serverless ligeras: AWS Lambda / Cloudflare Workers).
2. **Funcionalidades con escritura ciudadana** (cuentas, reportes vecinales de obras, alertas suscritas).

Mientras tanto, las actualizaciones periódicas de los JSON 2026 pueden automatizarse con un workflow programado (`cron`) en GitHub Actions sin necesidad de operar un servidor permanente.
