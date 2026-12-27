import fs from 'node:fs/promises';
import path from 'node:path';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';

const ROOT = process.cwd();
const OUT_TOPO = path.join(ROOT, 'src', 'data', 'municipalTopology.json');
const OUT_EXTRA = path.join(ROOT, 'src', 'data', 'altasMontanasExtra.json');

// Exact 43 Altas Montañas municipalities verified against ORFIS SIMVERP (ObtenerMunicipios?t=1)
const MUNIS = [
  { id: 'acultzingo', orfisId: 6, inegi: '30006', name: 'Acultzingo', officialName: 'Acultzingo', subregion: 'Cumbres', lat: 18.71878, lng: -97.30254 },
  { id: 'amatlan-de-los-reyes', orfisId: 14, inegi: '30014', name: 'Amatlán de los Reyes', officialName: 'Amatlán de los Reyes', subregion: 'Córdoba', lat: 18.84435, lng: -96.91549 },
  { id: 'astacinga', orfisId: 18, inegi: '30019', name: 'Astacinga', officialName: 'Astacinga', subregion: 'Zongolica', lat: 18.56672, lng: -97.10162 },
  { id: 'atlahuilco', orfisId: 19, inegi: '30020', name: 'Atlahuilco', officialName: 'Atlahuilco', subregion: 'Zongolica', lat: 18.69706, lng: -97.09078 },
  { id: 'atoyac', orfisId: 20, inegi: '30021', name: 'Atoyac', officialName: 'Atoyac', subregion: 'Córdoba', lat: 18.91605, lng: -96.77862 },
  { id: 'atzacan', orfisId: 21, inegi: '30022', name: 'Atzacan', officialName: 'Atzacan', subregion: 'Orizaba', lat: 18.907, lng: -97.08373 },
  { id: 'ciudad-mendoza', orfisId: 29, inegi: '30030', name: 'Ciudad Mendoza', officialName: 'Camerino Z. Mendoza', subregion: 'Orizaba', lat: 18.80399, lng: -97.18096 },
  { id: 'chocaman', orfisId: 62, inegi: '30062', name: 'Chocamán', officialName: 'Chocamán', subregion: 'Córdoba', lat: 19.01165, lng: -97.03319 },
  { id: 'coetzala', orfisId: 42, inegi: '30041', name: 'Coetzala', officialName: 'Coetzala', subregion: 'Córdoba', lat: 18.78631, lng: -96.91788 },
  { id: 'cordoba', orfisId: 45, inegi: '30044', name: 'Córdoba', officialName: 'Córdoba', subregion: 'Córdoba', lat: 18.89401, lng: -96.9354 },
  { id: 'coscomatepec', orfisId: 48, inegi: '30047', name: 'Coscomatepec', officialName: 'Coscomatepec', subregion: 'Córdoba', lat: 19.07296, lng: -97.04756 },
  { id: 'cuitlahuac', orfisId: 54, inegi: '30053', name: 'Cuitláhuac', officialName: 'Cuitláhuac', subregion: 'Córdoba', lat: 18.81434, lng: -96.72211 },
  { id: 'fortin', orfisId: 69, inegi: '30068', name: 'Fortín', officialName: 'Fortín', subregion: 'Córdoba', lat: 18.89907, lng: -96.99813 },
  { id: 'huiloapan', orfisId: 75, inegi: '30074', name: 'Huiloapan', officialName: 'Huiloapan de Cuauhtémoc', subregion: 'Orizaba', lat: 18.81686, lng: -97.15224 },
  { id: 'ixhuatlan-del-cafe', orfisId: 82, inegi: '30080', name: 'Ixhuatlán del Café', officialName: 'Ixhuatlán del Café', subregion: 'Córdoba', lat: 19.05191, lng: -96.98486 },
  { id: 'ixhuatlancillo', orfisId: 84, inegi: '30081', name: 'Ixhuatlancillo', officialName: 'Ixhuatlancillo', subregion: 'Orizaba', lat: 18.89565, lng: -97.14909 },
  { id: 'ixtaczoquitlan', orfisId: 86, inegi: '30085', name: 'Ixtaczoquitlán', officialName: 'Ixtaczoquitlán', subregion: 'Orizaba', lat: 18.85113, lng: -97.06298 },
  { id: 'la-perla', orfisId: 98, inegi: '30127', name: 'La Perla', officialName: 'La Perla', subregion: 'Orizaba', lat: 18.93086, lng: -97.13303 },
  { id: 'los-reyes', orfisId: 104, inegi: '30137', name: 'Los Reyes', officialName: 'Los Reyes', subregion: 'Zongolica', lat: 18.67109, lng: -97.04385 },
  { id: 'magdalena', orfisId: 105, inegi: '30098', name: 'Magdalena', officialName: 'Magdalena', subregion: 'Zongolica', lat: 18.75929, lng: -97.04755 },
  { id: 'maltrata', orfisId: 106, inegi: '30099', name: 'Maltrata', officialName: 'Maltrata', subregion: 'Cumbres', lat: 18.81047, lng: -97.27792 },
  { id: 'mariano-escobedo', orfisId: 108, inegi: '30101', name: 'Mariano Escobedo', officialName: 'Mariano Escobedo', subregion: 'Orizaba', lat: 18.91506, lng: -97.13096 },
  { id: 'mixtla-de-altamirano', orfisId: 116, inegi: '30110', name: 'Mixtla de Altamirano', officialName: 'Mixtla de Altamirano', subregion: 'Zongolica', lat: 18.59333, lng: -96.99435 },
  { id: 'naranjal', orfisId: 120, inegi: '30113', name: 'Naranjal', officialName: 'Naranjal', subregion: 'Córdoba', lat: 18.8129, lng: -96.963 },
  { id: 'nogales', orfisId: 123, inegi: '30115', name: 'Nogales', officialName: 'Nogales', subregion: 'Orizaba', lat: 18.82233, lng: -97.16232 },
  { id: 'omealca', orfisId: 125, inegi: '30117', name: 'Omealca', officialName: 'Omealca', subregion: 'Córdoba', lat: 18.74731, lng: -96.78569 },
  { id: 'orizaba', orfisId: 126, inegi: '30118', name: 'Orizaba', officialName: 'Orizaba', subregion: 'Orizaba', lat: 18.84756, lng: -97.10816 },
  { id: 'paso-del-macho', orfisId: 134, inegi: '30125', name: 'Paso del Macho', officialName: 'Paso del Macho', subregion: 'Córdoba', lat: 18.97027, lng: -96.72298 },
  { id: 'rafael-delgado', orfisId: 141, inegi: '30135', name: 'Rafael Delgado', officialName: 'Rafael Delgado', subregion: 'Orizaba', lat: 18.81077, lng: -97.07316 },
  { id: 'rio-blanco', orfisId: 143, inegi: '30138', name: 'Río Blanco', officialName: 'Río Blanco', subregion: 'Orizaba', lat: 18.83386, lng: -97.15342 },
  { id: 'san-andres-tenejapan', orfisId: 145, inegi: '30140', name: 'San Andrés Tenejapan', officialName: 'San Andrés Tenejapan', subregion: 'Orizaba', lat: 18.78986, lng: -97.09365 },
  { id: 'soledad-atzompa', orfisId: 154, inegi: '30147', name: 'Soledad Atzompa', officialName: 'Soledad Atzompa', subregion: 'Zongolica', lat: 18.75544, lng: -97.15183 },
  { id: 'tehuipango', orfisId: 166, inegi: '30159', name: 'Tehuipango', officialName: 'Tehuipango', subregion: 'Zongolica', lat: 18.51803, lng: -97.05589 },
  { id: 'tenampa', orfisId: 168, inegi: '30162', name: 'Tenampa', officialName: 'Tenampa', subregion: 'Córdoba', lat: 19.25187, lng: -96.88332 },
  { id: 'tequila', orfisId: 174, inegi: '30168', name: 'Tequila', officialName: 'Tequila', subregion: 'Zongolica', lat: 18.72695, lng: -97.07171 },
  { id: 'texhuacan', orfisId: 176, inegi: '30171', name: 'Texhuacan', officialName: 'Texhuacan', subregion: 'Zongolica', lat: 18.6205, lng: -97.03909 },
  { id: 'tezonapa', orfisId: 178, inegi: '30173', name: 'Tezonapa', officialName: 'Tezonapa', subregion: 'Córdoba', lat: 18.60206, lng: -96.68247 },
  { id: 'tlilapan', orfisId: 191, inegi: '30185', name: 'Tlilapan', officialName: 'Tlilapan', subregion: 'Orizaba', lat: 18.80575, lng: -97.09905 },
  { id: 'tomatlan', orfisId: 192, inegi: '30186', name: 'Tomatlán', officialName: 'Tomatlán', subregion: 'Córdoba', lat: 19.03118, lng: -97.01007 },
  { id: 'totutla', orfisId: 194, inegi: '30188', name: 'Totutla', officialName: 'Totutla', subregion: 'Córdoba', lat: 19.21124, lng: -96.96149 },
  { id: 'xoxocotla', orfisId: 205, inegi: '30195', name: 'Xoxocotla', officialName: 'Xoxocotla', subregion: 'Zongolica', lat: 18.64803, lng: -97.15172 },
  { id: 'yanga', orfisId: 206, inegi: '30196', name: 'Yanga', officialName: 'Yanga', subregion: 'Córdoba', lat: 18.83385, lng: -96.79877 },
  { id: 'zongolica', orfisId: 211, inegi: '30201', name: 'Zongolica', officialName: 'Zongolica', subregion: 'Zongolica', lat: 18.66639, lng: -96.99826 },
];

const SRC_URL =
  'https://raw.githubusercontent.com/MacWilliXD/INEGI-geojson/main/geojson_descargas/AGEM_30.geojson';

console.log('Downloading official INEGI AGEM_30.geojson...');
const res = await fetch(SRC_URL, { headers: { 'User-Agent': 'node' } });
if (!res.ok) throw new Error(`HTTP ${res.status} downloading AGEM_30.geojson`);
const geo = await res.json();
console.log('Loaded features:', geo.features?.length);
console.log('Sample props:', geo.features?.[0]?.properties);

const byCve = new Map();
for (const f of geo.features || []) {
  const p = f.properties || {};
  const cve = String(p.cvegeo || p.CVEGEO || ('30' + String(p.cve_agem || p.CVE_MUN || '').padStart(3, '0')));
  byCve.set(cve, f);
}

const features = [];
const missing = [];
const enriched = [];
for (const m of MUNIS) {
  const f = byCve.get(m.inegi);
  if (!f) {
    missing.push(m.inegi + ' ' + m.officialName);
    continue;
  }
  const p = f.properties || {};
  enriched.push({
    ...m,
    population2020: Number(p.pob || 0),
    housing2020: Number(p.viv || 0),
  });
  let geom = f.geometry;
  if (geom.type === 'MultiPolygon') {
    // Keep the largest polygon ring so Polygon consumers stay clean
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
  features.push({
    type: 'Feature',
    properties: { id: m.id },
    geometry: geom,
  });
}

console.log(`Matched ${features.length}/${MUNIS.length} INEGI polygons. Missing:`, missing);

// Build shared-arc TopoJSON and simplify cleanly for fast WebGL rendering
let topo = topology({ municipalities: { type: 'FeatureCollection', features } }, 1e5);
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.22));

const outStr = JSON.stringify(topo);
await fs.writeFile(OUT_TOPO, outStr, 'utf8');
await fs.writeFile(OUT_EXTRA, JSON.stringify(enriched, null, 2), 'utf8');
console.log(`Wrote ${OUT_TOPO} (${Math.round(outStr.length / 1024)} KB)`);
console.log(`Total 43-municipality population (INEGI 2020): ${enriched.reduce((s, x) => s + x.population2020, 0).toLocaleString('es-MX')}`);
