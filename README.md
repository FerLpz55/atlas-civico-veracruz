# Atlas Cívico Veracruz · 212 municipios (ORFIS 2026)

[![CI](https://github.com/FerLpz55/atlas-civico-veracruz/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FerLpz55/atlas-civico-veracruz/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

Visor cartográfico 2D/3D para consultar obra pública, inversión, pobreza y clima en los 212 municipios de Veracruz. Los datos de obra vienen de ORFIS SIMVERP (ejercicio 2026 e historial 2015–2026), los sociodemográficos del Censo 2020 del INEGI y la medición de pobreza de CONEVAL 2020.

Sitio en producción: <https://rewind-2026.amplify.app/>

## Solo Veracruz

Este visor cubre únicamente el estado de Veracruz (clave INEGI `30`) con todos sus municipios (212). No hay soporte para otras entidades.

El contrato `StateAuditProvider` y la carpeta `frontend/public/data/states/30/` dejan la puerta abierta a más estados, pero hoy las rutas `data/states/30/`, las geometrías y el código `'30'` están fijos en varios módulos. Agregar otro estado implica refactorizar eso, no solo subir datos. El detalle está en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#3-alcance-actual-solo-el-estado-de-veracruz-clave-30-212-municipios).

## Qué tiene el visor

- Mapa 2D/3D con MapLibre GL, relieve (`maplibre-contour`), imágenes satelitales de Esri y límites municipales del INEGI en TopoJSON.
- Cuatro capas: obras y puntos 2026 (4,605 obras georreferenciadas), inversión por habitante, pobreza (CONEVAL 2020) y lluvia en vivo (radar RainViewer y pronóstico Open-Meteo).
- Consulta de fiscalización ORFIS por municipio (2015–2026), con búsqueda sin acentos, descarga CSV, enlace a la ficha de SIMVERP y galería de avance físico (646 obras con fotos).
- Enlaces directos a municipio, año y obra desde la URL.

## Cómo levantarlo

Necesitas Node.js 20 o superior (está en `.nvmrc`) y Python 3.10 o superior solo si vas a tocar el pipeline de datos.

```bash
git clone https://github.com/FerLpz55/atlas-civico-veracruz.git
cd atlas-civico-veracruz
npm ci
npm run dev
```

La app queda en `http://localhost:5173`. En desarrollo, el proxy local (`/api/orfis-obra`) consulta ORFIS en vivo, así que esa parte necesita internet. Los datos que vienen en los JSON del repositorio se cargan sin conexión.

## Comandos

Todos se corren desde la raíz:

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | Levanta el frontend en desarrollo. |
| `npm run build` | Compila TypeScript y arma el sitio de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` para probar el build. |
| `npm run check` | Corre `typecheck`, `lint`, `check:arch`, `test`, `test:analytics` y `validate:data`. |
| `npm run typecheck` | Revisa tipos con `tsc --noEmit`. |
| `npm run lint` | Lint con Biome (incluye reglas de accesibilidad); debe dar 0 errores. |
| `npm test` | Pruebas unitarias (seguridad, deep-links, búsqueda, catálogo y caché ORFIS). |
| `npm run test:e2e` | Smoke test con Playwright en escritorio y móvil sobre el build (`npm run build` antes). |
| `npm run check:arch` | Revisa fronteras entre módulos, iconos y tamaño de archivos. |
| `npm run validate:data` | Valida los datos de Veracruz; debe dar 0 errores. |
| `npm run pipeline:topo` | Regenera el TopoJSON y `munis.json` desde el Marco Geoestadístico. |
| `npm run pipeline:stats` | Recalcula `stats-2026.json` desde ORFIS SIMVERP. |
| `npm run sync:photos` | Reindexa `photos-2026.json` desde SIMVERP. |

## Datos

| Fuente | Cobertura | Para qué se usa |
| :--- | :--- | :--- |
| ORFIS SIMVERP (`sistemas.orfis.gob.mx`) | 2015–2026 (2026 activo, `e=14`) | Obras, techos PGI, montos y fotos. |
| INEGI (Marco Geoestadístico / Censo 2020) | 212 municipios | Población, vivienda y polígonos. |
| CONEVAL (Pobreza Municipal 2020) | 212 municipios | Pobreza moderada, extrema y 6 carencias. |
| Open-Meteo y RainViewer | Tiempo real | Pronóstico y radar de lluvia. |

Los archivos están en `frontend/public/data/states/30/` y se cargan bajo demanda:

```text
munis.json          212 municipios
topology.json       límites municipales en TopoJSON
zones-2026.json     zonas curadas: metadatos, fuentes y geometría
stats-2026.json     población, inversión y estadísticas 2026
pobreza-2020.json   pobreza y carencias (CONEVAL)
obras-2026.json     4,605 obras georreferenciadas
photos-2026.json    índice de fotos (646 obras)
```

El corte actual tiene 212 municipios, 4,605 obras con GPS, 646 con fotos y un monto de $19,954,259,378.71 MXN. No se inventan polígonos, montos ni eventos para rellenar huecos: todo dato nuevo debe venir de una fuente oficial y pasar `npm run validate:data`.

## Cómo está armado

```text
atlas-civico-veracruz/
├── frontend/       App estática: React 19, Vite 6, TypeScript y MapLibre GL
├── data-pipeline/  Scripts Python/Node de extracción, validación y arquitectura
├── docs/           Decisiones técnicas
├── openspec/       Especificaciones y cambios documentados
└── .github/        CI, bot de triage, Dependabot y plantillas de issues y PRs
```

No hay `backend/` ni base de datos. Los datos se procesan offline y se publican como JSON estáticos en AWS Amplify Gen 3, así que el sitio no tiene sesiones ni estado propio. Las dependencias del frontend van en una sola dirección: componentes y estado consumen `providers`, que usan `api`, y todo comparte tipos en `domain/types.ts`. Las reglas completas están en [AGENTS.md](AGENTS.md) y el porqué de la arquitectura en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Calidad y despliegue

En cada push y PR, GitHub Actions corre `typecheck`, `lint`, `check:arch`, las pruebas, `npm audit --omit=dev`, la validación de datos y el build (job `verify`), y el smoke test de Playwright en escritorio y móvil (job `e2e`). El build se hace con `frontend/vite.config.ts` directo a `dist/`; la configuración de Amplify está en `amplify.yml`, `amplify.jsonc` y `customHttp.yml` (cabeceras y CSP). La política de seguridad se genera desde `frontend/security/cspPolicy.mjs`.

Si encuentras una vulnerabilidad, no la publiques en un issue: sigue [SECURITY.md](SECURITY.md).

## Licencia y datos

El código está bajo licencia [MIT](LICENSE). Los datos de ORFIS, INEGI, CONEVAL, las imágenes de Esri/Maxar, el radar de RainViewer, el pronóstico de Open-Meteo y las fotos de Wikimedia siguen siendo de sus fuentes y conservan sus términos y atribución; la MIT aplica al código, no a esos contenidos. El mapa ya muestra la atribución visible; si reutilizas los datos, cita la fuente oficial.

## Cómo colaborar

El proyecto está abierto a contribuciones de datos, accesibilidad, documentación y código. No hace falta ser desarrollador: una corrección de datos con su fuente oficial vale igual que un pull request.

- **Un dato no coincide con la fuente oficial:** abre un issue con la plantilla *Verificación o corrección de datos* e incluye el enlace a ORFIS, INEGI o CONEVAL.
- **Un error del visor:** usa la plantilla de bug con pasos para reproducir y si pasó en escritorio o móvil.
- **Proponer otro estado:** el visor hoy cubre solo Veracruz; el refactor necesario está en el issue [#10](https://github.com/FerLpz55/atlas-civico-veracruz/issues/10) y se puede discutir con la plantilla de soporte multiestatal.
- **Código, pruebas o documentación:** busca issues con las etiquetas `good first issue` o `help wanted`, o abre uno antes de trabajar en algo grande.

Las contribuciones salen de la rama `develop` y su PR apunta a `develop`; `main` es lo que está en producción.

Antes de mandar un PR:

1. Lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [Código de Conducta](CODE_OF_CONDUCT.md).
2. Corre `npm run check` y `npm run build` en local (y `npm run test:e2e` si tocaste interfaz); el PR necesita los checks `verify` y `e2e` en verde.
3. Si tocas interfaz o mapa, pruébalo en escritorio y móvil con la consola limpia.
4. Si agregas dominios externos, actualiza la CSP en `frontend/security/cspPolicy.mjs` y `customHttp.yml`.

Un bot de triage comenta en el primer issue o PR con los enlaces útiles y añade etiquetas según el tipo de archivo tocado. Las vulnerabilidades se reportan en privado desde [Security → Advisories](https://github.com/FerLpz55/atlas-civico-veracruz/security/advisories/new), nunca en un issue público.
