import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EJERCICIO_ID,
  buildCanonicalUrl,
  parseInitialUrlState,
} from '../src/utils/urlState';

const VALID_MUNIS = new Set(['xalapa', 'colipa', 'nogales']);
const EJERCICIOS = [
  { Id: 14, Ds: '2026' },
  { Id: 13, Ds: '2025' },
  { Id: 12, Ds: '2024' },
];

test('parseInitialUrlState preserves valid deep-link ?m=xalapa&y=2024&obra=243943', () => {
  const state = parseInitialUrlState(
    '?m=xalapa&y=2024&obra=243943',
    '/',
    VALID_MUNIS,
    EJERCICIOS
  );
  assert.equal(state.municipalityId, 'xalapa');
  assert.equal(state.ejercicioId, 12);
  assert.equal(state.pendingObraId, 243943);
  assert.equal(state.needsNormalization, false);
});

test('parseInitialUrlState strips invalid params and flags non-root paths', () => {
  const state = parseInitialUrlState(
    '?m=no-existe&y=1800&obra=-1',
    '/admin',
    VALID_MUNIS,
    EJERCICIOS
  );
  assert.equal(state.municipalityId, null);
  assert.equal(state.ejercicioId, DEFAULT_EJERCICIO_ID);
  assert.equal(state.pendingObraId, null);
  assert.equal(state.needsNormalization, true);
});

test('buildCanonicalUrl normalizes pathname and omits default year 2026', () => {
  assert.equal(
    buildCanonicalUrl('https://example.com/no-existe?m=xalapa&y=2026&foo=bar', {
      municipalityId: 'xalapa',
      yearLabel: '2026',
      obraId: null,
    }),
    'https://example.com/?m=xalapa&foo=bar'
  );
  assert.equal(
    buildCanonicalUrl('https://example.com/', {
      municipalityId: 'xalapa',
      yearLabel: '2024',
      obraId: 243943,
    }),
    'https://example.com/?m=xalapa&y=2024&obra=243943'
  );
});
