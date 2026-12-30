import type { MutableRefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { OrfisObra } from '../../domain/types';
import {
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  type MappedZone,
  type MunicipalityRecord,
} from '../../data/regionRewind2026';
import type { PreparedCartography } from '../../utils/cartography';
import type { MapLayerMode } from './MapOverlays';
import { buildPopupDom } from './mapStyle';

const intFmt = new Intl.NumberFormat('es-MX');

interface RegisterMapLayersOptions {
  map: MapLibreMap;
  carto: PreparedCartography;
  popup: maplibregl.Popup;
  initialLayerMode: MapLayerMode;
  hoveredMuniIdRef: MutableRefObject<string>;
  hoveredZoneIdRef: MutableRefObject<string>;
  orfisObrasRef: MutableRefObject<OrfisObra[]>;
  onSelectMuniRef: MutableRefObject<(muni: MunicipalityRecord) => void>;
  onSelectZoneRef: MutableRefObject<(zone: MappedZone) => void>;
  onSelectObraRef: MutableRefObject<(obra: OrfisObra) => void>;
}

export function registerMapLayers({
  map,
  carto,
  popup,
  initialLayerMode,
  hoveredMuniIdRef,
  hoveredZoneIdRef,
  orfisObrasRef,
  onSelectMuniRef,
  onSelectZoneRef,
  onSelectObraRef,
}: RegisterMapLayersOptions) {
  const showZones = initialLayerMode === 'zones';
  const showChoro = initialLayerMode === 'choropleth' || initialLayerMode === 'poverty';

  // 1. Soft outside vignette mask framing Veracruz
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
      'fill-opacity': 0,
    },
  });

  // 2. Municipal Polygons (all 212 official INEGI municipalities)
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
    layout: { visibility: showChoro ? 'visible' : 'none' },
    paint: {
      'fill-color': ['get', 'choroplethColor'],
      'fill-opacity': 0.64,
    },
  });

  // 3. Shared-arc TopoJSON borders (internal drawn ONCE, perimeter drawn ONCE)
  map.addSource('muni-internal-mesh', {
    type: 'geojson',
    data: { type: 'Feature', properties: {}, geometry: carto.internalBordersMesh },
  });
  map.addLayer({
    id: 'muni-internal-casing',
    type: 'line',
    source: 'muni-internal-mesh',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': 'rgba(15, 23, 42, 0.42)',
      'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.9, 10, 2.2],
    },
  });
  map.addLayer({
    id: 'muni-internal-line',
    type: 'line',
    source: 'muni-internal-mesh',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': 'rgba(255, 255, 255, 0.78)',
      'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.45, 10, 1.15],
      'line-dasharray': [3, 2],
    },
  });

  map.addSource('muni-external-mesh', {
    type: 'geojson',
    data: { type: 'Feature', properties: {}, geometry: carto.externalBorderMesh },
  });
  map.addLayer({
    id: 'muni-external-casing',
    type: 'line',
    source: 'muni-external-mesh',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': 'rgba(15, 23, 42, 0.78)', 'line-width': 3.2 },
  });
  map.addLayer({
    id: 'muni-external-line',
    type: 'line',
    source: 'muni-external-mesh',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 1.75, 'line-opacity': 0.96 },
  });

  map.addLayer({
    id: 'muni-profile-hover-border',
    type: 'line',
    source: 'muni-polygons',
    filter: ['==', ['get', 'id'], ''],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#fbbc04', 'line-width': 2.6, 'line-opacity': 0.95 },
  });

  map.addLayer({
    id: 'muni-selected-halo',
    type: 'line',
    source: 'muni-polygons',
    filter: ['==', ['get', 'id'], ''],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 4.4, 'line-opacity': 0.95 },
  });
  map.addLayer({
    id: 'muni-selected-border',
    type: 'line',
    source: 'muni-polygons',
    filter: ['==', ['get', 'id'], ''],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#B4432C', 'line-width': 2.5, 'line-opacity': 1 },
  });

  // 4. Mapped zones & Teleférico cable
  map.addSource('teleferico-cable', {
    type: 'geojson',
    data: carto.telefericoFeature,
  });
  map.addLayer({
    id: 'teleferico-line',
    type: 'line',
    source: 'teleferico-cable',
    layout: { visibility: 'none' },
    paint: { 'line-color': '#ffffff', 'line-width': 1.6, 'line-dasharray': [2, 2] },
  });

  map.addSource('zones-polygons', {
    type: 'geojson',
    data: carto.zonePolygons,
  });
  map.addLayer({
    id: 'zones-fill',
    type: 'fill',
    source: 'zones-polygons',
    layout: { visibility: 'none' },
    paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.28 },
  });
  map.addLayer({
    id: 'zones-halo',
    type: 'line',
    source: 'zones-polygons',
    layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': 'rgba(255, 255, 255, 0.92)', 'line-width': 2.8 },
  });
  map.addLayer({
    id: 'zones-stroke',
    type: 'line',
    source: 'zones-polygons',
    layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': 1.75 },
  });
  map.addLayer({
    id: 'zones-selected-stroke',
    type: 'line',
    source: 'zones-polygons',
    filter: ['==', ['get', 'id'], ''],
    layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#1a73e8', 'line-width': 3.4 },
  });

  // 5. Native WebGL place & municipality labels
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
      visibility: 'none',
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
    minzoom: 6.6,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 6.6, 9.5, 10, 11.5, 13, 14],
      'text-pitch-alignment': 'viewport',
      'text-rotation-alignment': 'viewport',
      'text-allow-overlap': false,
      'text-padding': 6,
    },
    paint: {
      'text-color': '#ffffff',
      'text-halo-color': 'rgba(15, 23, 42, 0.94)',
      'text-halo-width': 2.0,
      'text-halo-blur': 0.5,
    },
  });

  // 6. Clustered ORFIS SIMVERP GPS points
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
    layout: { visibility: showZones ? 'visible' : 'none' },
    paint: {
      'circle-color': '#1E3A5F',
      'circle-opacity': 0.92,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff',
      'circle-radius': ['step', ['get', 'point_count'], 11, 10, 14, 25, 17],
    },
  });
  map.addLayer({
    id: 'orfis-obras-cluster-count',
    type: 'symbol',
    source: 'orfis-obras',
    filter: ['has', 'point_count'],
    layout: {
      visibility: showZones ? 'visible' : 'none',
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 11,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': '#ffffff' },
  });
  map.addLayer({
    id: 'orfis-obras-points',
    type: 'circle',
    source: 'orfis-obras',
    filter: ['!', ['has', 'point_count']],
    layout: { visibility: showZones ? 'visible' : 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4.2, 13, 5.5, 16, 7.2],
      'circle-color': ['coalesce', ['get', 'color'], '#1E3A5F'],
      'circle-stroke-width': 1.6,
      'circle-stroke-color': '#ffffff',
      'circle-opacity': 0.94,
    },
  });
  map.addLayer({
    id: 'orfis-obras-selected',
    type: 'circle',
    source: 'orfis-obras',
    filter: ['==', ['get', 'id'], -1],
    layout: { visibility: showZones ? 'visible' : 'none' },
    paint: {
      'circle-radius': 8.5,
      'circle-color': '#B4432C',
      'circle-stroke-width': 2.4,
      'circle-stroke-color': '#ffffff',
    },
  });

  // 7. Dedicated non-clustered selected obra pin (visible on ALL layer modes)
  map.addSource('orfis-selected-pin', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });
  map.addLayer({
    id: 'orfis-selected-pin-halo',
    type: 'circle',
    source: 'orfis-selected-pin',
    layout: { visibility: 'visible' },
    paint: {
      'circle-radius': 14,
      'circle-color': 'rgba(180, 67, 44, 0.22)',
      'circle-stroke-width': 1.5,
      'circle-stroke-color': '#ffffff',
    },
  });
  map.addLayer({
    id: 'orfis-selected-pin-dot',
    type: 'circle',
    source: 'orfis-selected-pin',
    layout: { visibility: 'visible' },
    paint: {
      'circle-radius': 7.5,
      'circle-color': '#B4432C',
      'circle-stroke-width': 2.4,
      'circle-stroke-color': '#ffffff',
    },
  });

  if (map.getLayer('muni-labels-layer')) {
    map.moveLayer('muni-labels-layer');
  }
  if (map.getLayer('orfis-selected-pin-halo')) {
    map.moveLayer('orfis-selected-pin-halo');
  }
  if (map.getLayer('orfis-selected-pin-dot')) {
    map.moveLayer('orfis-selected-pin-dot');
  }

  const clearHoverAndPopup = () => {
    hoveredMuniIdRef.current = '';
    hoveredZoneIdRef.current = '';
    if (map.getLayer('muni-hover-fill')) {
      map.setPaintProperty('muni-hover-fill', 'fill-opacity', 0.015);
    }
    if (map.getLayer('zones-fill')) {
      map.setPaintProperty('zones-fill', 'fill-opacity', 0.28);
    }
    map.getCanvas().style.cursor = '';
    popup.remove();
  };

  map.on('movestart', clearHoverAndPopup);
  map.on('zoomstart', clearHoverAndPopup);

  // Hover & click: Zones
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
    clearHoverAndPopup();
    const id = String(e.features?.[0]?.properties?.id ?? '');
    const found = MAPPED_ZONES_2026.find((z) => z.id === id);
    if (found) onSelectZoneRef.current(found);
  });

  // Hover & click: Municipalities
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
        0.12,
        0.015,
      ]);
    }
    const budget = Number(p.budget2026Mxn ?? 0);
    const statText =
      budget > 0
        ? `Presupuesto 2026: $${budget.toFixed(2)}M MXN`
        : `Clave INEGI ${String(p.inegiCode ?? '')}`;
    popup
      .setLngLat(e.lngLat)
      .setDOMContent(
        buildPopupDom(
          String(p.officialName ?? ''),
          `${intFmt.format(Number(p.population ?? 0))} hab. · ${String(p.subregion ?? 'Veracruz')}`,
          statText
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
    clearHoverAndPopup();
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
    clearHoverAndPopup();
    const id = String(e.features?.[0]?.properties?.id ?? '');
    const found = MAPPED_ZONES_2026.find((z) => z.id === id);
    if (found) onSelectZoneRef.current(found);
  });

  // Hover & click: ORFIS clusters & points
  map.on('mouseenter', 'orfis-obras-clusters', () => {
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'orfis-obras-clusters', () => {
    map.getCanvas().style.cursor = '';
  });
  map.on('click', 'orfis-obras-clusters', (e) => {
    clearHoverAndPopup();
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
    clearHoverAndPopup();
    const id = Number(e.features?.[0]?.properties?.id ?? -1);
    const found = orfisObrasRef.current.find((o) => o.Id === id);
    if (found) onSelectObraRef.current(found);
  });
}
