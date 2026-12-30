import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeCsvCell,
  buildOrfisCsv,
  buildOrfisCsvWithBom,
} from '../src/utils/orfis-csv';
import type { OrfisObra } from '../src/domain/types';

function obra(overrides: Partial<OrfisObra> = {}): OrfisObra {
  return {
    Id: 1,
    ProgramaId: 0,
    Programa: 'PAVIMENTACION',
    Numero: 'O-001',
    Descripcion: 'Pavimentacion de avenida',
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

const getWorkUrl = (id: number) => `https://sistemas.orfis.gob.mx/SIMVERP/Obra/Detalles/${id}`;

test('sanitizeCsvCell neutraliza formula que empieza con =', () => {
  assert.equal(sanitizeCsvCell('=CMD|\' /C calc\'!A0'), `"'=CMD|' /C calc'!A0"`);
});

test('sanitizeCsvCell neutraliza formula que empieza con +', () => {
  assert.equal(sanitizeCsvCell('+1+1'), `"'+1+1"`);
});

test('sanitizeCsvCell neutraliza formula que empieza con -', () => {
  assert.equal(sanitizeCsvCell('-2+3'), `"'-2+3"`);
});

test('sanitizeCsvCell neutraliza formula que empieza con @', () => {
  assert.equal(sanitizeCsvCell('@SUM(A1:A2)'), `"'@SUM(A1:A2)"`);
});

test('sanitizeCsvCell escapa comillas dobles duplicandolas', () => {
  assert.equal(sanitizeCsvCell('He said "hello"'), `"He said ""hello"""`);
});

test('sanitizeCsvCell texto normal queda entre comillas', () => {
  assert.equal(sanitizeCsvCell('texto normal'), `"texto normal"`);
});

test('buildOrfisCsv cabecera exacta de 11 columnas', () => {
  const csv = buildOrfisCsv([obra()], '2026', getWorkUrl);
  const lineas = csv.split('\n');
  assert.equal(
    lineas[0],
    '"Numero","Fondo","Programa","Localidad","Tipo","MontoTotal","Lat","Lng","Descripcion","FichaORFIS"'
  );
  assert.equal(lineas.length, 2);
});

test('buildOrfisCsvWithBom comienza con BOM', () => {
  const csv = buildOrfisCsvWithBom([obra()], '2026', getWorkUrl);
  assert.equal(csv.charCodeAt(0), 0xfeff);
});

test('CSV mapea EsObra verdadero a Obra fisica', () => {
  const csv = buildOrfisCsv([obra()], '2026', getWorkUrl);
  assert.ok(csv.includes('Obra fisica'));
});

test('CSV mapea EsObra falso a Accion/Servicio', () => {
  const csv = buildOrfisCsv([obra({ EsObra: false })], '2026', getWorkUrl);
  assert.ok(csv.includes('Accion/Servicio'));
});

test('CSV Lat y Lng cero se exportan como cadena vacia', () => {
  const csv = buildOrfisCsv([obra({ Lat: 0, Lng: 0 })], '2026', getWorkUrl);
  const linea = csv.split('\n')[1];
  const celdas = linea.split(',');
  // indices: 6=Lat, 7=Lng (cada celda viene entre comillas por sanitizeCsvCell)
  assert.equal(celdas[6], '""');
  assert.equal(celdas[7], '""');
});
