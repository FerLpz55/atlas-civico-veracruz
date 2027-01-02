import fs from 'node:fs/promises';
import path from 'node:path';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';

const ROOT = process.cwd();
const OUT_STATE_TOPO = path.join(ROOT, 'frontend', 'public', 'data', 'states', '30', 'topology.json');
const OUT_STATE_VER = path.join(ROOT, 'frontend', 'public', 'data', 'states', '30', 'munis.json');

// Map existing 6 core corridor slugs so all curated zones/events/links stay 100% compatible
const CORE_SLUG_BY_INEGI = {
  '30030': 'ciudad-mendoza',
  '30115': 'nogales',
  '30074': 'huiloapan',
  '30138': 'rio-blanco',
  '30118': 'orizaba',
  '30085': 'ixtaczoquitlan',
};

const ALTAS_MONTANAS_INEGI = new Set([
  '30006','30014','30019','30020','30021','30022','30030','30062','30041','30044',
  '30047','30053','30068','30074','30080','30081','30085','30127','30137','30098',
  '30099','30101','30110','30113','30115','30117','30118','30125','30135','30138',
  '30140','30147','30159','30162','30168','30171','30173','30185','30186','30188',
  '30195','30196','30201',
]);

const slugify = (str) =>
  String(str ?? '')
    .normalize('NFD')
    // biome-ignore lint/suspicious/noMisleadingCharacterClass: explicit \u escapes for the Combining Diacritical Marks block, stripped after NFD.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    // biome-ignore lint/suspicious/noMisleadingCharacterClass: explicit \u escapes for the Combining Diacritical Marks block, stripped after NFD.
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();

console.log('1) Fetching all 212 Veracruz municipalities from ORFIS SIMVERP...');
const orfisEntes = await fetch(
  'https://sistemas.orfis.gob.mx/SIMVERP/api/Municipios/ObtenerMunicipios?t=1'
).then((r) => r.json());
const orfisByAgem = new Map();
const orfisByName = new Map();
for (const e of orfisEntes) {
  if (e.Agem) orfisByAgem.set(`30${String(e.Agem).padStart(3, '0')}`, e);
  orfisByName.set(norm(e.Ds), e);
}
console.log('ORFIS entes loaded:', orfisEntes.length);

console.log('2) Fetching official INEGI AGEM_30.geojson (212 Veracruz municipalities)...');
const res = await fetch(
  'https://raw.githubusercontent.com/MacWilliXD/INEGI-geojson/main/geojson_descargas/AGEM_30.geojson',
  { headers: { 'User-Agent': 'node' } }
);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const geo = await res.json();
console.log('INEGI features loaded:', geo.features?.length);

const features = [];
const munis = [];

for (const f of geo.features || []) {
  const p = f.properties || {};
  const inegi = String(p.cvegeo || (`30${String(p.cve_agem || '').padStart(3, '0')}`));
  const officialName = String(p.nom_agem || '').trim();
  const id = CORE_SLUG_BY_INEGI[inegi] || slugify(officialName);
  const orfis = orfisByAgem.get(inegi) || orfisByName.get(norm(officialName));
  if (!orfis) {
    console.warn('No ORFIS match for:', inegi, officialName);
  }

  let geom = f.geometry;
  if (geom.type === 'MultiPolygon') {
    let best = geom.coordinates[0];
    let bestLen = 0;
    for (const poly of geom.coordinates) {
      const len = poly[0]?.length || 0;
      if (len > bestLen) {
        bestLen = len;
        best = poly;
      }
    }
    geom = { type: 'Polygon', coordinates: best };
  }

  // Fallback centroid from outer ring if ORFIS coords missing
  let lat = Number(orfis?.Lat || 0);
  let lng = Number(orfis?.Lng || 0);
  if (!lat || !lng) {
    const ring = geom.coordinates[0];
    lat = ring.reduce((s, pt) => s + pt[1], 0) / ring.length;
    lng = ring.reduce((s, pt) => s + pt[0], 0) / ring.length;
  }

  // Rough Veracruz geographic zone classification by lat/lng (transparent, deterministic)
  const region = ALTAS_MONTANAS_INEGI.has(inegi)
    ? 'Altas Montañas'
    : lat >= 21.1
      ? 'Huasteca'
      : lat >= 20.15
        ? 'Totonaca'
        : lat >= 19.65 && lng >= -97.0
          ? 'Nautla'
          : lat >= 19.2 && lng < -96.65
            ? 'Capital'
            : lat >= 18.75 && lng >= -96.65
              ? 'Sotavento'
              : lat >= 18.2 && lng >= -95.45 && lng <= -94.95
                ? 'Los Tuxtlas'
                : lng >= -95.1
                  ? 'Olmeca'
                  : 'Papaloapan';

  features.push({
    type: 'Feature',
    properties: { id },
    geometry: geom,
  });

  munis.push({
    id,
    inegiCode: inegi,
    orfisId: Number(orfis?.Id || 0),
    name: officialName,
    officialName,
    tier: CORE_SLUG_BY_INEGI[inegi] ? 'core' : 'extended',
    region,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    population2020: Number(p.pob || 0),
    housing2020: Number(p.viv || 0),
  });
}

munis.sort((a, b) => a.officialName.localeCompare(b.officialName, 'es'));

// Shared-arc TopoJSON simplified cleanly for snappy 60 FPS WebGL rendering across 212 polygons
let topo = topology({ municipalities: { type: 'FeatureCollection', features } }, 1e5);
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.06));

const topoStr = JSON.stringify(topo);
const munisStr = JSON.stringify(munis, null, 2);
await fs.mkdir(path.dirname(OUT_STATE_TOPO), { recursive: true });
await fs.writeFile(OUT_STATE_TOPO, topoStr, 'utf8');
await fs.writeFile(OUT_STATE_VER, munisStr, 'utf8');

const totalPop = munis.reduce((s, m) => s + m.population2020, 0);
const matchedOrfis = munis.filter((m) => m.orfisId > 0).length;
console.log(`DONE: ${munis.length} municipalities (${matchedOrfis} matched ORFIS IDs)`);
console.log(`Total Veracruz population (INEGI 2020): ${totalPop.toLocaleString('es-MX')}`);
console.log(`Wrote ${OUT_STATE_TOPO} (${Math.round(topoStr.length / 1024)} KB)`);
