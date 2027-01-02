import { useEffect, useRef, useState } from 'react';
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { OrfisObra, OrfisResumen } from '../domain/types';
import type { VeracruzDataset } from '../state/useVeracruzStats';
import type { VeracruzPovertyDataset } from '../state/usePovertyData';
import { MapOverlays, type MapLayerMode } from './map/MapOverlays';
import { registerMapLayers } from './map/mapLayers';
import {
  buildBaseMapStyle,
  buildOrfisObrasGeoJson,
  buildPerCapitaColorExpression,
  buildPovertyColorExpression,
  buildSelectedObraPinGeoJson,
  flyToFocusRequest,
  getMapPadding,
  INITIAL_BEARING,
  INITIAL_PITCH,
  type FocusRequest,
} from './map/mapStyle';
import { formatDMS } from '../utils/coords';
import type { MappedZone, MunicipalityRecord } from '../data/veracruzCatalog';
import { getStateConfig } from '../providers/registry';
import { useCatalog } from '../state/CatalogContext';
import { loadPreparedCartography, type PreparedCartography } from '../utils/cartography';

export type { FocusRequest, MapLayerMode };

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
  const catalog = useCatalog();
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
  const [carto, setCarto] = useState<PreparedCartography | null>(null);
  const [cartoError, setCartoError] = useState<string | null>(null);
  const [cartoRetryKey, setCartoRetryKey] = useState(0);

  const onSelectMuniRef = useRef(onSelectMunicipality);
  onSelectMuniRef.current = onSelectMunicipality;
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;
  const onSelectObraRef = useRef(onSelectOrfisObra);
  onSelectObraRef.current = onSelectOrfisObra;
  const initialFocusRef = useRef<FocusRequest | null>(focusRequest);

  // Inicializa la instancia WebGL una vez por montaje (o reintento explícito de cartografía)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let disposed = false;
    const cartoPromise = loadPreparedCartography('30', catalog);
    const stateConfig = getStateConfig('30');

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBaseMapStyle(showContours),
      center: stateConfig.center,
      zoom: stateConfig.initialZoom,
      minZoom: stateConfig.minZoom,
      maxZoom: stateConfig.maxZoom,
      maxBounds: stateConfig.maxBounds,
      pitch: is3D ? INITIAL_PITCH : 0,
      bearing: is3D ? INITIAL_BEARING : 0,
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

      cartoPromise
        .then((loadedCarto) => {
          if (disposed) return;
          setCartoError(null);
          registerMapLayers({
            map,
            carto: loadedCarto,
            popup,
            initialLayerMode: layerMode,
            catalog,
            hoveredMuniIdRef,
            hoveredZoneIdRef,
            orfisObrasRef,
            onSelectMuniRef,
            onSelectZoneRef,
            onSelectObraRef,
          });

          if (!initialFocusRef.current) {
            map.fitBounds(loadedCarto.regionBbox, {
              padding: getMapPadding(panelOpen),
              pitch: is3D ? INITIAL_PITCH : 0,
              bearing: is3D ? INITIAL_BEARING : 0,
              duration: 0,
            });
          }

          setCarto(loadedCarto);
          readyRef.current = true;
          setMapLoaded(true);
        })
        .catch(() => {
          if (disposed) return;
          setCartoError('No se pudieron cargar los límites municipales de Veracruz.');
        });
    });

    const ro =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => map.resize())
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    mapRef.current = map;

    return () => {
      disposed = true;
      ro?.disconnect();
      readyRef.current = false;
      setMapLoaded(false);
      popup.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [cartoRetryKey, catalog]);

  // Sync live ORFIS SIMVERP GPS points onto the map
  useEffect(() => {
    const map = mapRef.current;
    const obras = selectedMunicipality ? orfisResumen?.obras ?? [] : allOrfisObras;
    orfisObrasRef.current = obras;
    if (!map || !mapLoaded) return;

    const src = map.getSource('orfis-obras') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    src.setData(buildOrfisObrasGeoJson(obras));
  }, [mapLoaded, selectedMunicipality, orfisResumen, allOrfisObras]);

  // Keep dedicated non-clustered pin synced for selected obra on ALL layer modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    const pinSrc = map.getSource('orfis-selected-pin') as maplibregl.GeoJSONSource | undefined;
    if (!pinSrc) return;
    pinSrc.setData(buildSelectedObraPinGeoJson(selectedOrfisObra));
  }, [mapLoaded, selectedOrfisObra]);

  // Paint all 212 Veracruz municipalities by selected indicator:
  // - 'choropleth': ORFIS 2026 per-capita investment ($/hab.) blue ramp
  // - 'poverty': CONEVAL 2020 multidimensional poverty (%) warm ramp
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (!map.getLayer('muni-choropleth-fill')) return;

    if (layerMode === 'poverty') {
      if (!povertyStats) return;
      map.setPaintProperty(
        'muni-choropleth-fill',
        'fill-color',
        buildPovertyColorExpression(povertyStats.byMunicipality)
      );
      return;
    }

    if (!veracruzStats) return;
    map.setPaintProperty(
      'muni-choropleth-fill',
      'fill-color',
      buildPerCapitaColorExpression(veracruzStats.byMunicipality)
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
        pitch: is3D ? (map.getZoom() > 8.5 ? 44 : INITIAL_PITCH) : 0,
        bearing: is3D && map.getZoom() > 8.5 ? -8 : INITIAL_BEARING,
        duration: 520,
      });
    } catch {
      // ignore
    }
  }, [is3D]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !focusRequest || !carto) return;
    flyToFocusRequest(map, focusRequest, carto, is3D, panelOpen);
  }, [mapLoaded, focusRequest, is3D, panelOpen, carto]);

  return (
    <div className="earth-stage">
      <div
        ref={containerRef}
        className="earth-canvas"
        aria-label="Mapa satelital Atlas Cívico Veracruz"
      />
      {cartoError && (
        <div className="error-boundary-banner" role="alert">
          <p>{cartoError}</p>
          <button
            type="button"
            className="error-boundary-btn"
            onClick={() => {
              setCartoError(null);
              setCartoRetryKey((k) => k + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      )}
      <MapOverlays
        panelOpen={panelOpen}
        is3D={is3D}
        showContours={showContours}
        showRainRadar={showRainRadar}
        layerMode={layerMode}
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
