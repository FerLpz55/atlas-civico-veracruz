# Design

## Context

`npm run check` cubre tipos, arquitectura, tests unitarios y datos, pero no el lint ni la interfaz en navegador. `biome.json` tiene reglas `recommended` y `useExhaustiveDependencies: warn`, pero sus `files.include` usan llaves (`*.{ts,tsx}`) que Biome 1.9.4 (la versión de su `$schema`) no expande. `frontend/playwright.config.ts` ya define los proyectos de escritorio y móvil y levanta `vite preview` en el puerto 4173. El cliente ORFIS cachea promesas por ruta en un `Map` y las borra si fallan.

## Goals / Non-Goals

**Goals:**
- Que Biome y Playwright corran en CI y bloqueen el merge si fallan.
- Dejar el lint en 0 errores, corrigiendo la causa y no silenciando reglas.
- Probar el contrato de la caché ORFIS sin red.
- Tener un bot de triage que arranque, o ninguno.

**Non-Goals:**
- No activar el formateador: reformatear 42 archivos metería ruido en el historial sin cambiar comportamiento.
- No convertir en errores los 18 avisos de `useExhaustiveDependencies`. Son efectos con dependencias omitidas a propósito (por ejemplo, la inicialización del mapa WebGL) y revisarlos uno por uno es otro alcance.
- No agregar Vitest ni React Testing Library.

## Decisiones

1. **Biome fijado en 1.9.4 y globs desplegados.** Coincide con el `$schema` del repo y evita una migración de configuración a Biome 2. Los globs se listan por extensión (`**/*.ts`, `**/*.tsx`).
2. **Accesibilidad con elementos semánticos.** Donde Biome pide `useSemanticElements`, se cambia `div role="button"` por `<button type="button">` (y `role="group"` por `<fieldset>` cuando aplica), manteniendo las clases para no alterar el aspecto. Los fondos de diálogo que cierran con clic usan `<button>` o reciben manejo de teclado (Escape ya lo cubre el diálogo).
3. **Supresión solo con justificación.** Si una regla da un falso positivo (por ejemplo, `noMisleadingCharacterClass` con el rango de diacríticos combinantes `\u0300-\u036f`), se usa `// biome-ignore <regla>: <motivo>` en esa línea, nunca desactivándola de forma global.
4. **Job `e2e` separado de `verify`.** Instala solo Chromium (`npx playwright install --with-deps chromium`), construye y corre `npm run test:e2e`. Separado, un fallo de navegador se distingue de uno de tipos o datos. Después se puede marcar como check requerido.
5. **Caché ORFIS sin `signal`.** Cancelar una promesa compartida por varios llamadores no es correcto y nadie lo usa, así que se elimina el parámetro. Si en el futuro hace falta cancelar, cada llamador podrá ignorar la respuesta sin abortar la descarga común.
6. **Triage con `pull_request`.** Con `pull_request` el workflow sale de la rama del PR y su token no tiene secretos, lo que reduce el riesgo frente a `pull_request_target`. Como contrapartida, en PRs de forks el token es de solo lectura y el comentario falla sin afectar al PR. Se verifica en este mismo PR: si no arranca, se borra.

## Risks / Trade-offs

[Risk] Cambiar `div` por `button` puede alterar estilos heredados (`button` trae borde, fondo y fuente del navegador). → Mitigación: reset de `button` en las clases afectadas, más capturas de escritorio y móvil antes y después.
[Risk] El job `e2e` agrega tiempo de CI (~1–2 min) y puede ser inestable con WebGL en headless. → Mitigación: `retries: 1` en CI (ya en la config) y el smoke test no depende de tiles satelitales.
[Risk] El smoke test usa Xalapa y "cordoba" contra datos reales. → Mitigación: son municipios estables de `munis.json` (INEGI).

## Migration Plan

Sin migración de datos. Tras el merge, el dueño puede agregar `e2e` como check requerido en la protección de `main`.

## Open Questions

Ninguna bloqueante.
