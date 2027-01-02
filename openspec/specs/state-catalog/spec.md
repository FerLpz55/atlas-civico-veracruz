# state-catalog Specification

## Purpose

Define el comportamiento observable del catálogo estatal de Veracruz (212 municipios y zonas curadas): su origen en archivos estáticos, su carga única, su inmutabilidad, la integridad de las zonas y las reglas sobre qué fuentes se pueden citar.

## Requirements

### Requirement: Catálogo municipal solo desde munis.json
El sistema SHALL construir la lista de municipios exclusivamente a partir de `munis.json`, con un registro por municipio y claves INEGI únicas.

#### Scenario: Se construyen los 212 municipios de Veracruz
- **WHEN** se arma el catálogo con `munis.json` del estado 30
- **THEN** contiene 212 municipios con 212 claves INEGI distintas

### Requirement: Población estatal derivada del catálogo
El sistema SHALL calcular la población estatal sumando `population2020` de los municipios del catálogo, sin valores fijos en el código.

#### Scenario: La población total coincide con el Censo 2020
- **WHEN** se arma el catálogo con `munis.json` del estado 30
- **THEN** `totalPopulation` es 8062579

### Requirement: Catálogo inmutable
El sistema MUST entregar un catálogo inmutable: ni la lista de municipios ni la de zonas pueden modificarse después de construirlo.

#### Scenario: Intentar agregar un municipio falla
- **WHEN** se intenta hacer `push` sobre `catalog.municipalities`
- **THEN** la operación lanza un error y el catálogo conserva 212 municipios

### Requirement: Índices por id consistentes con las listas
El sistema SHALL exponer `byId` y `zonesById` con exactamente las mismas entradas que `municipalities` y `zones`.

#### Scenario: byId resuelve cada municipio
- **WHEN** se busca en `byId` el id de cualquier municipio del catálogo
- **THEN** devuelve ese mismo registro

### Requirement: Carga única con reintento
El sistema SHALL descargar `munis.json` y `zones-2026.json` una sola vez por estado, y SHALL permitir reintentar la carga si una descarga falla.

#### Scenario: Dos cargas simultáneas comparten una descarga
- **WHEN** se llama dos veces a `loadStateCatalog('30')` sin esperar
- **THEN** ambas llamadas reciben el mismo catálogo y cada archivo se descarga una vez

#### Scenario: Un fallo permite reintentar
- **WHEN** la primera descarga responde con error y se vuelve a llamar a `loadStateCatalog('30')`
- **THEN** la segunda llamada vuelve a descargar los archivos y entrega el catálogo

### Requirement: Zonas completas en un solo archivo
El sistema SHALL leer cada zona curada, con sus metadatos y su geometría, de `zones-2026.json`, sin duplicar datos de zonas en el bundle JS.

#### Scenario: Cada zona trae geometría válida
- **WHEN** se arma el catálogo con `zones-2026.json` del estado 30
- **THEN** cada zona tiene una geometría `Polygon` o `MultiPolygon` con coordenadas

#### Scenario: Los ids de zona son únicos
- **WHEN** se arma el catálogo con `zones-2026.json` del estado 30
- **THEN** no hay dos zonas con el mismo `id`

### Requirement: Cada zona pertenece a un municipio existente
El sistema MUST rechazar zonas cuyo `municipalityId` no exista en el catálogo municipal.

#### Scenario: El municipio de cada zona existe
- **WHEN** se revisa el `municipalityId` de cada zona del estado 30
- **THEN** cada uno existe en `byId`

### Requirement: Fuentes citables existentes y no periodísticas
El sistema MUST citar solo fuentes presentes en el catálogo de fuentes, y ninguna fuente puede ser prensa.

#### Scenario: Ninguna fuente del catálogo es prensa
- **WHEN** se revisan los ids del catálogo de fuentes
- **THEN** ninguno empieza con `prensa_`

#### Scenario: Cada zona cita al menos una fuente existente
- **WHEN** se revisan los `sourceIds` de cada zona del estado 30
- **THEN** la lista no está vacía y cada id existe en el catálogo de fuentes
