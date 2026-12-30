import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSearchText,
  matchesMunicipalityQuery,
  filterMunicipalities,
  type SearchableMunicipality,
} from '../src/utils/search';
import {
  buildMunicipalitiesCatalog,
  type VeracruzMuniRow,
} from '../src/data/veracruzCatalog';

const munisPath = fs.existsSync(path.resolve(process.cwd(), 'frontend/public/data/states/30/munis.json'))
  ? path.resolve(process.cwd(), 'frontend/public/data/states/30/munis.json')
  : path.resolve(process.cwd(), 'public/data/states/30/munis.json');
const MUNICIPALITIES = buildMunicipalitiesCatalog(
  JSON.parse(fs.readFileSync(munisPath, 'utf8')) as VeracruzMuniRow[]
);

function muni(overrides: Partial<SearchableMunicipality> = {}): SearchableMunicipality {
  return {
    inegiCode: '30000',
    name: 'Xalapa',
    officialName: 'Xalapa',
    ...overrides,
  };
}

test('normalizeSearchText elimina tildes y pasa a minusculas', () => {
  assert.equal(normalizeSearchText('Pánuco'), 'panuco');
  assert.equal(normalizeSearchText('Córdoba'), 'cordoba');
  assert.equal(normalizeSearchText('Pavimentación'), 'pavimentacion');
  assert.equal(normalizeSearchText('  Xalapa  '), 'xalapa');
});

test('matchesMunicipalityQuery encuentra por nombre normalizado', () => {
  const sample = muni({ name: 'Pánuco', officialName: 'Pánuco' });
  assert.equal(matchesMunicipalityQuery(sample, 'panuco'), true);
  assert.equal(matchesMunicipalityQuery(sample, 'PANUCO'), true);
});

test('matchesMunicipalityQuery encuentra por clave INEGI', () => {
  const panuco = muni({ inegiCode: '30123', name: 'Pánuco', officialName: 'Pánuco' });
  assert.equal(matchesMunicipalityQuery(panuco, '30123'), true);
  assert.equal(matchesMunicipalityQuery(panuco, '301'), false);
});

test('matchesMunicipalityQuery devuelve false para consulta vacia o solo espacios', () => {
  const sample = muni();
  assert.equal(matchesMunicipalityQuery(sample, ''), false);
  assert.equal(matchesMunicipalityQuery(sample, '   '), false);
});

test('filterMunicipalities no muta el array de entrada', () => {
  const original = [muni({ inegiCode: '30001', name: 'A', officialName: 'A' })];
  const before = JSON.stringify(original);
  filterMunicipalities(original, 'a');
  assert.equal(JSON.stringify(original), before);
});

test('filterMunicipalities consulta vacia o solo espacios devuelve []', () => {
  const original = [muni({ inegiCode: '30001', name: 'A', officialName: 'A' })];
  assert.deepEqual(filterMunicipalities(original), []);
  assert.deepEqual(filterMunicipalities(original, '   '), []);
});

test('filterMunicipalities encuentra Panuco y Cordoba del catalogo real', () => {
  const panuco = filterMunicipalities(MUNICIPALITIES, 'panuco');
  assert.equal(panuco.length, 1);
  assert.equal(panuco[0].id, 'panuco');
  assert.equal(panuco[0].inegiCode, '30123');

  const cordoba = filterMunicipalities(MUNICIPALITIES, 'cordoba');
  assert.equal(cordoba.length, 1);
  assert.equal(cordoba[0].id, 'cordoba');
  assert.equal(cordoba[0].inegiCode, '30044');
});

test('filterMunicipalities encuentra por clave INEGI real 30123', () => {
  const result = filterMunicipalities(MUNICIPALITIES, '30123');
  assert.equal(result.length, 1);
  assert.equal(result[0].name, 'Pánuco');
});
