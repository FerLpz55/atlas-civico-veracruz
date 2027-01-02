# quality-gates Specification

## Purpose

Define las guardias automáticas que CI aplica al código y a la interfaz de Atlas Cívico Veracruz antes de integrar cambios a `main`.

## Requirements

### Requirement: Lint sin errores
El sistema MUST pasar `biome lint` sin errores sobre `frontend/src`, `frontend/tests`, `frontend/e2e`, `frontend/dev-proxy` y `data-pipeline/*.mjs`.

#### Scenario: El lint revisa todo el código del frontend
- **WHEN** se ejecuta `npm run lint`
- **THEN** Biome revisa los archivos `.ts` y `.tsx` de `frontend/src` y termina sin errores

### Requirement: Controles operables con teclado
El sistema SHALL ofrecer todos los controles interactivos como elementos semánticos operables con teclado, sin `onClick` en elementos no interactivos.

#### Scenario: Sin errores de accesibilidad en el lint
- **WHEN** se ejecuta `npm run lint`
- **THEN** no se reporta ningún error del grupo `a11y`

### Requirement: Smoke test de interfaz sin errores de consola
El sistema MUST cargar el visor en escritorio (1440×900) y en móvil (390×844) sin errores de página ni de consola.

#### Scenario: Carga inicial y búsqueda sin acentos
- **WHEN** se abre el visor y se busca "cordoba"
- **THEN** se descargan `munis.json` y `topology.json` del estado 30, aparece Córdoba y no hay errores de consola

#### Scenario: Enlace directo a un municipio
- **WHEN** se abre `/?m=xalapa&y=2026`
- **THEN** se muestra la ficha de Xalapa sin errores de página
