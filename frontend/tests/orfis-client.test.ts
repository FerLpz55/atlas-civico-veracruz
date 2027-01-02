import test from 'node:test';
import assert from 'node:assert/strict';
import { orfis } from '../src/api/orfis';

// Scenarios from openspec/specs/orfis-client/spec.md. The client caches per path at module
// level, so each test uses a distinct path (ejercicios vs entes) to start from an empty cache.

const EJERCICIOS = [{ Id: 14, Ds: '2026' }];

function mockFetch(failFirst: boolean, body: unknown) {
  const calls: string[] = [];
  let failed = false;
  globalThis.fetch = (async (input: string | URL | Request) => {
    calls.push(String(input));
    // Yield so concurrent callers overlap before the response resolves.
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (failFirst && !failed) {
      failed = true;
      return new Response('unavailable', { status: 503 });
    }
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return calls;
}

test('dos consultas simultáneas comparten la descarga', async () => {
  const realFetch = globalThis.fetch;
  try {
    const calls = mockFetch(false, EJERCICIOS);
    const [a, b] = await Promise.all([orfis.ejercicios(), orfis.ejercicios()]);
    assert.deepEqual(a, EJERCICIOS);
    assert.equal(a, b);
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('un error 503 permite reintentar', async () => {
  const realFetch = globalThis.fetch;
  try {
    const entes = [{ Id: 1, Ds: 'Acajete', Lat: 0, Lng: 0, Z: 0, NumeroSIMVER: 1, Agem: '001' }];
    const calls = mockFetch(true, entes);
    await assert.rejects(orfis.entes(), /ORFIS 503/);
    assert.deepEqual(await orfis.entes(), entes);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = realFetch;
  }
});
