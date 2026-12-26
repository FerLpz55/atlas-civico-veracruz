# Valle de Orizaba · Mapa e Informes 2026

Visor cartográfico 2D/3D y consulta ciudadana del corredor conurbado **Camerino Z. Mendoza – Nogales – Huiloapan de Cuauhtémoc – Río Blanco – Orizaba – Ixtaczoquitlán** (Veracruz).

## Características principales
- **Cartografía 2D/3D satelital:** Imágenes Esri World Imagery, modelo digital de elevación (Terrarium DEM), sombreado topográfico, curvas de altura (`maplibre-contour`) y límites municipales oficiales en TopoJSON.
- **Consulta en vivo al ORFIS (SIMVER):** Conexión directa a los endpoints públicos de `sistemas.orfis.gob.mx/SIMVERP/api/` con georreferenciación de obras y visor de fotografías de avance físico.
- **Datos estadísticos oficiales:** Cifras censales (INEGI), medición de carencias (CONEVAL) y presupuestos municipales 2026.

## Requisitos y desarrollo local
- Node.js `>= 20` (`.nvmrc`)

```bash
npm ci
npm run dev
```

## Compilación y despliegue en AWS Amplify Gen 3
El repositorio incluye en raíz `amplify.jsonc`, `amplify.yml`, `customHttp.yml`, `.npmrc` y `.nvmrc` listos para AWS Amplify Hosting:

```bash
npm run build
```

Salida estática generada en `dist/`.
