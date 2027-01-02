# orfis-client Specification

## Purpose

Define el comportamiento de la caché del cliente del API público de ORFIS (SIMVERP): cuántas descargas hace por ruta y cómo se recupera de un fallo.

## Requirements

### Requirement: Una descarga por ruta ORFIS
El sistema SHALL reutilizar la misma solicitud para todas las consultas simultáneas o posteriores a una misma ruta del API de ORFIS mientras no falle.

#### Scenario: Dos consultas simultáneas comparten la descarga
- **WHEN** se piden dos veces los ejercicios fiscales de ORFIS sin esperar la primera respuesta
- **THEN** ambas reciben el mismo resultado y se hace una sola solicitud de red

### Requirement: Reintento tras un fallo de ORFIS
El sistema SHALL descartar de la caché una solicitud que falló, para que la siguiente consulta a esa ruta vuelva a descargarla.

#### Scenario: Un error 503 permite reintentar
- **WHEN** la primera solicitud de ejercicios fiscales responde 503 y se vuelve a consultar
- **THEN** la segunda consulta hace una nueva solicitud y devuelve los ejercicios
