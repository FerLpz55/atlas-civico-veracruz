import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { OrfisObra, OrfisResumen } from '../api/orfis';
import type { VeracruzDataset } from './VeracruzAnalytics';
import type { VeracruzPovertyDataset } from '../hooks/usePovertyData';
import { MapOverlays, type MapLayerMode } from './map/MapOverlays';
import { registerMapLayers } from './map/mapLayers';
import { buildBaseMapStyle, formatDMS } from './map/mapStyle';
import {
  REGION_BOUNDS,
  type MappedZone,
  type MunicipalityRecord,
} from '../data/regionRewind2026';
import { getPreparedCartography } from '../utils/cartography';

export type { MapLayerMode };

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
  povertyStats?: VeracruzPovertyDataset | null;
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

const intFmt = new Intl.NumberFormat('es-MX');
const smoothEaseOut = (t: number) => 1 - Math.pow(1 - t, 3);
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function getMapPadding(open: boolean) {
  if (typeof window === 'undefined') {
    return { left: 420, top: 72, right: 64, bottom: 72 };
  }
  if (window.innerWidth > 860) {
    return { left: open ? 416 : 36, top: 88, right: 36, bottom: 40 };
  }
  return {
    left: 24,
    top: 108,
    right: 24,
    bottom: open ? Math.round(window.innerHeight * 0.62) : 96,
  };
}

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
  povertyStats,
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

  const [mapLoaded, setMapLoaded] = useState(false);
  const carto = useMemo(() => getPreparedCartography(), []);

  const onSelectMuniRef = useRef(onSelectMunicipality);
  onSelectMuniRef.current = onSelectMunicipality;
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;
  const onSelectObraRef = useRef(onSelectOrfisObra);
  onSelectObraRef.current = onSelectOrfisObra;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBaseMapStyle(showContours),
      center: REGION_BOUNDS.center,
      zoom: REGION_BOUNDS.initialZoom,
      minZoom: REGION_BOUNDS.minZoom,
      maxZoom: REGION_BOUNDS.maxZoom,
      maxBounds: REGION_BOUNDS.maxBounds,
      pitch: is3D ? REGION_BOUNDS.initialPitch : 0,
      bearing: is3D ? REGION_BOUNDS.initialBearing : 0,
      maxPitch: 68,
      dragPan: { linearity: 0.28, maxSpeed: 1800, deceleration: 2200 },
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

    const syncCompass = () => {
      if (compassSvgRef.current) {
        const b = map.getBearing();
        compassSvgRef.current.style.transform = `rotate(${(-b).toFixed(1)}deg)`;
      }
    };
    map.on('rotate', syncCompass);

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

      registerMapLayers({
        map,
        carto,
        popup,
        initialLayerMode: layerMode,
        hoveredMuniIdRef,
        hoveredZoneIdRef,
        orfisObrasRef,
        onSelectMuniRef,
        onSelectZoneRef,
        onSelectObraRef,
      });

      map.fitBounds(carto.regionBbox, {
        padding: getMapPadding(panelOpen),
        pitch: is3D ? REGION_BOUNDS.initialPitch : 0,
        bearing: is3D ? REGION_BOUNDS.initialBearing : 0,
        duration: 0,
      });

      readyRef.current = true;
      setMapLoaded(true);
    });

    const ro =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => map.resize())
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

  // Sync live ORFIS SIMVERP GPS points onto the map
  useEffect(() => {
    const map = mapRef.current;
    const obras = selectedMunicipality ? orfisResumen?.obras ?? [] : allOrfisObras;
    orfisObrasRef.current = obras;
    if (!map || !mapLoaded) return;

    const src = map.getSource('orfis-obras') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    const getObraColor = (programa: string): string => {
      const p = programa.toUpperCase();
      if (p.includes('AGUA') || p.includes('DRENAJE') || p.includes('SANEAMIENTO')) return '#1E5F74';
      if (p.includes('URBANIZ') || p.includes('CAMINO') || p.includes('VIAL')) return '#B4532A';
      if (p.includes('EDUCA') || p.includes('SALUD') || p.includes('EQUIPAMIENTO') || p.includes('SEGURIDAD')) return '#5D4B7A';
      if (p.includes('VIVIENDA') || p.includes('ELECTRI')) return '#9E6224';
      if (p.includes('RURAL') || p.includes('ECÓLOG') || p.includes('ECOLOG')) return '#2E5E4E';
      return '#1E3A5F';
    };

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

    src.setData({ type: 'FeatureCollection', features });
  }, [mapLoaded, selectedMunicipality, orfisResumen, allOrfisObras]);

  // Paint all 212 Veracruz municipalities by selected indicator:
  // - 'choropleth': ORFIS 2026 per-capita investment ($/hab.) blue ramp
  // - 'poverty': CONEVAL 2020 multidimensional poverty (%) warm ramp
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (!map.getLayer('muni-choropleth-fill')) return;

    if (layerMode === 'poverty') {
      if (!povertyStats) return;
      const matchExpr: unknown[] = ['match', ['get', 'id']];
      for (const [id, st] of Object.entries(povertyStats.byMunicipality)) {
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
      map.setPaintProperty(
        'muni-choropleth-fill',
        'fill-color',
        matchExpr as maplibregl.ExpressionSpecification
      );
      return;
    }

    if (!veracruzStats) return;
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
    matchExpr.push('#dce6f1');
    map.setPaintProperty(
      'muni-choropleth-fill',
      'fill-color',
      matchExpr as maplibregl.ExpressionSpecification
    );
  }, [mapLoaded, layerMode, veracruzStats, povertyStats]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer('orfis-obras-selected')) {
      map.setFilter('orfis-obras-selected', ['==', ['get', 'id'], selectedOrfisObra?.Id ?? -1]);
    }
  }, [selectedOrfisObra]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer('muni-profile-hover-border')) {
      map.setFilter('muni-profile-hover-border', ['==', ['get', 'id'], hoveredMunicipalityId ?? '']);
    }
  }, [hoveredMunicipalityId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const vis = showContours ? 'visible' : 'none';
    if (map.getLayer('contours-line')) map.setLayoutProperty('contours-line', 'visibility', vis);
    if (map.getLayer('contours-labels')) map.setLayoutProperty('contours-labels', 'visibility', vis);
  }, [showContours]);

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
      const beforeId = map.getLayer('muni-internal-casing') ? 'muni-internal-casing' : undefined;
      map.addLayer(
        {
          id: layerId,
          type: 'raster',
          source: sourceId,
          paint: { 'raster-opacity': 0.62, 'raster-fade-duration': 200 },
        },
        beforeId
      );
    } else if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', 'visible');
    }
  }, [showRainRadar, rainTileUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const mId = selectedMunicipality?.id ?? '';
    const zId = selectedZone?.id ?? '';

    for (const lyr of ['muni-selected-fill', 'muni-selected-halo', 'muni-selected-border']) {
      if (map.getLayer(lyr)) map.setFilter(lyr, ['==', ['get', 'id'], mId]);
    }
    if (map.getLayer('zones-selected-stroke')) {
      map.setFilter('zones-selected-stroke', ['==', ['get', 'id'], zId]);
    }
  }, [selectedMunicipality, selectedZone]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const showZones = layerMode === 'zones';
    const showChoro = layerMode === 'choropleth' || layerMode === 'poverty';

    if (map.getLayer('muni-choropleth-fill')) {
      map.setLayoutProperty('muni-choropleth-fill', 'visibility', showChoro ? 'visible' : 'none');
    }
    // Keep the 6 Altas Montañas–only polygons hidden so all 212 Veracruz municipalities
    // have a uniform visual treatment powered by the 4,605 real ORFIS 2026 obra points.
    for (const lyr of [
      'zones-fill',
      'zones-halo',
      'zones-stroke',
      'zones-selected-stroke',
      'zone-labels-layer',
      'teleferico-line',
    ]) {
      if (map.getLayer(lyr)) map.setLayoutProperty(lyr, 'visibility', 'none');
    }
    for (const lyr of [
      'orfis-obras-clusters',
      'orfis-obras-cluster-count',
      'orfis-obras-points',
      'orfis-obras-selected',
    ]) {
      if (map.getLayer(lyr)) map.setLayoutProperty(lyr, 'visibility', showZones ? 'visible' : 'none');
    }
  }, [layerMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    try {
      if (is3D) map.setTerrain({ source: 'terrain-dem', exaggeration: 1.3 });
      else map.setTerrain(null);
      map.easeTo({
        pitch: is3D ? (selectedMunicipality ? 44 : REGION_BOUNDS.initialPitch) : 0,
        bearing: is3D ? (selectedMunicipality ? -8 : REGION_BOUNDS.initialBearing) : 0,
        duration: 520,
      });
    } catch {
      // ignore
    }
  }, [is3D, selectedMunicipality]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !focusRequest) return;

    const pad = getMapPadding(panelOpen);
    const reduced = prefersReducedMotion();
    const targetPitch = is3D
      ? focusRequest.type === 'region'
        ? REGION_BOUNDS.initialPitch
        : focusRequest.type === 'point'
          ? 32
          : 44
      : 0;
    const targetBearing = is3D && focusRequest.type !== 'region' ? -8 : 0;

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
  }, [focusRequest, is3D, panelOpen, carto]);

  return (
    <div className="earth-stage">
      <div
        ref={containerRef}
        className="earth-canvas"
        aria-label="Mapa satelital Atlas Cívico Veracruz"
      />
      <MapOverlays
        panelOpen={panelOpen}
        is3D={is3D}
        showContours={showContours}
        showRainRadar={showRainRadar}
        layerMode={layerMode}
        selectedMunicipalityId={selectedMunicipality?.id ?? null}
        mapRef={mapRef}
        coordsSpanRef={coordsSpanRef}
        elevSpanRef={elevSpanRef}
        compassSvgRef={compassSvgRef}
        onChangeLayerMode={onChangeLayerMode}
        onToggleContours={onToggleContours}
        onToggleRainRadar={onToggleRainRadar}
        onToggle3D={onToggle3D}
        onOpenHelp={onOpenHelp}
        onResetRegion={onResetRegion}
      />
    </div>
  );
}
