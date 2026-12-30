# Atlas Cívico Veracruz · 212 municipios (ORFIS 2026)

[![CI](https://github.com/FerLpz55/atlas-civico-veracruz/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FerLpz55/atlas-civico-veracruz/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

Visor cartográfico 2D/3D y plataforma abierta de consulta ciudadana para el **estado de Veracruz**, con énfasis en el ejercicio fiscal **2026** (ORFIS SIMVERP) e historial **2015–2026**, indicadores sociodemográficos del **INEGI (Censo 2020)**, medición municipal de pobreza del **CONEVAL (2020)** y clima/radar en vivo.

- **Sitio en producción:** [https://rewind-2026.amplify.app/](https://rewind-2026.amplify.app/)
- **Guía para colaboradores:** [CONTRIBUTING.md](CONTRIBUTING.md)
- **Arquitectura:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Código de conducta:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- **Seguridad:** [SECURITY.md](SECURITY.md)

## Alcance

> **Cobertura:** únicamente el **estado de Veracruz** (clave INEGI `30`) con **todos sus municipios (212)**. No incluye otras entidades federativas.

Aunque el contrato `StateAuditProvider` y la carpeta `frontend/public/data/states/30/` dejan espacio para crecer, la implementación actual **no es multiestatal**: hay rutas `data/states/30/`, geometrías y el código de estado `'30'` fijos en varios módulos. Integrar otro estado es un refactor de arquitectura, no solo agregar datos; consulta [docs/ARCHITECTURE.md §3](docs/ARCHITECTURE.md#3-alcance-actual-solo-el-estado-de-veracruz-clave-30-212-municipios).

## Capacidades principales

- **Cartografía 2D/3D satelital:** MapLibre GL con relieve DEM (`maplibre-contour`), imágenes Esri World Imagery y límites oficiales de los 212 municipios en TopoJSON cuantizado.
- **Cuatro capas temáticas uniformes:**
  1. *Obras y puntos 2026* (`4,605` obras georreferenciadas y validadas dentro del polígono municipal).
  2. *Inversión $/hab.* (ejercicio 2026 FAISMUN / FORTAMUNDF / otros fondos).
  3. *Pobreza* (CONEVAL 2020 con 6 carencias sociales).
  4. *Lluvia en vivo* (radar RainViewer y pronóstico Open-Meteo por municipio).
- **Fiscalización ciudadana ORFIS (2015–2026):** consulta por municipio, filtro de obras/acciones sin acentos, descarga CSV, ficha oficial en SIMVERP y galería fotográfica de avance físico (`646` obras indexadas).
- **Enlaces profundos:** estado de la vista compartible por URL (municipio, año y obra).

## Stack tecnológico

| Capa | Tecnología |
| :--- | :--- |
| Interfaz | React 19 + TypeScript 5.8 (modo estricto) |
| Build y desarrollo | Vite 6 (`npm workspaces`) |
| Mapas | MapLibre GL 5, `maplibre-contour`, Turf |
| Iconografía | `@fluentui/react-icons` |
| Datos offline | Python >= 3.10 (solo biblioteca estándar) y Node.js >= 20 |
| Hosting | AWS Amplify Gen 3 (sitio estático en `dist/`) |
| CI | GitHub Actions (tipos, arquitectura, pruebas, auditoría y build) |

## Inicio rápido

Requisitos: **Node.js >= 20** (`.nvmrc`) y **Python >= 3.10** (solo para el pipeline de datos).

```bash
git clone https://github.com/FerLpz55/atlas-civico-veracruz.git
cd atlas-civico-veracruz
npm ci
npm run dev
```

Abre `http://localhost:5173`. El proxy local de desarrollo reenvía consultas en vivo a ORFIS (`/api/orfis-obra`) y requiere conexión a internet; las capas basadas en los JSON estáticos del repositorio funcionan sin ella.

### Comandos disponibles (desde la raíz)

| Comando | Propósito |
| :--- | :--- |
| `npm run dev` | Inicia el frontend en modo desarrollo. |
| `npm run build` | Compila TypeScript y genera el bundle de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` localmente para pruebas de producción. |
| `npm run check` | Ejecuta `typecheck` + `check:arch` + `test` + `validate:data`. |
| `npm run typecheck` | Verifica tipos con `tsc --noEmit`. |
| `npm test` | Pruebas unitarias de seguridad y deep-links. |
| `npm run check:arch` | Valida fronteras modulares, iconos y límites de tamaño de archivo. |
| `npm run validate:data` | Audita los datasets de Veracruz (212 municipios) y exige 0 errores. |
| `npm run pipeline:topo` | Regenera TopoJSON y `munis.json` desde el Marco Geoestadístico. |
| `npm run pipeline:stats` | Recalcula `stats-2026.json` desde ORFIS SIMVERP. |
| `npm run sync:photos` | Reindexa `photos-2026.json` desde SIMVERP. |

## Datos y fuentes oficiales

| Fuente | Cobertura | Uso en la plataforma |
| :--- | :--- | :--- |
| **ORFIS SIMVERP** (`sistemas.orfis.gob.mx`) | 2015–2026 (activo **2026**, `e=14`) | Obras públicas, techos PGI, montos y evidencia fotográfica. |
| **INEGI** (Marco Geoestadístico / Censo 2020) | 212 municipios | Población, vivienda y polígonos municipales oficiales. |
| **CONEVAL** (Pobreza Municipal 2020) | 212 municipios | Pobreza moderada/extrema y 6 carencias sociales. |
| **Open-Meteo y RainViewer** | Tiempo real | Condiciones meteorológicas y radar de lluvia en vivo. |

### Organización de los datos

Los datasets se sirven como archivos estáticos bajo demanda (sin inflar el bundle JS):

```text
frontend/public/data/states/
├── index.json              # Catálogo de estados (hoy solo Veracruz, clave 30)
└── 30/
    ├── munis.json          # 212 municipios
    ├── topology.json       # Límites municipales en TopoJSON cuantizado
    ├── stats-2026.json     # Población, inversión y estadísticas 2026
    ├── pobreza-2020.json   # Pobreza y carencias CONEVAL 2020
    ├── obras-2026.json     # 4,605 obras georreferenciadas (2026)
    └── photos-2026.json    # Índice de evidencia fotográfica (646 obras)
```

- **Regla de veracidad:** prohibido inventar polígonos, presupuestos estimados o eventos sin respaldo oficial. Toda modificación a los datos debe pasar `npm run validate:data` con **0 errores**.
- **Snapshot 2026 validado:** 212 municipios, 4,605 obras GPS, 646 obras con fotos, monto total **$19,954,259,378.71 MXN**.

## Arquitectura (sin `backend/`)

```text
frontend/src/components/*  ──▶  frontend/src/state/*  ──▶  frontend/src/providers/*  ──▶  frontend/src/api/*
             │                           │                            │
             └───────────────────────────┴────────────────────────────┴──▶  frontend/src/domain/types.ts
```

El proyecto es un **monolito modular estático**: todos los datos son públicos de solo lectura, se procesan offline en `data-pipeline/` y se sirven como JSON estáticos desde AWS Amplify CDN. No hay base de datos ni sesiones de usuario, lo que reduce costo y superficie de ataque. El detalle de las decisiones y cuándo tendría sentido agregar un `backend/` está en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y las convenciones de código en [AGENTS.md](AGENTS.md).

```text
atlas-civico-veracruz/
├── frontend/             # App web estática (React + Vite + MapLibre GL + proxy local de desarrollo)
├── data-pipeline/        # ETL offline Python/Node, validación de datos y guardián arquitectónico
├── docs/                 # Decisiones técnicas (ARCHITECTURE.md)
└── .github/              # CI, Dependabot, plantillas de Issues y Pull Requests
```

## Calidad y seguridad

- **CI en cada push y PR:** `typecheck`, `check:arch`, pruebas unitarias, `npm audit --omit=dev`, validación de datos y build de producción.
- **Seguridad del cliente:** `Content-Security-Policy` estricta, cabeceras de seguridad en `preview`/`customHttp.yml`, neutralización de inyección de fórmulas en CSV y validación de URLs externas.
- **Reporte responsable:** no publiques vulnerabilidades en issues públicos; sigue [SECURITY.md](SECURITY.md).

## Despliegue en AWS Amplify Gen 3

El repositorio incluye `amplify.yml`, `amplify.jsonc`, `customHttp.yml` (cabeceras de seguridad y `Content-Security-Policy`), `.npmrc` y `.nvmrc`. `frontend/vite.config.ts` compila directo hacia `dist/` en la raíz para mantener compatibilidad con AWS Amplify Hosting.

## Licencia y datos

- **Código:** [MIT](LICENSE).
- **Datos e imágenes de terceros:** los datasets de ORFIS (SIMVERP), INEGI (Marco Geoestadístico y Censo 2020), CONEVAL (Pobreza Municipal 2020), las imágenes satelitales de Esri/Maxar, el radar de RainViewer, el pronóstico de Open-Meteo y las fotografías de Wikimedia conservan los términos y la atribución de sus fuentes originales. La licencia MIT cubre el código de la aplicación y no sustituye esas condiciones.
- El mapa muestra la atribución visible de imágenes y radar; al reutilizar los datasets, cita la fuente oficial correspondiente.

## Cómo colaborar

El visor cubre únicamente el estado de Veracruz (clave 30) con todos sus municipios (212). Puedes contribuir con correcciones de datos, mejoras de accesibilidad, documentación o código:

1. Lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [Código de Conducta](CODE_OF_CONDUCT.md).
2. Abre un issue con la plantilla correspondiente (error, verificación de datos o propuesta de soporte multiestatal).
3. Envía un Pull Request verificando que `npm run check` y `npm run build` terminen con 0 errores.

¿Dudas o ideas? Abre un [issue](https://github.com/FerLpz55/atlas-civico-veracruz/issues) o un [Pull Request](https://github.com/FerLpz55/atlas-civico-veracruz/pulls).
