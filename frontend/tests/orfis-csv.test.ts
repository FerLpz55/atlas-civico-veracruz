import test from 'node:test';
import assert from 'node:assert/strict';
import {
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

test('buildOrfisCsv cabecera exacta de 10 columnas', () => {
  const csv = buildOrfisCsv([obra()], getWorkUrl);
  const lineas = csv.split('\n');
  assert.equal(
    lineas[0],
    '"Numero","Fondo","Programa","Localidad","Tipo","MontoTotal","Lat","Lng","Descripcion","FichaORFIS"'
  );
  assert.equal(lineas[0].split(',').length, 10);
  assert.equal(lineas.length, 2);
});

test('buildOrfisCsv neutraliza formulas y escapa comillas en celdas exportadas', () => {
  const csv = buildOrfisCsv(
    [
      obra({
        Numero: '=CMD|\' /C calc\'!A0',
        Fondo: '+1+1',
        Programa: '-2+3',
        Localidad: '@SUM(A1:A2)',
        Descripcion: 'He said "hello"',
      }),
    ],
    getWorkUrl
  );
  const fila = csv.split('\n')[1];
  assert.ok(fila.includes(`"'=CMD|' /C calc'!A0"`));
  assert.ok(fila.includes(`"'+1+1"`));
  assert.ok(fila.includes(`"'-2+3"`));
  assert.ok(fila.includes(`"'@SUM(A1:A2)"`));
  assert.ok(fila.includes('"He said ""hello"""'));
});

test('buildOrfisCsvWithBom comienza con BOM', () => {
  const csv = buildOrfisCsvWithBom([obra()], getWorkUrl);
  assert.equal(csv.charCodeAt(0), 0xfeff);
});

test('CSV mapea EsObra verdadero a Obra fisica', () => {
  const csv = buildOrfisCsv([obra()], getWorkUrl);
  assert.ok(csv.includes('Obra fisica'));
});

test('CSV mapea EsObra falso a Accion/Servicio', () => {
  const csv = buildOrfisCsv([obra({ EsObra: false })], getWorkUrl);
  assert.ok(csv.includes('Accion/Servicio'));
});

test('CSV Lat y Lng cero se exportan como cadena vacia', () => {
  const csv = buildOrfisCsv([obra({ Lat: 0, Lng: 0 })], getWorkUrl);
  const linea = csv.split('\n')[1];
  const celdas = linea.split(',');
  // indices: 6=Lat, 7=Lng (cada celda viene entre comillas por sanitizeCsvCell)
  assert.equal(celdas.length, 10);
  assert.equal(celdas[6], '""');
  assert.equal(celdas[7], '""');
});
