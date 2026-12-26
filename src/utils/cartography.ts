import * as turf from '@turf/turf';
import { feature as topoFeature, mesh as topoMesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import municipalTopoJson from '../data/municipalTopology.json';
import {
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  REGIONAL_UNION_RING,
  TELEFERICO_LINE,
  THEME_META,
} from '../data/regionRewind2026';

const topologyData = municipalTopoJson as unknown as Topology<{
  municipalities: GeometryCollection<{ id: string }>;
}>;

function densifyCoords(ring: number[][], maxKm = 0.07): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i];
    const b = ring[i + 1];
    out.push(a);
    const d = turf.distance(a, b, { units: 'kilometers' });
    if (d > maxKm) {
      const steps = Math.ceil(d / maxKm);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  out.push(out[0]);
  return out;
}

function getChoroplethColor(povertyPct: number): string {
  if (povertyPct < 38) return '#fef0d9';
  if (povertyPct < 48) return '#fdcc8a';
  if (povertyPct < 58) return '#fc8d59';
  if (povertyPct < 65) return '#e34a33';
  return '#b30000';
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

let cachedCartography: PreparedCartography | null = null;

export function getPreparedCartography(): PreparedCartography {
  if (cachedCartography) return cachedCartography;

  const rawFC = topoFeature(topologyData, topologyData.objects.municipalities);
  const muniById = new Map(MUNICIPALITIES.map((m) => [m.id, m]));
  const muniBboxes: Record<string, [number, number, number, number]> = {};

  // 1. Densified exact municipal polygons for smooth 3D DEM draping & 2D fills
  const muniFeatures: Array<GeoJSON.Feature<GeoJSON.Polygon>> = [];
  const muniLabels: Array<GeoJSON.Feature<GeoJSON.Point>> = [];

  for (const feat of rawFC.features) {
    const id = String(feat.properties?.id ?? '');
    const rec = muniById.get(id);
    if (!rec || feat.geometry.type !== 'Polygon') continue;

    const densifiedRings = feat.geometry.coordinates.map((r) => densifyCoords(r, 0.075));
    const polyFeat = turf.polygon(densifiedRings, {
      id: rec.id,
      inegiCode: rec.inegiCode,
      name: rec.name,
      officialName: rec.officialName,
      population: rec.population2020,
      budget2026Mxn: rec.budget2026Mxn,
      povertyPct: rec.povertyPct,
      altitudeM: rec.altitudeM,
      choroplethColor: getChoroplethColor(rec.povertyPct),
      areaHa: Math.round(turf.area(feat) / 10000),
    });

    muniFeatures.push(polyFeat);
    const bb = turf.bbox(polyFeat) as [number, number, number, number];
    muniBboxes[rec.id] = bb;

    // Place municipality label cleanly on urban seat (verified inside polygon via Turf, fallback to pointOnFeature)
    const seatPt = turf.point([rec.lng, rec.lat]);
    const labelPt = turf.booleanPointInPolygon(seatPt, polyFeat)
      ? seatPt
      : turf.pointOnFeature(polyFeat);

    muniLabels.push(
      turf.point(labelPt.geometry.coordinates, {
        id: rec.id,
        name: rec.name,
        officialName: rec.officialName,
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

  // 3. Exact outside silhouette mask computed from Turf union ring
  const worldOuter: Array<[number, number]> = [
    [-102.0, 15.0],
    [-92.0, 15.0],
    [-92.0, 23.0],
    [-102.0, 23.0],
    [-102.0, 15.0],
  ];
  const outsideSilhouetteMask: GeoJSON.Feature<GeoJSON.Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [worldOuter, [...REGIONAL_UNION_RING].reverse()],
    },
  };

  // 4. Exact OSM / Turf 2026 Mapped Zones + guaranteed interior label anchors + exact bboxes
  const zoneBboxes: Record<string, [number, number, number, number]> = {};
  const zoneLabels: Array<GeoJSON.Feature<GeoJSON.Point>> = [];
  const zoneFeatures: Array<GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>> =
    MAPPED_ZONES_2026.map((z) => {
      const feat = turf.feature(z.geometry, {
        id: z.id,
        name: z.name,
        municipalityId: z.municipalityId,
        municipalityName: z.municipalityName,
        themeLabel: THEME_META[z.theme].label,
        color: THEME_META[z.theme].color,
        status2026: z.status2026,
        keyFigure: z.keyFigure,
        areaHa: Number((turf.area(z.geometry) / 10000).toFixed(1)),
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
      return feat;
    });

  const regionBbox = turf.bbox(municipalPolygons) as [number, number, number, number];

  cachedCartography = {
    municipalPolygons,
    internalBordersMesh,
    externalBorderMesh,
    outsideSilhouetteMask,
    municipalLabelPoints: turf.featureCollection(muniLabels),
    zonePolygons: turf.featureCollection(zoneFeatures),
    zoneLabelPoints: turf.featureCollection(zoneLabels),
    telefericoFeature: turf.lineString(TELEFERICO_LINE, {
      name: 'Teleférico de Orizaba',
    }),
    regionBbox,
    muniBboxes,
    zoneBboxes,
  };

  return cachedCartography;
}
