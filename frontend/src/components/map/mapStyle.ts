import maplibregl from 'maplibre-gl';
import mlcontour from 'maplibre-contour';
import { obraLngLat, type OrfisObra } from '../../domain/types';

function getObraColor(programa: string): string {
  const p = programa.toUpperCase();
  if (p.includes('AGUA') || p.includes('DRENAJE') || p.includes('SANEAMIENTO')) return '#1E5F74';
  if (p.includes('URBANIZ') || p.includes('CAMINO') || p.includes('VIAL')) return '#B4532A';
  if (p.includes('EDUCA') || p.includes('SALUD') || p.includes('EQUIPAMIENTO') || p.includes('SEGURIDAD')) return '#5D4B7A';
  if (p.includes('VIVIENDA') || p.includes('ELECTRI')) return '#9E6224';
  if (p.includes('RURAL') || p.includes('ECÓLOG') || p.includes('ECOLOG')) return '#2E5E4E';
  return '#1E3A5F';
}

export function buildOrfisObrasGeoJson(
  obras: OrfisObra[]
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: Array<GeoJSON.Feature<GeoJSON.Point>> = obras
    .filter((o) => o.EsObra && o.Lat && o.Lng && o.Lat !== 0 && o.Lng !== 0)
    .map((o) => ({
      type: 'Feature',
      properties: {
        id: o.Id,
        programa: o.Programa,
        fondo: o.Fondo,
        localidad: o.Localidad,
        monto: o.MontoTotal,
        color: getObraColor(o.Programa || ''),
      },
      geometry: { type: 'Point', coordinates: [o.Lng, o.Lat] },
    }));
  return { type: 'FeatureCollection', features };
}

export function buildSelectedObraPinGeoJson(
  obra: OrfisObra | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  if (!obra) return { type: 'FeatureCollection', features: [] };
  const coords = obraLngLat(obra);
  if (!coords) return { type: 'FeatureCollection', features: [] };
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { id: obra.Id, numero: obra.Numero },
        geometry: { type: 'Point', coordinates: coords },
      },
    ],
  };
}

// Shared Web-Worker DEM source for 3D terrain, Swiss 315° hillshading, and vector contour isolines
let sharedDemSource: InstanceType<typeof mlcontour.DemSource> | null = null;

export function getDemSource() {
  if (!sharedDemSource) {
    sharedDemSource = new mlcontour.DemSource({
      url: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
      encoding: 'terrarium',
      maxzoom: 13,
      worker: true,
      cacheSize: 100,
    });
    sharedDemSource.setupMaplibre(maplibregl);
  }
  return sharedDemSource;
}

export function formatDMS(deg: number, posHem: string, negHem: string): string {
  const hem = deg >= 0 ? posHem : negHem;
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  const sClean = s === 60 ? 59 : s;
  return `${d}°${String(m).padStart(2, '0')}'${String(sClean).padStart(2, '0')}" ${hem}`;
}

export function buildPopupDom(title: string, subtitle: string, stat: string): HTMLElement {
  const wrap = document.createElement('div');
  const tEl = document.createElement('div');
  tEl.className = 'gm-tt-title';
  tEl.textContent = title;
  const sEl = document.createElement('div');
  sEl.className = 'gm-tt-sub';
  sEl.textContent = subtitle;
  const stEl = document.createElement('div');
  stEl.className = 'gm-tt-stat';
  stEl.textContent = stat;
  wrap.append(tEl, sEl, stEl);
  return wrap;
}

export function buildBaseMapStyle(showContours: boolean): maplibregl.StyleSpecification {
  const demSource = getDemSource();

  return {
    version: 8,
    name: 'Atlas Cívico Veracruz 2015–2026',
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {
      'esri-imagery': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: 'Satélite © Esri, Maxar · Límites © INEGI',
        maxzoom: 18,
      },
      'esri-roads-ref': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: [demSource.sharedDemProtocolUrl],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 13,
      },
      'hillshade-dem': {
        type: 'raster-dem',
        tiles: [demSource.sharedDemProtocolUrl],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 13,
      },
      'contour-vectors': {
        type: 'vector',
        tiles: [
          demSource.contourProtocolUrl({
            multiplier: 1,
            thresholds: {
              11: [50, 250],
              12: [25, 100],
              14: [10, 50],
            },
            elevationKey: 'ele',
            levelKey: 'level',
            contourLayer: 'contours',
          }),
        ],
        maxzoom: 15,
      },
    },
    layers: [
      {
        id: 'bg-earth',
        type: 'background',
        paint: { 'background-color': '#0e171f' },
      },
      {
        id: 'satellite-imagery',
        type: 'raster',
        source: 'esri-imagery',
        paint: {
          'raster-brightness-max': 1,
          'raster-brightness-min': 0.01,
          'raster-saturation': 0.02,
          'raster-contrast': 0.06,
        },
      },
      {
        id: 'swiss-hillshade',
        type: 'hillshade',
        source: 'hillshade-dem',
        paint: {
          'hillshade-illumination-direction': 315,
          'hillshade-exaggeration': 0.28,
          'hillshade-shadow-color': '#09131c',
          'hillshade-highlight-color': '#fffbeb',
          'hillshade-accent-color': '#1e293b',
        },
      },
      {
        id: 'contours-line',
        type: 'line',
        source: 'contour-vectors',
        'source-layer': 'contours',
        layout: {
          visibility: showContours ? 'visible' : 'none',
          'line-join': 'round',
        },
        paint: {
          'line-color': [
            'case',
            ['>=', ['get', 'level'], 1],
            'rgba(255, 228, 173, 0.66)',
            'rgba(255, 240, 209, 0.30)',
          ],
          'line-width': ['case', ['>=', ['get', 'level'], 1], 1.15, 0.6],
        },
      },
      {
        id: 'contours-labels',
        type: 'symbol',
        source: 'contour-vectors',
        'source-layer': 'contours',
        filter: ['>=', ['get', 'level'], 1],
        minzoom: 12,
        layout: {
          visibility: showContours ? 'visible' : 'none',
          'symbol-placement': 'line',
          'text-field': ['concat', ['to-string', ['get', 'ele']], ' m'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10,
          'text-max-angle': 25,
          'symbol-spacing': 320,
        },
        paint: {
          'text-color': '#fde68a',
          'text-halo-color': 'rgba(15, 23, 42, 0.88)',
          'text-halo-width': 1.4,
        },
      },
      {
        id: 'transportation-ref',
        type: 'raster',
        source: 'esri-roads-ref',
        minzoom: 12,
        paint: { 'raster-opacity': 0.48 },
      },
    ],
  };
}
