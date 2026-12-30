import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSearchText,
  matchesMunicipalityQuery,
  filterMunicipalities,
} from '../src/utils/search';
import { MUNICIPALITIES } from '../src/data/regionRewind2026';

test('normalizeSearchText elimina tildes y pasa a minusculas', () => {
  assert.equal(normalizeSearchText('Pánuco'), 'panuco');
  assert.equal(normalizeSearchText('Córdoba'), 'cordoba');
  assert.equal(normalizeSearchText('Pavimentación'), 'pavimentacion');
  assert.equal(normalizeSearchText('  Xalapa  '), 'xalapa');
});

test('matchesMunicipalityQuery encuentra por nombre normalizado', () => {
  const puebla = { id: 'x', inegiCode: '30000', name: 'Pánuco', officialName: 'Pánuco' } as any;
  assert.equal(matchesMunicipalityQuery(puebla, 'panuco'), true);
  assert.equal(matchesMunicipalityQuery(puebla, 'PANUCO'), true);
});

test('matchesMunicipalityQuery encuentra por clave INEGI', () => {
  const panuco = { id: 'panuco', inegiCode: '30123', name: 'Pánuco', officialName: 'Pánuco' } as any;
  assert.equal(matchesMunicipalityQuery(panuco, '30123'), true);
  assert.equal(matchesMunicipalityQuery(panuco, '301'), false);
});

test('matchesMunicipalityQuery devuelve false para consulta vacia', () => {
  const muni = { id: 'x', inegiCode: '30000', name: 'Xalapa', officialName: 'Xalapa' } as any;
  assert.equal(matchesMunicipalityQuery(muni, ''), false);
});

test('filterMunicipalities no muta el array de entrada', () => {
  const original = [{ id: 'a', inegiCode: '30001', name: 'A', officialName: 'A' }] as any;
  const before = JSON.stringify(original);
  filterMunicipalities(original, 'a');
  assert.equal(JSON.stringify(original), before);
});

test('filterMunicipalities consulta vacia devuelve []', () => {
  assert.deepEqual(filterMunicipalities([{ id: 'a', inegiCode: '30001', name: 'A', officialName: 'A' }] as any), []);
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
