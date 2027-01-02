# Tasks

## 1. OpenSpec y rama

- [x] 1.1 Crear la rama `chore/tooling-and-cache` apilada sobre `refactor/single-source-catalog` (PR #15). Verificación: `git branch --show-current`.
- [x] 1.2 Crear el cambio `quality-gates-and-orfis-cache` y escribir proposal, design, specs y tasks. Verificación: `openspec validate quality-gates-and-orfis-cache --strict`.

## 2. Caché ORFIS (red → green → refactor)

- [x] 2.1 Escribir `frontend/tests/orfis-client.test.ts` con los dos escenarios de `orfis-client` usando `fetch` simulado y registrarlo en `run-tests.mjs`. Verificación: `npm run test` (red si el escenario de reintento falla; si pasa con el código actual, se anota como caracterización).
- [x] 2.2 Quitar el parámetro `signal` de `get()` en `frontend/src/api/orfis.ts`. Verificación: `npm run typecheck` y `npm run test`.

## 3. Biome (red → green)

- [x] 3.1 Instalar `@biomejs/biome@1.9.4`, desplegar los globs de `biome.json` y agregar el script `lint` (`biome lint .`). Verificación: `npm run lint` revisa 56 archivos y falla (red).
- [x] 3.2 Aplicar las correcciones seguras automáticas (`useTemplate`, `noUnusedTemplateLiteral`, `useOptionalChain`, `useExponentiationOperator`). Verificación: el conteo baja.
- [x] 3.3 Corregir a mano `noAssignInExpressions`, `noNonNullAssertion` y `noMisleadingCharacterClass` (este último con `biome-ignore` justificado si es falso positivo). Verificación: `npm run lint`.
- [x] 3.4 Corregir los errores `a11y` con elementos semánticos y reset de estilos de `button`. Verificación: `npm run lint` sin errores y capturas de escritorio y móvil sin cambio visual.
- [x] 3.5 Agregar `npm run lint` al job `verify` de CI y a `npm run check`. Verificación: `npm run check`.

## 4. Playwright (red → green)

- [x] 4.1 Instalar `@playwright/test` en `frontend`, agregar el script `test:e2e` y alinear `smoke.spec.ts` con los escenarios de `quality-gates`. Verificación: `npm run test:e2e` en local (desktop y mobile).
- [x] 4.2 Agregar el job `e2e` en `.github/workflows/ci.yml` (build, instalar Chromium, `test:e2e`). Verificación: job en verde en el PR.

## 5. Bot de triage

- [x] 5.1 Cambiar el trigger a `pull_request` y confirmar que el workflow arranca en el PR. Verificación: `gh run list --workflow triage-bot.yml` sin `startup_failure`.
- [x] 5.2 (No aplicó: con `pull_request` el bot arrancó.) Si sigue con `startup_failure`, borrar el workflow y sus menciones en README y CONTRIBUTING. Verificación: `grep -rn "triage" README.md CONTRIBUTING.md .github`.

## 6. Gates finales y archivo OpenSpec

- [x] 6.1 `openspec validate quality-gates-and-orfis-cache --strict`. Verificación: "is valid".
- [x] 6.2 `npm run check`, `npm run build` y `npm run test:e2e`. Verificación: código 0.
- [x] 6.3 Actualizar `AGENTS.md`, `README.md` y `CONTRIBUTING.md` (comandos `lint` y `test:e2e`). Verificación: revisión de diff.
- [x] 6.4 `openspec archive quality-gates-and-orfis-cache -y`. Verificación: existen `openspec/specs/orfis-client/` y `openspec/specs/quality-gates/`.

## Notas de ejecución

- 2.1: los tests de caché pasaron con el código existente; son de caracterización (sin paso rojo). Se comprobó además que el reintento no depende de esperar un tick extra.
- 3.4: `useSemanticElements` marcaba `role="radio"` en las capas sin navegación por flechas; se cambió a botones con `aria-pressed` en vez de simular un radiogroup incompleto. Los fondos de `<dialog>` llevan `biome-ignore` justificado (Escape ya cierra).
- 4.1: el smoke test nunca había corrido. Problemas encontrados: `webServer` perdía `--host/--port` entre scripts npm anidados, el locator `searchbox` no coincidía con el input `textbox`, y `isVisible()` no espera, así que el tutorial modal quedaba abierto. Se marcan los diálogos como vistos con `addInitScript` usando `STORAGE_KEYS`.
- 5.1: en el PR #16, la ejecución `pull_request_target` (workflow de la rama base) volvió a dar `startup_failure`, y la de `pull_request` terminó con `success` y aplicó las etiquetas `data` y `github_actions`.

## Workflow follow-up

- PR con base `refactor/single-source-catalog` (se reapunta a `main` cuando se fusionen #14 y #15). Sin pie "Generated with Claude Code".
- La check `verify` (y `e2e`) debe pasar; `main` requiere 1 review aprobada. Sin push directo a `main` ni `--admin`.
