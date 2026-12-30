import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesOrfisQuery, filterOrfisObras } from '../src/utils/orfis-csv';
import type { OrfisObra } from '../src/domain/types';

function obra(overrides: Partial<OrfisObra> = {}): OrfisObra {
  return {
    Id: 1,
    ProgramaId: 0,
    Programa: 'PAVIMENTACION URBANA',
    Numero: 'O-001',
    Descripcion: 'Pavimentacion de avenida central',
    LocalidadId: 0,
    ClaveLocalidad: '',
    MunicipioId: 30123,
    Localidad: 'Panuco',
    Lat: 19.5,
    Lng: -96.9,
    Fondo: 'FORTAMUNDF',
    LatLocalidad: 19.5,
    LngLocalidad: -96.9,
    EsObra: true,
    Activo: true,
    MontoTotal: 500000,
    NombreMunicipio: 'Panuco',
    ...overrides,
  };
}

test('matchesOrfisQuery encuentra por Descripcion sin tilde', () => {
  const o = obra({ Descripcion: 'Pavimentación de avenida central' });
  assert.equal(matchesOrfisQuery(o, 'pavimentacion'), true);
  assert.equal(matchesOrfisQuery(o, 'PAVIMENTACION'), true);
});

test('matchesOrfisQuery encuentra por Programa sin tilde', () => {
  const o = obra({ Programa: 'AGUA POTABLE' });
  assert.equal(matchesOrfisQuery(o, 'agua potable'), true);
});

test('matchesOrfisQuery encuentra por Fondo sin tilde', () => {
  const o = obra({ Fondo: 'FORTAMUNDF' });
  assert.equal(matchesOrfisQuery(o, 'fortamundf'), true);
});

test('matchesOrfisQuery encuentra por Localidad sin tilde', () => {
  const o = obra({ Localidad: 'Pánuco' });
  assert.equal(matchesOrfisQuery(o, 'panuco'), true);
});

test('matchesOrfisQuery devuelve false cuando no coincide en ningun campo', () => {
  const o = obra({ Descripcion: 'Otra cosa', Programa: 'Otro', Fondo: 'Otro', Localidad: 'Otro' });
  assert.equal(matchesOrfisQuery(o, 'xyz999'), false);
});

test('matchesOrfisQuery consulta vacia o solo espacios devuelve true', () => {
  const o = obra();
  assert.equal(matchesOrfisQuery(o, ''), true);
  assert.equal(matchesOrfisQuery(o, '   '), true);
});

test('filterOrfisObras no muta el array de entrada', () => {
  const obras = [obra(), obra({ Id: 2 })];
  const before = JSON.stringify(obras);
  filterOrfisObras(obras, 'pavimentacion');
  assert.equal(JSON.stringify(obras), before);
});

test('filterOrfisObras consulta vacia o solo espacios devuelve todas las obras', () => {
  const obras = [obra(), obra({ Id: 2 })];
  assert.equal(filterOrfisObras(obras, '').length, 2);
  assert.equal(filterOrfisObras(obras, '   ').length, 2);
});

test('filterOrfisObras limita coincidencias', () => {
  const obras = [obra(), obra({ Id: 2, Descripcion: 'Pavimentacion calle 2' })];
  const result = filterOrfisObras(obras, 'pavimentacion');
  assert.equal(result.length, 2);
});
