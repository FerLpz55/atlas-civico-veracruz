import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDMS } from '../src/utils/coords';
import { obraLngLat } from '../src/domain/types';

test('formatDMS grados positivos usan hemisferio positivo', () => {
  assert.equal(formatDMS(19.5, 'N', 'S'), '19°30\'00" N');
  assert.equal(formatDMS(-96.9, 'E', 'O'), '96°54\'00" O');
});

test('formatDMS redondea segundos y acarrea a minuto/grado siguiente', () => {
  assert.equal(formatDMS(19.9999, 'N', 'S'), '20°00\'00" N');
  assert.equal(formatDMS(-19.9999, 'N', 'S'), '20°00\'00" S');
  assert.equal(formatDMS(19 + 59.6 / 3600, 'N', 'S'), '19°01\'00" N');
});

test('formatDMS minutos y segundos con dos digitos', () => {
  assert.equal(formatDMS(0, 'N', 'S'), '0°00\'00" N');
});

test('obraLngLat devuelve [Lng, Lat] cuando hay GPS', () => {
  assert.deepEqual(obraLngLat({ Lat: 19.5, Lng: -96.9, LatLocalidad: 0, LngLocalidad: 0 }), [-96.9, 19.5]);
});

test('obraLngLat usa localidad cuando GPS falta', () => {
  assert.deepEqual(obraLngLat({ Lat: 0, Lng: 0, LatLocalidad: 19.0, LngLocalidad: -96.0 }), [-96.0, 19.0]);
});

test('obraLngLat devuelve null sin coordenadas', () => {
  assert.equal(obraLngLat({ Lat: 0, Lng: 0, LatLocalidad: 0, LngLocalidad: 0 }), null);
});
