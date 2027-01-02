import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAPPED_ZONES_2026,
  SOURCES_CATALOG,
  buildMunicipalitiesCatalog,
  type VeracruzMuniRow,
} from '../src/data/veracruzCatalog';

function dataPath(file: string): string {
  const fromRoot = path.resolve(process.cwd(), 'frontend/public/data/states/30', file);
  return fs.existsSync(fromRoot)
    ? fromRoot
    : path.resolve(process.cwd(), 'public/data/states/30', file);
}

// Press coverage is not an official source: it must never back a figure or a zone.
const PRESS_SOURCE_RE = /^prensa_|periodico|diario/i;

test('ninguna fuente del catálogo es prensa', () => {
  for (const id of Object.keys(SOURCES_CATALOG)) {
    assert.doesNotMatch(id, PRESS_SOURCE_RE, `fuente de prensa en el catálogo: ${id}`);
  }
});

test('cada zona cita solo fuentes existentes y al menos una', () => {
  for (const zone of MAPPED_ZONES_2026) {
    assert.ok(zone.sourceIds.length > 0, `${zone.id} no cita fuentes`);
    for (const id of zone.sourceIds) {
      assert.ok(SOURCES_CATALOG[id], `${zone.id} cita una fuente inexistente: ${id}`);
    }
  }
});

test('zonas del catálogo y geometrías de zones-2026.json coinciden 1:1', () => {
  const payload = JSON.parse(fs.readFileSync(dataPath('zones-2026.json'), 'utf8')) as {
    zones: Record<string, unknown>;
  };
  const geomIds = Object.keys(payload.zones).sort();
  const zoneIds = MAPPED_ZONES_2026.map((z) => z.id).sort();
  assert.deepEqual(geomIds, zoneIds);
});

test('el catálogo municipal sale íntegro de munis.json y solo cita fuentes existentes', () => {
  const rows = JSON.parse(fs.readFileSync(dataPath('munis.json'), 'utf8')) as VeracruzMuniRow[];
  const catalog = buildMunicipalitiesCatalog(rows);
  assert.equal(catalog.length, 212);
  assert.equal(new Set(catalog.map((m) => m.inegiCode)).size, 212);
  for (const muni of catalog) {
    for (const id of muni.sourceIds) {
      assert.ok(SOURCES_CATALOG[id], `${muni.id} cita una fuente inexistente: ${id}`);
    }
  }
});
