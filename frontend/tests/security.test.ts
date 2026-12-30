import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_MEDIA_HOSTS,
  isAllowedHttpsUrl,
  parsePositiveIntParam,
  sanitizeCsvCell,
} from '../src/utils/security';
import { buildCspString } from '../security/cspPolicy.mjs';

test('sanitizeCsvCell neutralizes formula injection prefixes', () => {
  assert.equal(sanitizeCsvCell('=CMD|\' /C calc\'!A0'), `"'=CMD|' /C calc'!A0"`);
  assert.equal(sanitizeCsvCell('+1+1'), `"'+1+1"`);
  assert.equal(sanitizeCsvCell('-2+3'), `"'-2+3"`);
  assert.equal(sanitizeCsvCell('@SUM(A1:A2)'), `"'@SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('\t=1'), `"'\t=1"`);
  assert.equal(sanitizeCsvCell('  =1'), `"'  =1"`);
});

test('sanitizeCsvCell quotes normal text and escapes double quotes', () => {
  assert.equal(sanitizeCsvCell('Calle "Reforma" 10'), '"Calle ""Reforma"" 10"');
  assert.equal(sanitizeCsvCell(null), '""');
  assert.equal(sanitizeCsvCell(1234.5), '"1234.5"');
});

test('isAllowedHttpsUrl enforces https and exact hostname allowlist', () => {
  assert.equal(
    isAllowedHttpsUrl('https://sim.orfis.gob.mx/foto/1.jpg', ALLOWED_MEDIA_HOSTS.orfisPhotos),
    true
  );
  assert.equal(
    isAllowedHttpsUrl('http://sim.orfis.gob.mx/foto/1.jpg', ALLOWED_MEDIA_HOSTS.orfisPhotos),
    false
  );
  assert.equal(
    isAllowedHttpsUrl('https://sim.orfis.gob.mx.evil.com/1.jpg', ALLOWED_MEDIA_HOSTS.orfisPhotos),
    false
  );
  assert.equal(
    isAllowedHttpsUrl('https://user:pass@sim.orfis.gob.mx/1.jpg', ALLOWED_MEDIA_HOSTS.orfisPhotos),
    false
  );
  assert.equal(
    isAllowedHttpsUrl('javascript:alert(1)', ALLOWED_MEDIA_HOSTS.wikiPhotos),
    false
  );
});

test('parsePositiveIntParam accepts only positive safe integers', () => {
  assert.equal(parsePositiveIntParam('243943'), 243943);
  assert.equal(parsePositiveIntParam('0'), null);
  assert.equal(parsePositiveIntParam('-1'), null);
  assert.equal(parsePositiveIntParam('abc'), null);
  assert.equal(parsePositiveIntParam('99999999999'), null);
  assert.equal(parsePositiveIntParam(null), null);
});

test('buildCspString separates meta CSP and HTTP CSP cleanly', () => {
  const metaCsp = buildCspString({ includeFrameAncestors: false });
  assert.equal(metaCsp.includes('frame-ancestors'), false);
  assert.equal(metaCsp.includes("object-src 'none'"), true);

  const httpCsp = buildCspString({ includeFrameAncestors: true });
  assert.equal(httpCsp.includes("frame-ancestors 'none'"), true);
});
