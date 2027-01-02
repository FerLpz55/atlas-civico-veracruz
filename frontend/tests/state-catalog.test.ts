import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOURCES_CATALOG,
  buildStateCatalog,
  loadStateCatalog,
  type StaticZonesPayload,
  type VeracruzMuniRow,
} from '../src/data/veracruzCatalog';

// Scenarios from openspec/specs/state-catalog/spec.md.

function dataPath(file: string): string {
  const fromRoot = path.resolve(process.cwd(), 'frontend/public/data/states/30', file);
  return fs.existsSync(fromRoot)
    ? fromRoot
    : path.resolve(process.cwd(), 'public/data/states/30', file);
}

const rows = JSON.parse(fs.readFileSync(dataPath('munis.json'), 'utf8')) as VeracruzMuniRow[];
const zonesPayload = JSON.parse(
  fs.readFileSync(dataPath('zones-2026.json'), 'utf8')
) as StaticZonesPayload;
const catalog = buildStateCatalog(rows, zonesPayload);

test('se construyen los 212 municipios con claves INEGI únicas', () => {
  assert.equal(catalog.municipalities.length, 212);
  assert.equal(new Set(catalog.municipalities.map((m) => m.inegiCode)).size, 212);
});

test('la población total coincide con el Censo 2020', () => {
  assert.equal(catalog.totalPopulation, 8062579);
});

test('intentar agregar un municipio falla', () => {
  const list = catalog.municipalities as unknown as unknown[];
  assert.throws(() => list.push({}));
  assert.equal(catalog.municipalities.length, 212);
});

test('byId y zonesById resuelven cada registro', () => {
  assert.equal(catalog.byId.size, catalog.municipalities.length);
  for (const m of catalog.municipalities) assert.equal(catalog.byId.get(m.id), m);
  assert.equal(catalog.zonesById.size, catalog.zones.length);
  for (const z of catalog.zones) assert.equal(catalog.zonesById.get(z.id), z);
});

test('cada zona trae geometría válida', () => {
  assert.ok(catalog.zones.length > 0);
  for (const z of catalog.zones) {
    assert.ok(['Polygon', 'MultiPolygon'].includes(z.geometry?.type), `${z.id} sin geometría`);
    assert.ok(z.geometry.coordinates.length > 0, `${z.id} sin coordenadas`);
  }
});

test('los ids de zona son únicos', () => {
  assert.equal(new Set(catalog.zones.map((z) => z.id)).size, catalog.zones.length);
});

test('el municipio de cada zona existe', () => {
  for (const z of catalog.zones) {
    assert.ok(catalog.byId.has(z.municipalityId), `${z.id}: ${z.municipalityId} no existe`);
  }
});

test('ninguna fuente del catálogo es prensa', () => {
  for (const id of Object.keys(SOURCES_CATALOG)) assert.doesNotMatch(id, /^prensa_/);
});

test('cada zona cita al menos una fuente existente', () => {
  for (const z of catalog.zones) {
    assert.ok(z.sourceIds.length > 0, `${z.id} no cita fuentes`);
    for (const id of z.sourceIds) assert.ok(SOURCES_CATALOG[id], `${z.id}: ${id} no existe`);
  }
});

function mockFetch(failFirst: boolean) {
  const calls: string[] = [];
  let failed = false;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (failFirst && !failed) {
      failed = true;
      return new Response('error', { status: 503 });
    }
    return new Response(fs.readFileSync(dataPath(path.basename(url)), 'utf8'), { status: 200 });
  }) as typeof fetch;
  return calls;
}

test('dos cargas simultáneas comparten una descarga', async () => {
  const realFetch = globalThis.fetch;
  try {
    const calls = mockFetch(false);
    const [a, b] = await Promise.all([loadStateCatalog('30'), loadStateCatalog('30')]);
    assert.equal(a, b);
    assert.equal(calls.filter((u) => u.endsWith('/munis.json')).length, 1);
    assert.equal(calls.filter((u) => u.endsWith('/zones-2026.json')).length, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('un fallo permite reintentar', async () => {
  const realFetch = globalThis.fetch;
  try {
    // A state code not used above, so the promise cache starts empty.
    const calls = mockFetch(true);
    await assert.rejects(loadStateCatalog('30-retry'));
    const loaded = await loadStateCatalog('30-retry');
    assert.equal(loaded.municipalities.length, 212);
    assert.equal(calls.filter((u) => u.endsWith('/munis.json')).length, 2);
  } finally {
    globalThis.fetch = realFetch;
  }
});
