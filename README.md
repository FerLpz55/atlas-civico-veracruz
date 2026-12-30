# Atlas Cívico Veracruz · 212 municipios (ORFIS 2026)

Visor cartográfico 2D/3D y plataforma abierta de consulta ciudadana para los **212 municipios de Veracruz**, con énfasis en el ejercicio fiscal **2026** (ORFIS SIMVERP) e historial **2015–2026**, indicadores sociodemográficos del **INEGI (Censo 2020)**, medición municipal de pobreza del **CONEVAL (2020)** y clima/radar en vivo.

> **Cobertura:** únicamente el estado de **Veracruz** (clave INEGI `30`) con todos sus municipios (**212**). No incluye otros estados.

- **Sitio en producción:** [https://rewind-2026.amplify.app/](https://rewind-2026.amplify.app/)
- **Licencia:** [MIT](LICENSE)
- **Arquitectura (por qué no tenemos `backend/`):** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Guía para colaboradores:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Estructura del repositorio (`npm workspaces`)

```text
atlas-civico-veracruz/
├── frontend/             # App web estática (React 19 + Vite 6 + MapLibre GL + dev-proxy local)
├── data-pipeline/        # ETL offline Python/Node (2026), validación de datos y guardián arquitectónico
├── docs/                 # Decisiones técnicas (ARCHITECTURE.md)
└── .github/              # GitHub Actions CI + plantillas de Issues y Pull Requests
```

> **¿Por qué no hay `backend/`?** Hoy el 100% de la información es pública de solo lectura: los datasets de 2026 se procesan offline en `data-pipeline/` y se sirven como JSON estáticos en AWS Amplify CDN (costo casi cero, resiliencia alta y trazabilidad en Git). Revisa [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) para ver cuándo sí convendría añadir un workspace `backend/`.

## Capacidades principales

- **Cartografía 2D/3D satelital:** MapLibre GL con relieve DEM (`maplibre-contour`), imágenes Esri World Imagery y límites oficiales de los 212 municipios en TopoJSON cuantizado.
- **Cuatro capas temáticas uniformes:**
  1. *Obras y puntos 2026* (`4,605` obras georreferenciadas y validadas dentro de polígono municipal).
  2. *Inversión $/hab.* (ejercicio 2026 FAISMUN / FORTAMUNDF / otros fondos).
  3. *Pobreza* (CONEVAL 2020 con 6 carencias sociales).
  4. *Lluvia en vivo* (radar RainViewer y pronóstico Open-Meteo por municipio).
- **Fiscalización ciudadana ORFIS (2015–2026):** Consulta por municipio, filtro de obras/acciones sin acentos, descarga CSV, ficha oficial en SIMVERP y galería fotográfica de avance físico (`646` obras indexadas).

## Fuentes oficiales

| Fuente | Cobertura | Uso en la plataforma |
| :--- | :--- | :--- |
| **ORFIS SIMVERP** (`sistemas.orfis.gob.mx`) | 2015–2026 (activo **2026**, `e=14`) | Obras públicas, techos PGI, montos y evidencia fotográfica. |
| **INEGI** (Marco Geoestadístico / Censo 2020) | 212 municipios | Población, vivienda y polígonos municipales oficiales. |
| **CONEVAL** (Pobreza Municipal 2020) | 212 municipios | Pobreza moderada/extrema y 6 carencias sociales. |
| **Open-Meteo & RainViewer** | Tiempo real | Condiciones meteorológicas y radar de lluvia en vivo. |

## Inicio rápido

Requisitos: **Node.js >= 20** (`.nvmrc`) y **Python >= 3.10** (solo biblioteca estándar).

```bash
npm ci
npm run dev
```

### Comandos principales (desde la raíz)

| Comando | Propósito |
| :--- | :--- |
| `npm run dev` | Inicia `frontend` en modo desarrollo con proxy local `/api/orfis-obra`. |
| `npm run check` | Ejecuta `typecheck` + `check:arch` + `test` + `validate:data` (212 municipios). |
| `npm test` | Corre las pruebas unitarias de seguridad y deep-links. |
| `npm run build` | Compila TypeScript y genera el bundle estático de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` localmente para pruebas QA de producción. |
| `npm run pipeline:stats` | Recalcula `frontend/public/data/states/30/stats-2026.json` desde ORFIS. |
| `npm run sync:photos` | Reindexa `frontend/public/data/states/30/photos-2026.json` desde SIMVERP. |

## Despliegue en AWS Amplify Gen 3

El repositorio incluye `amplify.yml`, `amplify.jsonc`, `customHttp.yml` (cabeceras de seguridad y `Content-Security-Policy`), `.npmrc` y `.nvmrc`. `frontend/vite.config.ts` compila directo hacia `dist/` en la raíz para mantener compatibilidad total con AWS Amplify Hosting.

## Licencia y datos

- **Código:** [MIT](LICENSE).
- **Datos e imágenes de terceros:** los datasets de ORFIS (SIMVERP), INEGI (Marco Geoestadístico y Censo 2020), CONEVAL (Pobreza Municipal 2020), las imágenes satelitales de Esri/Maxar, el radar de RainViewer, el pronóstico de Open-Meteo y las fotografías de Wikimedia conservan los términos y la atribución de sus fuentes originales. La licencia MIT cubre el código de la aplicación y no sustituye esas condiciones.
- El mapa muestra la atribución visible de imágenes y radar; al reutilizar los datasets, cita la fuente oficial correspondiente.

## Cómo colaborar

El visor cubre únicamente el estado de Veracruz (clave 30) con todos sus municipios (212); el soporte para otra entidad federativa requiere un refactor de arquitectura (ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)). ¿Quieres corregir un dato o mejorar la accesibilidad? Revisa [CONTRIBUTING.md](CONTRIBUTING.md) y abre un Issue o Pull Request.
