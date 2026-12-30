import test from 'node:test';
import assert from 'node:assert/strict';
import { resumir } from '../src/api/orfis';
import type { OrfisEjercicio, OrfisObra } from '../src/domain/types';

const ejercicio: OrfisEjercicio = { Id: 14, Ds: '2026' };

function obra(overrides: Partial<OrfisObra> = {}): OrfisObra {
  return {
    Id: 1,
    ProgramaId: 0,
    Programa: 'Programa A',
    Numero: 'O-001',
    Descripcion: 'Obra 1',
    LocalidadId: 0,
    ClaveLocalidad: '',
    MunicipioId: 30123,
    Localidad: 'Panuco',
    Lat: 19.5,
    Lng: -96.9,
    Fondo: 'Fondo A',
    LatLocalidad: 19.5,
    LngLocalidad: -96.9,
    EsObra: true,
    Activo: true,
    MontoTotal: 500000,
    NombreMunicipio: 'Panuco',
    ...overrides,
  };
}

test('resumir cuenta solo obras activas', () => {
  const res = resumir(ejercicio, [obra(), obra({ Activo: false, Id: 2 })]);
  assert.equal(res.registros, 1);
  assert.equal(res.obrasFisicas, 1);
});

test('resumir MontoTotal 0 o undefined no rompe', () => {
  const res = resumir(ejercicio, [
    obra({ MontoTotal: 0, Id: 2 }),
    obra({ MontoTotal: undefined as unknown as number, Id: 3 }),
  ]);
  assert.equal(res.montoTotal, 0);
  assert.equal(res.registros, 2);
});

test('resumir Fondo vacio se agrupa como Sin fondo', () => {
  const res = resumir(ejercicio, [obra({ Fondo: '', Id: 2 })]);
  const fondo = res.porFondo.find((f) => f.fondo === 'Sin fondo');
  assert.ok(fondo);
  assert.equal(fondo.n, 1);
});

test('resumir Programa vacio se agrupa como Sin programa', () => {
  const res = resumir(ejercicio, [obra({ Programa: '', Id: 2 })]);
  const prog = res.porPrograma.find((p) => p.programa === 'Sin programa');
  assert.ok(prog);
  assert.equal(prog.n, 1);
});

test('resumir ordena obras por monto descendente', () => {
  const res = resumir(ejercicio, [
    obra({ MontoTotal: 100, Id: 2 }),
    obra({ MontoTotal: 500, Id: 3 }),
    obra({ MontoTotal: 200, Id: 4 }),
  ]);
  const montos = res.obras.map((o) => o.MontoTotal);
  assert.deepEqual(montos, [500, 200, 100]);
});

test('resumir conGps cuenta solo obras con Lat y Lng truthy', () => {
  const res = resumir(ejercicio, [
    obra({ Lat: 19.5, Lng: -96.9, Id: 2 }),
    obra({ Lat: 0, Lng: -96.9, Id: 3 }),
    obra({ Lat: 19.5, Lng: 0, Id: 4 }),
  ]);
  assert.equal(res.conGps, 1);
});

test('resumir no muta el array de entrada', () => {
  const entradas = [obra({ MontoTotal: 100, Id: 2 }), obra({ MontoTotal: 500, Id: 3 })];
  const antes = JSON.stringify(entradas);
  resumir(ejercicio, entradas);
  assert.equal(JSON.stringify(entradas), antes);
});
