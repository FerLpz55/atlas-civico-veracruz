# core-logic Specification

## Purpose

Define el comportamiento observable de la lógica pura extraída de componentes: búsqueda de municipios por nombre/nombre oficial/clave INEGI con normalización NFD, filtro de obras ORFIS por descripción/programa/fondo/localidad, exportación CSV segura con cabecera de 10 columnas y BOM, resumen ORFIS (conteos, montos, orden descendente, GPS) y utilidades de coordenadas (obraLngLat, formatDMS), para los 212 municipios de Veracruz únicamente.

## Requirements

### Requirement: Búsqueda de municipios normaliza diacríticos
El sistema SHALL normalizar consultas de búsqueda eliminando tildes y acentos (NFD) para que "panuco", "cordoba" o "pavimentacion" coincidan con sus formas con acento.

#### Scenario: Consulta sin tilde encuentra municipio con tilde
- **WHEN** se busca "panuco" sobre el catálogo de municipios de Veracruz
- **THEN** se devuelve Pánuco (clave INEGI 30123)

#### Scenario: Consulta sin tilde encuentra Córdoba
- **WHEN** se busca "cordoba" sobre el catálogo de municipios de Veracruz
- **THEN** se devuelve Córdoba (clave INEGI 30044)

### Requirement: Búsqueda de municipios por clave INEGI
El sistema SHALL permitir buscar un municipio exactamente por su clave INEGI de 5 dígitos.

#### Scenario: Consulta por clave INEGI 30123
- **WHEN** se busca "30123" sobre el catálogo de municipios de Veracruz
- **THEN** se devuelve Pánuco

### Requirement: Consulta vacía en búsqueda de municipios
El sistema SHALL devolver una lista vacía cuando la consulta de búsqueda esté vacía, sin devolver todos los municipios.

#### Scenario: Consulta vacía devuelve lista vacía
- **WHEN** la consulta de búsqueda es ""
- **THEN** el resultado es []

### Requirement: Filtro de obras ORFIS por campos de texto
El sistema SHALL filtrar obras ORFIS por cualquiera de los campos Descripcion, Programa, Fondo o Localidad, aplicando normalización NFD sin acentos.

#### Scenario: Filtro por descripción sin tilde
- **WHEN** se filtra obras por "pavimentacion"
- **THEN** se devuelven obras cuya Descripcion contenga "Pavimentación"

#### Scenario: Filtro por fondo sin tilde
- **WHEN** se filtra obras por "fortamundf"
- **THEN** se devuelven obras cuyo Fondo contenga "FORTAMUNDF"

### Requirement: Límite visible de obras filtradas
El sistema SHALL mostrar como máximo 25 obras filtradas por defecto, independientemente de cuántas coincidan con la consulta.

#### Scenario: Más de 25 coincidencias se limitan a 25
- **WHEN** el filtro devuelve 30 obras
- **THEN** se muestran solo las primeras 25

### Requirement: Filtro vacío de obras devuelve todas
El sistema SHALL devolver todas las obras del resumen cuando el filtro de búsqueda esté vacío.

#### Scenario: Filtro vacío devuelve todas las obras
- **WHEN** la consulta de filtro de obras es ""
- **THEN** el resultado incluye todas las obras del resumen

### Requirement: Cabecera exacta del CSV de exportación
El sistema SHALL exportar un CSV con la cabecera exacta de 10 columnas: Numero, Fondo, Programa, Localidad, Tipo, MontoTotal, Lat, Lng, Descripcion, FichaORFIS.

#### Scenario: Cabecera del CSV tiene 10 columnas
- **WHEN** se exportan obras a CSV
- **THEN** la primera fila es "Numero,Fondo,Programa,Localidad,Tipo,MontoTotal,Lat,Lng,Descripcion,FichaORFIS"

### Requirement: BOM al inicio del CSV
El sistema SHALL anteponer el BOM Unicode \uFEFF al archivo CSV exportado.

#### Scenario: CSV comienza con BOM
- **WHEN** se genera el archivo CSV
- **THEN** el primer byte del archivo es \uFEFF

### Requirement: Neutralización de fórmulas en CSV
El sistema SHALL neutralizar celdas que comienzan con =, +, -, @ o tab anteponiendo comilla simple, y escapar comillas dobles duplicándolas.

#### Scenario: Celda que empieza con = se neutraliza
- **WHEN** una celda contiene "=CMD|' /C calc'!A0"
- **THEN** se exporta como "'=CMD|' /C calc'!A0"

#### Scenario: Comillas dobles en celda se escapan
- **WHEN** una celda contiene He said "hello"
- **THEN** se exporta como "He said ""hello"""

### Requirement: Lat y Lng vacíos o cero en CSV
El sistema SHALL exportar Lat y Lng como cadena vacía cuando estén en 0 o vacíos.

#### Scenario: Lat y Lng cero se exportan vacíos
- **WHEN** una obra tiene Lat=0 y Lng=0
- **THEN** las columnas Lat y Lng del CSV son ""

### Requirement: Mapeo de EsObra en CSV
El sistema SHALL mostrar "Obra fisica" cuando EsObra es verdadero y "Accion/Servicio" cuando es falso.

#### Scenario: EsObra verdadero se mapea a Obra fisica
- **WHEN** una obra tiene EsObra=true
- **THEN** la columna Tipo del CSV es "Obra fisica"

#### Scenario: EsObra falso se mapea a Accion/Servicio
- **WHEN** una obra tiene EsObra=false
- **THEN** la columna Tipo del CSV es "Accion/Servicio"

### Requirement: Resumen ORFIS cuenta solo obras activas
El sistema SHALL contar solo obras con Activo=true en registros y obrasFisicas.

#### Scenario: Obras inactivas no se cuentan
- **WHEN** el resumen recibe una lista con una obra activa y una inactiva
- **THEN** registros es 1 y obrasFisicas cuenta solo la activa si EsObra=true

### Requirement: Resumen ORFIS con monto 0 o undefined
El sistema SHALL no romper el cálculo cuando MontoTotal sea 0 o undefined.

#### Scenario: MontoTotal undefined se trata como 0
- **WHEN** una obra tiene MontoTotal undefined
- **THEN** montoTotal del resumen no lanza error y trata ese valor como 0

### Requirement: Fondo o programa ausente en resumen
El sistema SHALL agrupar fondo o programa ausente bajo "Sin fondo" o "Sin programa".

#### Scenario: Fondo vacío se agrupa como Sin fondo
- **WHEN** una obra tiene Fondo vacío
- **THEN** aparece un grupo porFondo con fondo "Sin fondo"

### Requirement: Resumen ORFIS ordenado descendente por monto
El sistema SHALL ordenar las obras del resumen por MontoTotal de forma descendente.

#### Scenario: Obras ordenadas por monto descendente
- **WHEN** el resumen recibe obras con montos 100, 500, 200
- **THEN** el orden de obras es 500, 200, 100

### Requirement: Conteo conGps en resumen
El sistema SHALL contar conGps solo obras que tengan Lat y Lng ambos truthy.

#### Scenario: conGps cuenta solo obras con GPS completo
- **WHEN** una obra tiene Lat y Lng truthy
- **THEN** se cuenta en conGps

#### Scenario: conGps no cuenta obras con Lat o Lng faltante
- **WHEN** una obra tiene Lat=0 o Lng=0
- **THEN** no se cuenta en conGps

### Requirement: No mutación del array de entrada en resumen
El sistema SHALL no mutar el array de obras de entrada al calcular el resumen.

#### Scenario: Array de entrada no cambia orden tras resumir
- **WHEN** se llama a resumir con un array de obras
- **THEN** el array de entrada conserva su orden original

### Requirement: Coordenadas de obra con GPS exacto
El sistema SHALL devolver [Lng, Lat] cuando una obra tiene Lat y Lng truthy.

#### Scenario: obraLngLat devuelve [Lng, Lat] con GPS
- **WHEN** una obra tiene Lat=19.5 y Lng=-96.9
- **THEN** devuelve [-96.9, 19.5]

### Requirement: Coordenadas de obra con fallback a localidad
El sistema SHALL devolver [LngLocalidad, LatLocalidad] cuando no hay GPS pero hay coordenadas de localidad.

#### Scenario: obraLngLat usa localidad cuando GPS falta
- **WHEN** una obra tiene Lat=0, Lng=0, LatLocalidad=19.0, LngLocalidad=-96.0
- **THEN** devuelve [-96.0, 19.0]

### Requirement: Coordenadas de obra sin información
El sistema SHALL devolver null cuando no hay ni GPS ni coordenadas de localidad.

#### Scenario: obraLngLat devuelve null sin coordenadas
- **WHEN** una obra tiene todos los campos de coordenada en 0
- **THEN** devuelve null

### Requirement: Formato DMS con hemisferio correcto
El sistema SHALL usar hemisferio positivo (N, E) para grados positivos y negativo (S, O) para grados negativos.

#### Scenario: Grados positivos usan N y E
- **WHEN** se formatea 19.5 latitud y -96.9 longitud
- **THEN** latitud termina en "N" y longitud termina en "O"

### Requirement: Redondeo de segundos en DMS
El sistema SHALL redondear segundos totales con acarreo al minuto o grado siguiente cuando alcance 60 segundos.

#### Scenario: Borde de 60 segundos acarrea al grado siguiente
- **WHEN** se formatea 19.9999 latitud
- **THEN** el resultado es "20°00'00\" N"
