# Atlas Cívico Veracruz · 212 municipios (ORFIS 2026)

Visor cartográfico 2D/3D y plataforma abierta de consulta ciudadana para los **212 municipios de Veracruz**, con énfasis en el ejercicio fiscal **2026** (ORFIS SIMVERP) e historial **2015–2026**, indicadores sociodemográficos del **INEGI (Censo 2020)**, medición municipal de pobreza del **CONEVAL (2020)** y clima/radar en vivo.

- **Sitio en producción:** [https://rewind-2026.amplify.app/](https://rewind-2026.amplify.app/)
- **Licencia:** [MIT](LICENSE)
- **Guía para colaboradores:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Capacidades principales

- **Cartografía 2D/3D satelital:** MapLibre GL con relieve DEM (`maplibre-contour`), imágenes Esri World Imagery y límites oficiales de los 212 municipios en TopoJSON cuantizado.
- **Cuatro capas temáticas uniformes:**
  1. *Obras y puntos 2026* (4,605 obras georreferenciadas y validadas dentro de polígono municipal, clasificadas por rubro).
  2. *Inversión $/hab.* (ejercicio 2026 FAISMUN / FORTAMUNDF / otros fondos).
  3. *Pobreza* (CONEVAL 2020 con 6 carencias sociales).
  4. *Lluvia en vivo* (radar RainViewer y pronóstico Open-Meteo por municipio).
- **Fiscalización ciudadana ORFIS (2015–2026):** Consulta por municipio, filtro de obras/acciones sin acentos, descarga CSV, ficha oficial en SIMVERP y galería fotográfica de avance físico (`646` obras indexadas para hosting estático).

## Fuentes oficiales

| Fuente | Cobertura | Uso en la plataforma |
| :--- | :--- | :--- |
| **ORFIS SIMVERP** (`sistemas.orfis.gob.mx`) | 2015–2026 (activo **2026**, `e=14`) | Obras públicas, techos PGI, montos y evidencia fotográfica. |
| **INEGI** (Marco Geoestadístico / Censo 2020) | 212 municipios | Población, vivienda y polígonos municipales oficiales. |
| **CONEVAL** (Pobreza Municipal 2020) | 212 municipios | Pobreza moderada/extrema y 6 carencias sociales. |
| **Open-Meteo & RainViewer** | Tiempo real | Condiciones meteorológicas y radar de lluvia en vivo. |

## Arquitectura (Monolito Modular)

```text
src/components/*  ──▶  src/state/*  ──▶  src/providers/*  ──▶  src/api/*
        │                   │                   │
        └───────────────────┴───────────────────┴──▶  src/domain/types.ts
```

- **Regla de fronteras:** Los componentes UI (`src/components/**`) y los hooks de estado (`src/state/**`) nunca importan clientes crudos de `src/api/*`; toda consulta entra por `src/providers/registry.ts` usando los contratos de `src/domain/types.ts`.
- **Fuente única de datasets:** `public/data/states/30/` (`munis.json`, `topology.json`, `stats-2026.json`, `pobreza-2020.json`, `obras-2026.json`, `photos-2026.json`).

## Inicio rápido

Requisitos: **Node.js >= 20** (`.nvmrc`) y **Python >= 3.10** (solo biblioteca estándar).

```bash
npm ci
npm run dev
```

### Comandos principales

| Comando | Propósito |
| :--- | :--- |
| `npm run dev` | Inicia Vite en modo desarrollo con proxy local `/api/orfis-obra`. |
| `npm run check` | Ejecuta `typecheck` + `check:arch` (límites modulares y tamaño) + `validate:data` (212 municipios). |
| `npm run build` | Compila TypeScript y genera el bundle estático de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` localmente para pruebas QA de producción. |
| `npm run pipeline:stats` | Recalcula `public/data/states/30/stats-2026.json` desde la API pública del ORFIS. |
| `npm run sync:photos` | Reindexa `public/data/states/30/photos-2026.json` desde SIMVERP. |

## Despliegue en AWS Amplify Gen 3

El repositorio incluye `amplify.yml`, `amplify.jsonc`, `customHttp.yml` (cabeceras de seguridad y `Content-Security-Policy`), `.npmrc` y `.nvmrc`. En producción estática, `dist/` se sirve directamente sin requerir backend propio.

## Cómo colaborar

¿Quieres corregir un dato, mejorar la accesibilidad o proponer la integración de otra entidad federativa? Revisa [CONTRIBUTING.md](CONTRIBUTING.md) y abre un Issue o Pull Request.
