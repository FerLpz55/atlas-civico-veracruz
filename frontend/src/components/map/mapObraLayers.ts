import type { MutableRefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { OrfisObra } from '../../domain/types';
import { buildPopupDom } from './mapStyle';

const intFmt = new Intl.NumberFormat('es-MX');

interface RegisterOrfisObraLayersOptions {
  map: MapLibreMap;
  showZones: boolean;
}

interface BindOrfisObraInteractionsOptions {
  map: MapLibreMap;
  popup: maplibregl.Popup;
  orfisObrasRef: MutableRefObject<OrfisObra[]>;
  onSelectObraRef: MutableRefObject<(obra: OrfisObra) => void>;
  clearHoverAndPopup: () => void;
}

export function registerOrfisObraLayers({
  map,
  showZones,
}: RegisterOrfisObraLayersOptions) {
  // Clustered ORFIS SIMVERP GPS points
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

  // Dedicated non-clustered selected obra pin (visible on ALL layer modes)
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
}

export function bindOrfisObraInteractions({
  map,
  popup,
  orfisObrasRef,
  onSelectObraRef,
  clearHoverAndPopup,
}: BindOrfisObraInteractionsOptions) {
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
