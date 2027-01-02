import maplibregl from 'maplibre-gl';
import mlcontour from 'maplibre-contour';
import { obraLngLat, type OrfisObra } from '../../domain/types';
import type { PreparedCartography } from '../../utils/cartography';

/** The state view opens flat; 3D tilt is applied only when focusing a place. */
export const INITIAL_PITCH = 0;
export const INITIAL_BEARING = 0;

export interface FocusRequest {
  type: 'region' | 'municipality' | 'zone' | 'point';
  id?: string;
  coords?: [number, number];
  nonce: number;
}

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

export const smoothEaseOut = (t: number) => 1 - Math.pow(1 - t, 3);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function getMapPadding(open: boolean) {
  if (typeof window === 'undefined') {
    return { left: 420, top: 72, right: 64, bottom: 72 };
  }
  if (window.innerWidth > 860) {
    return { left: open ? 416 : 36, top: 88, right: 36, bottom: 40 };
  }
  return {
    left: 24,
    top: open ? 52 : 86,
    right: 24,
    bottom: open ? Math.round(window.innerHeight * 0.64) : 92,
  };
}

export function buildPovertyColorExpression(
  byMunicipality: Record<string, { pobreza: number }>
): maplibregl.ExpressionSpecification {
  const matchExpr: unknown[] = ['match', ['get', 'id']];
  for (const [id, st] of Object.entries(byMunicipality)) {
    const pct = st.pobreza;
    const color =
      pct <= 0
        ? '#e2e8f0'
        : pct < 45
          ? '#fef0d9'
          : pct < 58
            ? '#fdcc8a'
            : pct < 70
              ? '#fc8d59'
              : pct < 80
                ? '#e34a33'
                : '#b30000';
    matchExpr.push(id, color);
  }
  matchExpr.push('#e2e8f0');
  return matchExpr as maplibregl.ExpressionSpecification;
}

export function buildPerCapitaColorExpression(
  byMunicipality: Record<string, { perCapita: number }>
): maplibregl.ExpressionSpecification {
  const matchExpr: unknown[] = ['match', ['get', 'id']];
  for (const [id, st] of Object.entries(byMunicipality)) {
    const pc = st.perCapita;
    const color =
      pc <= 0
        ? '#e2e8f0'
        : pc < 2000
          ? '#dce6f1'
          : pc < 2800
            ? '#9bb6d4'
            : pc < 3600
              ? '#5c84b1'
              : pc < 4600
                ? '#2e5783'
                : '#1E3A5F';
    matchExpr.push(id, color);
  }
  matchExpr.push('#dce6f1');
  return matchExpr as maplibregl.ExpressionSpecification;
}

export function flyToFocusRequest(
  map: maplibregl.Map,
  focusRequest: FocusRequest,
  carto: PreparedCartography,
  is3D: boolean,
  panelOpen: boolean
) {
  const pad = getMapPadding(panelOpen);
  const reduced = prefersReducedMotion();
  const isNarrowSheet =
    typeof window !== 'undefined' && window.innerWidth <= 860 && panelOpen;
  const targetPitch = is3D
    ? focusRequest.type === 'region'
      ? INITIAL_PITCH
      : focusRequest.type === 'point'
        ? isNarrowSheet
          ? 0
          : 22
        : isNarrowSheet
          ? 24
          : 44
    : 0;
  const targetBearing =
    is3D && focusRequest.type !== 'region' && targetPitch > 0 ? -8 : 0;

  if (focusRequest.type === 'point' && focusRequest.coords) {
    map.flyTo({
      center: focusRequest.coords,
      zoom: 14.0,
      padding: pad,
      pitch: targetPitch,
      bearing: targetBearing,
      curve: 1.35,
      speed: 1.15,
      easing: smoothEaseOut,
      duration: reduced ? 0 : 950,
      essential: true,
    });
    return;
  }

  if (focusRequest.type === 'zone' && focusRequest.id) {
    const bb = carto.zoneBboxes[focusRequest.id];
    if (bb) {
      map.fitBounds(bb, {
        padding: { left: pad.left + 24, top: pad.top + 12, right: pad.right + 24, bottom: pad.bottom + 12 },
        maxZoom: 15.2,
        pitch: targetPitch,
        bearing: targetBearing,
        easing: smoothEaseOut,
        duration: reduced ? 0 : 950,
        essential: true,
      });
      return;
    }
  }

  if (focusRequest.type === 'municipality' && focusRequest.id) {
    const bb = carto.muniBboxes[focusRequest.id];
    if (bb) {
      map.fitBounds(bb, {
        padding: pad,
        maxZoom: 13.8,
        pitch: targetPitch,
        bearing: targetBearing,
        easing: smoothEaseOut,
        duration: reduced ? 0 : 950,
        essential: true,
      });
      return;
    }
  }

  map.fitBounds(carto.regionBbox, {
    padding: pad,
    pitch: targetPitch,
    bearing: targetBearing,
    easing: smoothEaseOut,
    duration: reduced ? 0 : 900,
    essential: true,
  });
}
