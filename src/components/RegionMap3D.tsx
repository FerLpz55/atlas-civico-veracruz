import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import mlcontour from 'maplibre-contour';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Icon } from './Icon';
import type { OrfisObra, OrfisResumen } from '../api/orfis';
import type { VeracruzDataset } from './VeracruzAnalytics';
import {
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  REGION_BOUNDS,
  THEME_META,
  type MappedZone,
  type MunicipalityRecord,
} from '../data/regionRewind2026';
import { getPreparedCartography } from '../utils/cartography';

export type MapLayerMode = 'zones' | 'boundaries' | 'choropleth';

export interface FocusRequest {
  type: 'region' | 'municipality' | 'zone' | 'point';
  id?: string;
  coords?: [number, number];
  nonce: number;
}

interface RegionMap3DProps {
  is3D: boolean;
  showContours: boolean;
  showRainRadar: boolean;
  rainTileUrl: string | null;
  panelOpen: boolean;
  layerMode: MapLayerMode;
  selectedMunicipality: MunicipalityRecord | null;
  selectedZone: MappedZone | null;
  orfisResumen: OrfisResumen | null;
  allOrfisObras: OrfisObra[];
  selectedOrfisObra: OrfisObra | null;
  veracruzStats?: VeracruzDataset | null;
  focusRequest: FocusRequest | null;
  hoveredMunicipalityId: string | null;
  onToggle3D: () => void;
  onToggleContours: () => void;
  onToggleRainRadar: () => void;
  onOpenHelp: () => void;
  onChangeLayerMode: (mode: MapLayerMode) => void;
  onResetRegion: () => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onSelectZone: (zone: MappedZone) => void;
  onSelectOrfisObra: (obra: OrfisObra) => void;
}

// Shared Web-Worker DEM source for 3D terrain, Swiss 315° hillshading, and vector contour isolines
let sharedDemSource: InstanceType<typeof mlcontour.DemSource> | null = null;
function getDemSource() {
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

function formatDMS(deg: number, posHem: string, negHem: string): string {
  const hem = deg >= 0 ? posHem : negHem;
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  const sClean = s === 60 ? 59 : s;
  return `${d}°${String(m).padStart(2, '0')}'${String(sClean).padStart(2, '0')}" ${hem}`;
}

const intFmt = new Intl.NumberFormat('es-MX');

const THEME_ICON_NAMES: Record<string, string> = {
  hidraulica: 'water_drop',
  vialidad: 'route',
  patrimonio: 'account_balance',
  industria: 'factory',
  turismo: 'park',
};

function buildPopupDom(title: string, subtitle: string, stat: string): HTMLElement {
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

const LAYER_CHIPS: Array<{ id: MapLayerMode; label: string }> = [
  { id: 'zones', label: 'Lugares y obras' },
  { id: 'boundaries', label: 'Solo límites' },
  { id: 'choropleth', label: 'Inversión $/hab.' },
];

export function RegionMap3D({
  is3D,
  showContours,
  showRainRadar,
  rainTileUrl,
  panelOpen,
  layerMode,
  selectedMunicipality,
  selectedZone,
  orfisResumen,
  allOrfisObras,
  selectedOrfisObra,
  veracruzStats,
  focusRequest,
  hoveredMunicipalityId,
  onToggle3D,
  onToggleContours,
  onToggleRainRadar,
  onOpenHelp,
  onChangeLayerMode,
  onResetRegion,
  onSelectMunicipality,
  onSelectZone,
  onSelectOrfisObra,
}: RegionMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const readyRef = useRef(false);
  const compassSvgRef = useRef<SVGSVGElement | null>(null);
  const coordsSpanRef = useRef<HTMLSpanElement | null>(null);
  const elevSpanRef = useRef<HTMLSpanElement | null>(null);
  const hoveredMuniIdRef = useRef<string>('');
  const hoveredZoneIdRef = useRef<string>('');
  const orfisObrasRef = useRef<OrfisObra[]>([]);

  const [, setMapLoaded] = useState(false);
  const carto = useMemo(() => getPreparedCartography(), []);

  const onSelectMuniRef = useRef(onSelectMunicipality);
  onSelectMuniRef.current = onSelectMunicipality;
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;
  const onSelectObraRef = useRef(onSelectOrfisObra);
  onSelectObraRef.current = onSelectOrfisObra;

  const getMapPadding = (open: boolean) => {
    if (typeof window === 'undefined') {
      return { left: 420, top: 72, right: 64, bottom: 72 };
    }
    const isDesktop = window.innerWidth > 860;
    if (isDesktop) {
      return {
        left: open ? 436 : 56,
        top: 72,
        right: 68,
        bottom: 76,
      };
    }
    // Mobile bottom sheet occupies ~60dvh + 60px bottom nav when open
    return {
      left: 24,
      top: 108,
      right: 24,
      bottom: open ? Math.round(window.innerHeight * 0.62) : 96,
    };
  };

  const smoothEaseOut = (t: number) => 1 - Math.pow(1 - t, 3);
  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const demSource = getDemSource();

    const style: maplibregl.StyleSpecification = {
      version: 8,
      name: 'Rewind Altas Montañas 2026',
      glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
      sources: {
        'esri-imagery': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: 'Satélite © Esri, Maxar · Límites © OpenStreetMap / INEGI',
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
        // Swisstopo northwest (315°) topographic hillshading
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
        // Dynamic Web-Worker Topographic Isolines (Contours)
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

    const map = new maplibregl.Map({
      container: containerRef.current,
      style,
      center: REGION_BOUNDS.center,
      zoom: REGION_BOUNDS.initialZoom,
      minZoom: REGION_BOUNDS.minZoom,
      maxZoom: REGION_BOUNDS.maxZoom,
      maxBounds: REGION_BOUNDS.maxBounds,
      pitch: is3D ? REGION_BOUNDS.initialPitch : 0,
      bearing: is3D ? REGION_BOUNDS.initialBearing : 0,
      maxPitch: 68,
      dragPan: {
        linearity: 0.28,
        maxSpeed: 1800,
        deceleration: 2200,
      },
      dragRotate: true,
      pitchWithRotate: true,
      touchPitch: true,
      touchZoomRotate: true,
      doubleClickZoom: true,
      keyboard: true,
      attributionControl: false,
      fadeDuration: 150,
      maxTileCacheSize: 90,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    });

    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }),
      'bottom-right'
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right'
    );

    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 10,
      className: 'gm-tooltip',
    });

    // Sync rotating compass needle with map bearing
    const syncCompass = () => {
      if (compassSvgRef.current) {
        const b = map.getBearing();
        compassSvgRef.current.style.transform = `rotate(${(-b).toFixed(1)}deg)`;
      }
    };
    map.on('rotate', syncCompass);

    // Real-time Google Earth Pro / Swisstopo coordinate & DEM elevation readout
    map.on('mousemove', (e) => {
      if (coordsSpanRef.current) {
        coordsSpanRef.current.textContent = `${formatDMS(e.lngLat.lat, 'N', 'S')}  ${formatDMS(e.lngLat.lng, 'E', 'O')}`;
      }
      if (elevSpanRef.current) {
        const rawElev = map.queryTerrainElevation(e.lngLat);
        const exag = map.getTerrain()?.exaggeration || 1;
        if (rawElev !== null && rawElev !== undefined && Number.isFinite(rawElev)) {
          elevSpanRef.current.textContent = `${intFmt.format(Math.round(rawElev / exag))} m s.n.m.`;
        }
      }
    });

    map.on('load', () => {
      syncCompass();
      try {
        if (is3D) {
          map.setTerrain({ source: 'terrain-dem', exaggeration: 1.3 });
        }
        map.setSky?.({
          'sky-color': '#182635',
          'sky-horizon-blend': 0.35,
          'horizon-color': '#a8c3d8',
          'horizon-fog-blend': 0.22,
          'fog-color': '#dbe7f0',
          'fog-ground-blend': 0.06,
          'atmosphere-blend': 0.35,
        });
      } catch {
        // ignore
      }

      // 1. Exact outside regional silhouette vignette (Turf union of the 6 municipalities)
      map.addSource('outside-mask', {
        type: 'geojson',
        data: carto.outsideSilhouetteMask,
      });
      map.addLayer({
        id: 'outside-mask-fill',
        type: 'fill',
        source: 'outside-mask',
        paint: {
          'fill-color': '#070f17',
          'fill-opacity': 0.38,
        },
      });

      // 2. Municipal Polygons (TopoJSON-decoded, 3,477 exact vertices + densified for 3D DEM)
      map.addSource('muni-polygons', {
        type: 'geojson',
        data: carto.municipalPolygons,
      });

      map.addLayer({
        id: 'muni-hover-fill',
        type: 'fill',
        source: 'muni-polygons',
        paint: {
          'fill-color': '#ffffff',
          'fill-opacity': 0.015,
        },
      });

      map.addLayer({
        id: 'muni-selected-fill',
        type: 'fill',
        source: 'muni-polygons',
        filter: ['==', ['get', 'id'], ''],
        paint: {
          'fill-color': '#ea4335',
          'fill-opacity': 0.09,
        },
      });

      map.addLayer({
        id: 'muni-choropleth-fill',
        type: 'fill',
        source: 'muni-polygons',
        layout: { visibility: 'none' },
        paint: {
          'fill-color': ['get', 'choroplethColor'],
          'fill-opacity': 0.56,
        },
      });

      // 3. Shared-arc TopoJSON Borders (internal borders drawn ONCE, external perimeter drawn ONCE)
      map.addSource('muni-internal-mesh', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: carto.internalBordersMesh,
        },
      });
      map.addLayer({
        id: 'muni-internal-casing',
        type: 'line',
        source: 'muni-internal-mesh',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(15, 23, 42, 0.55)',
          'line-width': 2.5,
        },
      });
      map.addLayer({
        id: 'muni-internal-line',
        type: 'line',
        source: 'muni-internal-mesh',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(255, 255, 255, 0.84)',
          'line-width': 1.25,
          'line-dasharray': [3, 2],
        },
      });

      map.addSource('muni-external-mesh', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: carto.externalBorderMesh,
        },
      });
      map.addLayer({
        id: 'muni-external-casing',
        type: 'line',
        source: 'muni-external-mesh',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(15, 23, 42, 0.72)',
          'line-width': 3.4,
        },
      });
      map.addLayer({
        id: 'muni-external-line',
        type: 'line',
        source: 'muni-external-mesh',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 1.75,
          'line-opacity': 0.94,
        },
      });

      // Cross-linked hover border from elevation profile
      map.addLayer({
        id: 'muni-profile-hover-border',
        type: 'line',
        source: 'muni-polygons',
        filter: ['==', ['get', 'id'], ''],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#fbbc04',
          'line-width': 2.6,
          'line-opacity': 0.95,
        },
      });

      // Google Maps signature Coral-Red Administrative Selection Border (Von Restorff focal accent)
      map.addLayer({
        id: 'muni-selected-halo',
        type: 'line',
        source: 'muni-polygons',
        filter: ['==', ['get', 'id'], ''],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 4.4,
          'line-opacity': 0.95,
        },
      });
      map.addLayer({
        id: 'muni-selected-border',
        type: 'line',
        source: 'muni-polygons',
        filter: ['==', ['get', 'id'], ''],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#B4432C',
          'line-width': 2.5,
          'line-opacity': 1,
        },
      });

      // 4. Exact OSM / Turf Mapped 2026 Zones + Teleférico Cable Line
      map.addSource('teleferico-cable', {
        type: 'geojson',
        data: carto.telefericoFeature,
      });
      map.addLayer({
        id: 'teleferico-line',
        type: 'line',
        source: 'teleferico-cable',
        paint: {
          'line-color': '#ffffff',
          'line-width': 1.6,
          'line-dasharray': [2, 2],
        },
      });

      map.addSource('zones-polygons', {
        type: 'geojson',
        data: carto.zonePolygons,
      });

      map.addLayer({
        id: 'zones-fill',
        type: 'fill',
        source: 'zones-polygons',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.28,
        },
      });

      map.addLayer({
        id: 'zones-halo',
        type: 'line',
        source: 'zones-polygons',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(255, 255, 255, 0.92)',
          'line-width': 2.8,
        },
      });

      map.addLayer({
        id: 'zones-stroke',
        type: 'line',
        source: 'zones-polygons',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 1.75,
        },
      });

      map.addLayer({
        id: 'zones-selected-stroke',
        type: 'line',
        source: 'zones-polygons',
        filter: ['==', ['get', 'id'], ''],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#1a73e8',
          'line-width': 3.4,
        },
      });

      // 5. Native WebGL Cartographic Place & Zone Labels (zero 2D/3D drift!)
      map.addSource('zone-labels', {
        type: 'geojson',
        data: carto.zoneLabelPoints,
      });
      map.addLayer({
        id: 'zone-labels-layer',
        type: 'symbol',
        source: 'zone-labels',
        minzoom: 12.5,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11.5,
          'text-max-width': 11,
          'text-offset': [0, 0.2],
          'text-pitch-alignment': 'viewport',
          'text-rotation-alignment': 'viewport',
          'text-padding': 6,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(15, 23, 42, 0.92)',
          'text-halo-width': 1.6,
        },
      });

      map.addSource('muni-labels', {
        type: 'geojson',
        data: carto.municipalLabelPoints,
      });
      map.addLayer({
        id: 'muni-labels-layer',
        type: 'symbol',
        source: 'muni-labels',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            9.5,
            10.5,
            12,
            12.5,
            14,
            14.5,
          ],
          'text-pitch-alignment': 'viewport',
          'text-rotation-alignment': 'viewport',
          'text-allow-overlap': false,
          'text-padding': 4,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(15, 23, 42, 0.94)',
          'text-halo-width': 2.0,
          'text-halo-blur': 0.5,
        },
      });

      map.fitBounds(carto.regionBbox, {
        padding: getMapPadding(panelOpen),
        pitch: is3D ? REGION_BOUNDS.initialPitch : 0,
        bearing: is3D ? REGION_BOUNDS.initialBearing : 0,
        duration: 0,
      });

      // Hover & Click: Mapped 2026 Zones
      map.on('mousemove', 'zones-fill', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        map.getCanvas().style.cursor = 'pointer';
        const p = feat.properties ?? {};
        const zId = String(p.id ?? '');
        if (hoveredZoneIdRef.current !== zId) {
          hoveredZoneIdRef.current = zId;
          map.setPaintProperty('zones-fill', 'fill-opacity', [
            'case',
            ['==', ['get', 'id'], zId],
            0.46,
            0.28,
          ]);
        }
        popup
          .setLngLat(e.lngLat)
          .setDOMContent(
            buildPopupDom(
              String(p.name ?? ''),
              `${String(p.themeLabel ?? '')} · ${String(p.areaHa ?? '')} ha`,
              String(p.keyFigure ?? '')
            )
          )
          .addTo(map);
      });

      map.on('mouseleave', 'zones-fill', () => {
        hoveredZoneIdRef.current = '';
        map.setPaintProperty('zones-fill', 'fill-opacity', 0.28);
        map.getCanvas().style.cursor = '';
        popup.remove();
      });

      map.on('click', 'zones-fill', (e) => {
        const id = String(e.features?.[0]?.properties?.id ?? '');
        const found = MAPPED_ZONES_2026.find((z) => z.id === id);
        if (found) onSelectZoneRef.current(found);
      });

      // Hover & Click: Municipal Polygons & WebGL Labels
      const handleMuniHover = (e: maplibregl.MapLayerMouseEvent) => {
        if (map.getLayoutProperty('zones-fill', 'visibility') !== 'none') {
          const zHits = map.queryRenderedFeatures(e.point, { layers: ['zones-fill'] });
          if (zHits.length > 0) return;
        }
        const feat = e.features?.[0];
        if (!feat) return;
        map.getCanvas().style.cursor = 'pointer';
        const p = feat.properties ?? {};
        const mId = String(p.id ?? '');
        if (hoveredMuniIdRef.current !== mId) {
          hoveredMuniIdRef.current = mId;
          map.setPaintProperty('muni-hover-fill', 'fill-opacity', [
            'case',
            ['==', ['get', 'id'], mId],
            0.1,
            0.015,
          ]);
        }
        popup
          .setLngLat(e.lngLat)
          .setDOMContent(
            buildPopupDom(
              String(p.officialName ?? ''),
              `${intFmt.format(Number(p.population ?? 0))} hab. · ${intFmt.format(Number(p.altitudeM ?? 0))} m`,
              `Presupuesto 2026: $${Number(p.budget2026Mxn ?? 0).toFixed(2)}M MXN`
            )
          )
          .addTo(map);
      };

      const handleMuniLeave = () => {
        hoveredMuniIdRef.current = '';
        map.setPaintProperty('muni-hover-fill', 'fill-opacity', 0.015);
        map.getCanvas().style.cursor = '';
        popup.remove();
      };

      const handleMuniClick = (e: maplibregl.MapLayerMouseEvent) => {
        const hitLayers = ['orfis-obras-points', 'orfis-obras-clusters'].filter((l) =>
          map.getLayer(l)
        );
        const orfisHits =
          hitLayers.length > 0 ? map.queryRenderedFeatures(e.point, { layers: hitLayers }) : [];
        if (orfisHits.length > 0) return;

        if (map.getLayoutProperty('zones-fill', 'visibility') !== 'none') {
          const zHits = map.queryRenderedFeatures(e.point, { layers: ['zones-fill'] });
          if (zHits.length > 0) return;
        }
        const id = String(e.features?.[0]?.properties?.id ?? '');
        const found = MUNICIPALITIES.find((m) => m.id === id);
        if (found) onSelectMuniRef.current(found);
      };

      for (const lyr of ['muni-hover-fill', 'muni-choropleth-fill', 'muni-labels-layer']) {
        map.on('mousemove', lyr, handleMuniHover);
        map.on('mouseleave', lyr, handleMuniLeave);
        map.on('click', lyr, handleMuniClick);
      }

      map.on('click', 'zone-labels-layer', (e) => {
        const id = String(e.features?.[0]?.properties?.id ?? '');
        const found = MAPPED_ZONES_2026.find((z) => z.id === id);
        if (found) onSelectZoneRef.current(found);
      });

      // 6. Live ORFIS SIMVER Obras GPS Points Layer (clustered at regional zoom so labels stay legible)
      map.addSource('orfis-obras', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 42,
      });
      map.addLayer({
        id: 'orfis-obras-clusters',
        type: 'circle',
        source: 'orfis-obras',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#1E3A5F',
          'circle-opacity': 0.92,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-radius': ['step', ['get', 'point_count'], 12, 10, 15, 25, 18],
        },
      });
      map.addLayer({
        id: 'orfis-obras-cluster-count',
        type: 'symbol',
        source: 'orfis-obras',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 11,
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': '#ffffff',
        },
      });
      map.addLayer({
        id: 'orfis-obras-points',
        type: 'circle',
        source: 'orfis-obras',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4.5, 15, 6.2],
          'circle-color': '#1E3A5F',
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.92,
        },
      });
      map.addLayer({
        id: 'orfis-obras-selected',
        type: 'circle',
        source: 'orfis-obras',
        filter: ['==', ['get', 'id'], -1],
        paint: {
          'circle-radius': 8.5,
          'circle-color': '#B4432C',
          'circle-stroke-width': 2.4,
          'circle-stroke-color': '#ffffff',
        },
      });

      // Keep municipality names readable above clusters and obra dots
      if (map.getLayer('muni-labels-layer')) {
        map.moveLayer('muni-labels-layer');
      }

      map.on('mouseenter', 'orfis-obras-clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'orfis-obras-clusters', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('click', 'orfis-obras-clusters', (e) => {
        const feat = e.features?.[0];
        const clusterId = feat?.properties?.cluster_id;
        if (clusterId === undefined || !feat || feat.geometry.type !== 'Point') return;
        const src = map.getSource('orfis-obras') as maplibregl.GeoJSONSource | undefined;
        if (!src) return;
        const coords = feat.geometry.coordinates as [number, number];
        src.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
          map.easeTo({ center: coords, zoom: Math.min(zoom + 0.5, 15.2), duration: 480 });
        });
      });

      map.on('mousemove', 'orfis-obras-points', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        map.getCanvas().style.cursor = 'pointer';
        const p = feat.properties ?? {};
        const monto = Number(p.monto ?? 0);
        popup
          .setLngLat(e.lngLat)
          .setDOMContent(
            buildPopupDom(
              String(p.programa ?? 'Obra ORFIS'),
              `${String(p.fondo ?? '')} · ${String(p.localidad ?? '')}`,
              `$${intFmt.format(Math.round(monto))} MXN`
            )
          )
          .addTo(map);
      });

      map.on('mouseleave', 'orfis-obras-points', () => {
        map.getCanvas().style.cursor = '';
        popup.remove();
      });

      map.on('click', 'orfis-obras-points', (e) => {
        const id = Number(e.features?.[0]?.properties?.id ?? -1);
        const found = orfisObrasRef.current.find((o) => o.Id === id);
        if (found) onSelectObraRef.current(found);
      });

      readyRef.current = true;
      setMapLoaded(true);
    });

    const ro =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    mapRef.current = map;

    return () => {
      ro?.disconnect();
      readyRef.current = false;
      popup.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync live ORFIS SIMVER GPS points onto the map:
  // selected municipality's obras when drilled in, or all 6 municipalities in regional view
  useEffect(() => {
    const map = mapRef.current;
    const obras = selectedMunicipality
      ? orfisResumen?.obras ?? []
      : allOrfisObras;
    orfisObrasRef.current = obras;
    if (!map || !readyRef.current) return;

    const src = map.getSource('orfis-obras') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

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
        },
        geometry: {
          type: 'Point',
          coordinates: [o.Lng, o.Lat],
        },
      }));

    src.setData({ type: 'FeatureCollection', features });
  }, [selectedMunicipality, orfisResumen, allOrfisObras]);

  // Paint all 212 Veracruz municipalities by real ORFIS 2026 per-capita investment ($/hab.)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !veracruzStats) return;
    if (!map.getLayer('muni-choropleth-fill')) return;
    const matchExpr: unknown[] = ['match', ['get', 'id']];
    for (const [id, st] of Object.entries(veracruzStats.byMunicipality)) {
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
    matchExpr.push('#e2e8f0');
    map.setPaintProperty(
      'muni-choropleth-fill',
      'fill-color',
      matchExpr as maplibregl.ExpressionSpecification
    );
  }, [veracruzStats]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer('orfis-obras-selected')) {
      map.setFilter('orfis-obras-selected', [
        '==',
        ['get', 'id'],
        selectedOrfisObra?.Id ?? -1,
      ]);
    }
  }, [selectedOrfisObra]);

  // Cross-link hover from sidebar elevation profile to map polygon
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer('muni-profile-hover-border')) {
      map.setFilter('muni-profile-hover-border', [
        '==',
        ['get', 'id'],
        hoveredMunicipalityId ?? '',
      ]);
    }
  }, [hoveredMunicipalityId]);

  // Toggle contour isolines visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const vis = showContours ? 'visible' : 'none';
    if (map.getLayer('contours-line')) map.setLayoutProperty('contours-line', 'visibility', vis);
    if (map.getLayer('contours-labels'))
      map.setLayoutProperty('contours-labels', 'visibility', vis);
  }, [showContours]);

  // Mount/toggle live RainViewer precipitation radar layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const sourceId = 'rainviewer-radar';
    const layerId = 'rainviewer-radar-layer';

    if (!showRainRadar || !rainTileUrl) {
      if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', 'none');
      return;
    }

    const existingSource = map.getSource(sourceId) as maplibregl.RasterTileSource | undefined;
    if (!existingSource) {
      map.addSource(sourceId, {
        type: 'raster',
        tiles: [rainTileUrl],
        tileSize: 256,
        maxzoom: 7,
        attribution: 'Radar: RainViewer',
      });
      const beforeId = map.getLayer('muni-internal-casing')
        ? 'muni-internal-casing'
        : undefined;
      map.addLayer(
        {
          id: layerId,
          type: 'raster',
          source: sourceId,
          paint: {
            'raster-opacity': 0.62,
            'raster-fade-duration': 200,
          },
        },
        beforeId
      );
    } else if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', 'visible');
    }
  }, [showRainRadar, rainTileUrl]);

  // Sync active municipality & active zone outlines
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const mId = selectedMunicipality?.id ?? '';
    const zId = selectedZone?.id ?? '';

    for (const lyr of ['muni-selected-fill', 'muni-selected-halo', 'muni-selected-border']) {
      if (map.getLayer(lyr)) {
        map.setFilter(lyr, ['==', ['get', 'id'], mId]);
      }
    }
    if (map.getLayer('zones-selected-stroke')) {
      map.setFilter('zones-selected-stroke', ['==', ['get', 'id'], zId]);
    }
  }, [selectedMunicipality, selectedZone]);

  // Switch cartographic layer mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;

    const showZones = layerMode === 'zones';
    const showChoro = layerMode === 'choropleth';

    if (map.getLayer('muni-choropleth-fill')) {
      map.setLayoutProperty('muni-choropleth-fill', 'visibility', showChoro ? 'visible' : 'none');
    }
    for (const lyr of [
      'zones-fill',
      'zones-halo',
      'zones-stroke',
      'zones-selected-stroke',
      'zone-labels-layer',
      'teleferico-line',
      'orfis-obras-clusters',
      'orfis-obras-cluster-count',
      'orfis-obras-points',
      'orfis-obras-selected',
    ]) {
      if (map.getLayer(lyr)) {
        map.setLayoutProperty(lyr, 'visibility', showZones ? 'visible' : 'none');
      }
    }
  }, [layerMode]);

  // Seamless 3D <-> 2D switch keeping exact center and polygon precision
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    try {
      if (is3D) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.3 });
      } else {
        map.setTerrain(null);
      }
      map.easeTo({
        pitch: is3D ? 46 : 0,
        bearing: is3D ? -10 : 0,
        duration: 520,
      });
    } catch {
      // ignore
    }
  }, [is3D]);

  // Precision Google Maps–style flight & Turf fitBounds framing on region / municipality / zone / point selection
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !focusRequest) return;

    const pad = getMapPadding(panelOpen);
    const reduced = prefersReducedMotion();
    const targetPitch = is3D ? (focusRequest.type === 'zone' ? 46 : focusRequest.type === 'point' ? 32 : 42) : 0;
    const targetBearing = is3D ? -10 : 0;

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
          padding: {
            left: pad.left + 24,
            top: pad.top + 12,
            right: pad.right + 24,
            bottom: pad.bottom + 12,
          },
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
  }, [focusRequest, is3D, panelOpen, carto]);

  return (
    <div className="earth-stage">
      <div
        ref={containerRef}
        className="earth-canvas"
        aria-label="Mapa satelital Rewind Altas Montañas 2026"
      />

      {/* Top-left floating layer & contour filter chips (Jakob's Law + Hick's Law) */}
      <div className={`gm-chips-bar ${panelOpen ? 'is-shifted' : ''}`}>
        {/* Law of Hick: mutually exclusive map views grouped as one segmented control */}
        <div className="gm-segmented" role="radiogroup" aria-label="Capas cartográficas">
          {LAYER_CHIPS.map((chip) => {
            const active = layerMode === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`gm-seg-btn ${active ? 'is-active' : ''}`}
                onClick={() => onChangeLayerMode(chip.id)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Independent map overlay toggles */}
        <div className="gm-chip-group" role="group" aria-label="Capas opcionales">
          <button
            type="button"
            className={`gm-chip gm-chip-topo ${showContours ? 'is-active' : ''}`}
            aria-pressed={showContours}
            onClick={onToggleContours}
            title="Mostrar u ocultar las líneas de altura de los cerros"
          >
            <Icon name="terrain" size={16} />
            <span>Alturas del terreno</span>
          </button>

          <button
            type="button"
            className={`gm-chip gm-chip-topo ${showRainRadar ? 'is-active' : ''}`}
            aria-pressed={showRainRadar}
            onClick={onToggleRainRadar}
            title="Mostrar u ocultar el radar de lluvia en vivo (RainViewer)"
          >
            <Icon name="rainy" size={16} />
            <span>Lluvia</span>
          </button>

          <button
            type="button"
            className="gm-chip gm-chip-help"
            onClick={onOpenHelp}
            title="Abrir guía rápida de cómo usar el mapa"
          >
            <Icon name="help" size={16} />
            <span>Ayuda</span>
          </button>
        </div>
      </div>

      {/* Escudo de Nogales, Veracruz — top-right corner over map */}
      <div className="map-emblem-wrap" aria-hidden="true">
        <img
          src="/escudo-nogales.svg"
          alt="Escudo de Nogales, Veracruz"
          className="map-emblem-img"
          draggable={false}
        />
      </div>

      {/* Compact legend when viewing thematic zones or CONEVAL choropleth */}
      {layerMode !== 'boundaries' && (
        <div className={`gm-legend ${panelOpen ? 'is-shifted' : ''}`}>
          {layerMode === 'zones' ? (
            <div className="gm-legend-row">
              {Object.entries(THEME_META).map(([k, meta]) => (
                <span key={k} className="gm-legend-item">
                  <Icon
                    name={THEME_ICON_NAMES[k] || 'account_balance'}
                    size={15}
                    filled
                    style={{ color: meta.color }}
                  />
                  <span>{meta.label}</span>
                </span>
              ))}
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#1E3A5F', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Obras ORFIS 2026</span>
              </span>
            </div>
          ) : (
            <div className="gm-choro-box">
              <span className="gm-choro-label">Inversión ORFIS 2026 ($/hab.)</span>
              <div className="gm-choro-ramp">
                <span style={{ background: '#dce6f1' }} />
                <span style={{ background: '#9bb6d4' }} />
                <span style={{ background: '#5c84b1' }} />
                <span style={{ background: '#2e5783' }} />
                <span style={{ background: '#1E3A5F' }} />
              </div>
              <span className="gm-choro-range">&lt;$2k – &gt;$4.6k</span>
            </div>
          )}
        </div>
      )}

      {/* Google Earth Pro / Swisstopo Bottom Coordinate & Live DEM Elevation Status Bar */}
      <div className={`topo-telemetry-bar ${panelOpen ? 'is-shifted' : ''}`} aria-hidden="true">
        <span ref={coordsSpanRef} className="tabular-nums">
          18°50&apos;42&quot; N  97°06&apos;18&quot; O
        </span>
        <span className="telemetry-sep">·</span>
        <span ref={elevSpanRef} className="tabular-nums">
          1,238 m s.n.m.
        </span>
      </div>

      {/* Google Earth / FATMAP bottom-right camera instrument stack (Fitts's Law 40x40 corner targets) */}
      <div className={`gm-camera-stack ${panelOpen ? 'is-panel-open' : ''}`} role="group" aria-label="Controles de cámara">
        <button
          type="button"
          className="gm-cam-card gm-mode-toggle"
          onClick={onToggle3D}
          aria-pressed={is3D}
          aria-label={is3D ? 'Vista 3D activa. Cambiar a vista plana 2D' : 'Vista plana 2D activa. Cambiar a vista 3D'}
          title={is3D ? 'Cambiar a vista plana 2D' : 'Activar relieve 3D'}
        >
          {is3D ? '3D' : '2D'}
        </button>

        <div className="gm-cam-card gm-cam-group">
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() =>
              mapRef.current?.easeTo({
                bearing: 0,
                pitch: is3D ? 46 : 0,
                duration: 420,
              })
            }
            aria-label="Orientar al norte"
            title="Brújula (clic para orientar al norte)"
          >
            {/* Precision North-South topographic compass needle */}
            <svg
              ref={compassSvgRef}
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{ transition: 'transform 60ms linear' }}
            >
              <polygon points="12,3 15.2,12 8.8,12" fill="#ea4335" />
              <polygon points="12,21 15.2,12 8.8,12" fill="#9aa0a6" />
              <circle cx="12" cy="12" r="1.6" fill="#202124" />
            </svg>
          </button>

          <button
            type="button"
            className="gm-cam-btn"
            onClick={onResetRegion}
            aria-label="Ver corredor completo"
            title="Encuadrar los 6 municipios"
          >
            <Icon name="my_location" size={18} />
          </button>
        </div>

        <div className="gm-cam-card gm-cam-group">
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() => mapRef.current?.zoomIn({ duration: 220 })}
            aria-label="Acercar"
            title="Acercar"
          >
            <Icon name="add" size={20} />
          </button>
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() => mapRef.current?.zoomOut({ duration: 220 })}
            aria-label="Alejar"
            title="Alejar"
          >
            <Icon name="remove" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
