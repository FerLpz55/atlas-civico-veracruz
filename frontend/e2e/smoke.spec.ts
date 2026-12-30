import { expect, test } from '@playwright/test';

async function dismissIntroDialogs(page: import('@playwright/test').Page) {
  const acceptLegal = page.getByRole('button', { name: /entendido|aceptar|continuar/i }).first();
  if (await acceptLegal.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await acceptLegal.click();
  }
  const closeHelp = page.getByRole('button', { name: /cerrar|entendido|comenzar/i }).first();
  if (await closeHelp.isVisible({ timeout: 2_000 }).catch(() => false)) {
    await closeHelp.click();
  }
}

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
  await dismissIntroDialogs(page);

  await expect(page.getByRole('searchbox')).toBeVisible({ timeout: 10_000 });
  expect(staticOk.has('/data/states/30/munis.json')).toBe(true);
  expect(staticOk.has('/data/states/30/topology.json')).toBe(true);

  await page.getByRole('searchbox').fill('cordoba');
  await expect(page.getByText('Córdoba').first()).toBeVisible();

  expect(errors).toEqual([]);
});

test('deep-link directo a municipio abre su ficha sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.goto('/?m=xalapa&y=2026');
  await dismissIntroDialogs(page);

  await expect(page.getByRole('heading', { name: /Xalapa/i }).first()).toBeVisible({
    timeout: 10_000,
  });
  expect(errors).toEqual([]);
});
