import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://sistemas.orfis.gob.mx/SIMVERP/api/';
const DETAIL_BASE = 'https://sistemas.orfis.gob.mx/SIMVERP/Obra/Detalles/';
// 6 Altas Montañas corridor + major Veracruz cities (Xalapa, Veracruz, Coatzacoalcos,
// Poza Rica, Córdoba, Boca del Río, Tuxpan, Minatitlán, Papantla, San Andrés Tuxtla, Martínez)
const ENTE_IDS = [29, 123, 75, 143, 126, 86, 92, 200, 41, 138, 46, 30, 196, 114, 131, 148, 108];
const EJERCICIO_ID = 14; // 2026

function decodeHtmlEntities(str) {
  return str
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function parsePhotos(html) {
  const photos = [];
  const itemRegex =
    /<div class="item[^"]*">\s*<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>[\s\S]*?<p class="small">([^<]*)<\/p>/gi;
  let match;
  while ((match = itemRegex.exec(html)) !== null) {
    const url = match[1]?.trim();
    if (url && url.startsWith('https://sim.orfis.gob.mx/')) {
      photos.push({
        url,
        caption: decodeHtmlEntities(match[2] || ''),
        month: decodeHtmlEntities(match[3] || ''),
      });
    }
  }
  return photos;
}

async function fetchWithPool(ids, concurrency = 8) {
  const result = {};
  let index = 0;
  let fetched = 0;

  async function worker() {
    while (index < ids.length) {
      const id = ids[index++];
      try {
        const r = await fetch(`${DETAIL_BASE}${id}`, { signal: AbortSignal.timeout(9000) });
        if (r.ok) {
          const html = await r.text();
          const photos = parsePhotos(html);
          if (photos.length > 0) {
            result[String(id)] = photos;
          }
        }
      } catch {
        // Skip failed obra gracefully
      }
      fetched++;
      if (fetched % 40 === 0 || fetched === ids.length) {
        console.log(`Progress: ${fetched}/${ids.length} obras checked (${Object.keys(result).length} with photos)`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return result;
}

const workIds = [];
for (const enteId of ENTE_IDS) {
  const res = await fetch(`${API_BASE}Obras/ObtenerObras?m=${enteId}&e=${EJERCICIO_ID}`);
  if (!res.ok) continue;
  const obras = await res.json();
  for (const o of obras) {
    if (o.Activo && o.EsObra) {
      workIds.push(o.Id);
    }
  }
}

console.log(`Fetching field photos for ${workIds.length} active 2026 physical works...`);
const photoMap = await fetchWithPool(workIds, 10);

const outDir = path.resolve('frontend/public/data/states/30');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'photos-2026.json');
fs.writeFileSync(outFile, JSON.stringify(photoMap));

const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Saved ${Object.keys(photoMap).length} works with photos -> ${outFile} (${sizeKb} KB)`);
