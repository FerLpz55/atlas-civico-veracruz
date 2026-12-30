import * as turf from '@turf/turf';
import { feature as topoFeature, mesh as topoMesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { MultiPolygon, Polygon } from 'geojson';
import {
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  THEME_META,
} from '../data/veracruzCatalog';

type MunicipalTopology = Topology<{
  municipalities: GeometryCollection<{ id: string }>;
}>;

interface StaticZonesPayload {
  telefericoLine?: Array<[number, number]>;
  zones?: Record<string, Polygon | MultiPolygon>;
}

export interface PreparedCartography {
  municipalPolygons: GeoJSON.FeatureCollection<GeoJSON.Polygon>;
  internalBordersMesh: GeoJSON.MultiLineString;
  externalBorderMesh: GeoJSON.MultiLineString;
  outsideSilhouetteMask: GeoJSON.Feature<GeoJSON.Polygon>;
  municipalLabelPoints: GeoJSON.FeatureCollection<GeoJSON.Point>;
  zonePolygons: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  zoneLabelPoints: GeoJSON.FeatureCollection<GeoJSON.Point>;
  telefericoFeature: GeoJSON.Feature<GeoJSON.LineString>;
  regionBbox: [number, number, number, number];
  muniBboxes: Record<string, [number, number, number, number]>;
  zoneBboxes: Record<string, [number, number, number, number]>;
}

const cartographyCache = new Map<string, PreparedCartography>();
const cartographyPromiseCache = new Map<string, Promise<PreparedCartography>>();

export function buildPreparedCartography(
  topologyData: MunicipalTopology,
  zonesPayload: StaticZonesPayload = {},
  stateCode = '30'
): PreparedCartography {
  const hit = cartographyCache.get(stateCode);
  if (hit) return hit;

  const rawFC = topoFeature(topologyData, topologyData.objects.municipalities);
  const muniById = new Map(MUNICIPALITIES.map((m) => [m.id, m]));
  const muniBboxes: Record<string, [number, number, number, number]> = {};

  // 1. Exact municipal polygons for 3D DEM draping & 2D fills
  const muniFeatures: Array<GeoJSON.Feature<GeoJSON.Polygon>> = [];
  const muniLabels: Array<GeoJSON.Feature<GeoJSON.Point>> = [];

  for (const feat of rawFC.features) {
    const id = String(feat.properties?.id ?? '');
    const rec = muniById.get(id);
    if (!rec || feat.geometry.type !== 'Polygon') continue;

    const polyFeat = turf.polygon(feat.geometry.coordinates, {
      id: rec.id,
      inegiCode: rec.inegiCode,
      name: rec.name,
      officialName: rec.officialName,
      subregion: rec.subregion ?? 'Veracruz',
      tier: rec.tier ?? 'core',
      population: rec.population2020,
      budget2026Mxn: rec.budget2026Mxn,
      povertyPct: rec.povertyPct,
      altitudeM: rec.altitudeM,
      choroplethColor: '#dce6f1',
      areaHa: Math.round(turf.area(feat) / 10000),
    });

    muniFeatures.push(polyFeat);
    const bb = turf.bbox(polyFeat) as [number, number, number, number];
    muniBboxes[rec.id] = bb;

    const seatPt = turf.point([rec.lng, rec.lat]);
    const labelPt = turf.booleanPointInPolygon(seatPt, polyFeat)
      ? seatPt
      : turf.pointOnFeature(polyFeat);

    muniLabels.push(
      turf.point(labelPt.geometry.coordinates, {
        id: rec.id,
        inegiCode: rec.inegiCode,
        name: rec.name,
        officialName: rec.officialName,
        subregion: rec.subregion ?? 'Veracruz',
        tier: rec.tier ?? 'core',
        population: rec.population2020,
        budget2026Mxn: rec.budget2026Mxn,
        altitudeM: rec.altitudeM,
        populationLabel: `${(rec.population2020 / 1000).toFixed(1)}k hab.`,
      })
    );
  }

  const municipalPolygons = turf.featureCollection(muniFeatures);

  // 2. Shared-arc topological meshes: internal borders drawn ONCE, external perimeter drawn ONCE
  const internalBordersMesh = topoMesh(
    topologyData,
    topologyData.objects.municipalities,
    (a, b) => a !== b
  );
  const externalBorderMesh = topoMesh(
    topologyData,
    topologyData.objects.municipalities,
    (a, b) => a === b
  );

  // 3. Soft regional vignette mask using padded 212-municipality bounding box
  const regionBbox = turf.bbox(municipalPolygons) as [number, number, number, number];
  const worldOuter: Array<[number, number]> = [
    [-102.0, 15.0],
    [-92.0, 15.0],
    [-92.0, 23.0],
    [-102.0, 23.0],
    [-102.0, 15.0],
  ];
  const [minX, minY, maxX, maxY] = regionBbox;
  const padLon = 0.08;
  const padLat = 0.06;
  const regionHole: Array<[number, number]> = [
    [minX - padLon, minY - padLat],
    [minX - padLon, maxY + padLat],
    [maxX + padLon, maxY + padLat],
    [maxX + padLon, minY - padLat],
    [minX - padLon, minY - padLat],
  ];
  const outsideSilhouetteMask: GeoJSON.Feature<GeoJSON.Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [worldOuter, regionHole],
    },
  };

  // 4. Optional curated zones loaded on demand from /data/states/{code}/zones-2026.json
  const zoneBboxes: Record<string, [number, number, number, number]> = {};
  const zoneLabels: Array<GeoJSON.Feature<GeoJSON.Point>> = [];
  const zoneFeatures: Array<GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>> = [];
  const zoneGeomMap = zonesPayload.zones ?? {};

  for (const z of MAPPED_ZONES_2026) {
    const geom = zoneGeomMap[z.id];
    if (!geom) continue;
    const feat = turf.feature(geom, {
      id: z.id,
      name: z.name,
      municipalityId: z.municipalityId,
      municipalityName: z.municipalityName,
      themeLabel: THEME_META[z.theme].label,
      color: THEME_META[z.theme].color,
      status2026: z.status2026,
      keyFigure: z.keyFigure,
      areaHa: Number((turf.area(geom) / 10000).toFixed(1)),
    });
    zoneBboxes[z.id] = turf.bbox(feat) as [number, number, number, number];
    const interiorPt = turf.pointOnFeature(feat);
    zoneLabels.push(
      turf.point(interiorPt.geometry.coordinates, {
        id: z.id,
        name: z.name,
        color: THEME_META[z.theme].color,
      })
    );
    zoneFeatures.push(feat);
  }

  const telefericoCoords = zonesPayload.telefericoLine ?? [];
  const telefericoFeature: GeoJSON.Feature<GeoJSON.LineString> = {
    type: 'Feature',
    properties: { name: 'Teleférico de Orizaba' },
    geometry: {
      type: 'LineString',
      coordinates: telefericoCoords,
    },
  };

  const result: PreparedCartography = {
    municipalPolygons,
    internalBordersMesh,
    externalBorderMesh,
    outsideSilhouetteMask,
    municipalLabelPoints: turf.featureCollection(muniLabels),
    zonePolygons: turf.featureCollection(zoneFeatures),
    zoneLabelPoints: turf.featureCollection(zoneLabels),
    telefericoFeature,
    regionBbox,
    muniBboxes,
    zoneBboxes,
  };

  cartographyCache.set(stateCode, result);
  return result;
}

/** Carga bajo demanda el TopoJSON y zonas estatales y cachea la cartografía preparada. */
export function loadPreparedCartography(stateCode = '30'): Promise<PreparedCartography> {
  const ready = cartographyCache.get(stateCode);
  if (ready) return Promise.resolve(ready);

  const pending = cartographyPromiseCache.get(stateCode);
  if (pending) return pending;

  const topoReq = fetch(`/data/states/${stateCode}/topology.json`).then((res) => {
    if (!res.ok) {
      throw new Error(`Error ${res.status} al cargar cartografía (${stateCode})`);
    }
    return res.json() as Promise<MunicipalTopology>;
  });

  const zonesReq = fetch(`/data/states/${stateCode}/zones-2026.json`)
    .then((res) => (res.ok ? (res.json() as Promise<StaticZonesPayload>) : {}))
    .catch(() => ({} as StaticZonesPayload));

  const promise = Promise.all([topoReq, zonesReq])
    .then(([topo, zones]) => buildPreparedCartography(topo, zones, stateCode))
    .catch((err) => {
      cartographyPromiseCache.delete(stateCode);
      throw err;
    });

  cartographyPromiseCache.set(stateCode, promise);
  return promise;
}
