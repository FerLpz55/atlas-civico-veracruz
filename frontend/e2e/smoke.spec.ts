import { expect, test } from '@playwright/test';
import { STORAGE_KEYS } from '../src/utils/storage';

// Scenarios from openspec/specs/quality-gates/spec.md. The intro dialogs are modal and out of
// scope here, so mark them as seen before the app boots instead of racing to dismiss them.
test.beforeEach(async ({ page }) => {
  await page.addInitScript((keys: string[]) => {
    for (const key of keys) window.localStorage.setItem(key, '1');
  }, [STORAGE_KEYS.legalAccepted, STORAGE_KEYS.tutorialSeen]);
});

test('carga los datasets de Veracruz 30 y busca sin acentos sin errores en consola', async ({
  page,
}) => {
  const errors: string[] = [];
  const staticOk = new Set<string>();

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/data/states/30/') && res.status() === 200) {
      staticOk.add(new URL(url).pathname);
    }
  });

  await page.goto('/');

  await expect(page.getByRole('textbox', { name: 'Buscar municipio o zona' })).toBeVisible({ timeout: 10_000 });
  expect(staticOk.has('/data/states/30/munis.json')).toBe(true);
  expect(staticOk.has('/data/states/30/topology.json')).toBe(true);

  await page.getByRole('textbox', { name: 'Buscar municipio o zona' }).fill('cordoba');
  const results = page.getByRole('list', { name: 'Resultados en Veracruz' });
  await expect(results.getByRole('button', { name: /Córdoba/ })).toBeVisible();

  expect(errors).toEqual([]);
});

test('deep-link directo a municipio abre su ficha sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.goto('/?m=xalapa&y=2026');

  await expect(page.getByRole('heading', { name: /Xalapa/i }).first()).toBeVisible({
    timeout: 10_000,
  });
  expect(errors).toEqual([]);
});
