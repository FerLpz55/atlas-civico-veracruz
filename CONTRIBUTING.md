# Guía de Contribución — Atlas Cívico Veracruz

¡Gracias por tu interés en colaborar! Este proyecto busca acercar información pública oficial (ORFIS 2026, INEGI y CONEVAL) con rigor técnico, diseño limpio y enfoque apartidista. Al participar aceptas el [Código de Conducta](CODE_OF_CONDUCT.md).

## 1. Requisitos del entorno

- **Node.js:** `>= 20.0.0` (ver `.nvmrc`).
- **Python:** `>= 3.10` (los scripts en `data-pipeline/` usan exclusivamente la biblioteca estándar; ver `data-pipeline/README.md`).
- **Sistema operativo:** Compatible con Windows (PowerShell), macOS y Linux.

## 2. Levantar el proyecto en local

```bash
git clone https://github.com/FerLpz55/atlas-civico-veracruz.git
cd atlas-civico-veracruz
git switch develop
npm ci
npm run dev
```

### Ramas

- **`develop`**: rama de integración. Las contribuciones salen de aquí y su PR apunta aquí.
- **`main`**: lo que está en producción. Solo recibe cambios desde `develop`, cuando el mantenedor publica una versión.

Si no tienes permisos de escritura, haz un fork (sin marcar *Copy the main branch only*) y trabaja así:

```bash
git switch develop && git pull
git switch -c fix/descripcion-corta
# cambios y commits
git push -u origin fix/descripcion-corta
```

Al abrir el PR cambia la rama base a `develop`, porque GitHub propone `main`. Comenta en el issue antes de empezar para no duplicar trabajo. Los issues se cierran solos cuando el cambio llega a `main`, no al entrar a `develop`.

## 3. Reglas arquitectónicas y de diseño

El proyecto sigue un **monolito modular estricto** documentado en [AGENTS.md](AGENTS.md). Antes de enviar un PR ten presente:

1. **Dependencias unidireccionales:**
   - `frontend/src/components/**` y `frontend/src/state/**` **nunca** deben importar `frontend/src/api/*` directamente.
   - Usa `frontend/src/domain/types.ts` para tipos y `frontend/src/providers/registry.ts` para adaptadores.
2. **Tamaño de archivo:** Todo archivo de código (`.ts`, `.tsx`, `.css`, `.py`, `.mjs`) debe mantenerse por debajo de **500 líneas** (límite estricto `< 1,000` líneas, sin excepciones).
3. **Iconografía y tipografía:**
   - Usa exclusivamente `@fluentui/react-icons` a través de `frontend/src/components/Icon.tsx`. **Prohibido** instalar o importar `lucide-react`.
   - Mantén `Public Sans` con `tabular-nums` en cifras y tablas.
4. **Diseño UX/UI y lenguaje ciudadano:**
   - Panel lateral anclado a altura completa en escritorio y bottom sheet fluido (`translate3d`) en móvil (`<= 860px`). Sin bento grids ni tarjetas flotantes decorativas.
   - Redacta textos de interfaz en español claro y neutral para usuario final (evita jerga técnica o tono partidista).
5. **Veracidad de datos (2026):**
   - Los datos de obra pública y presupuesto activo corresponden al **ejercicio fiscal 2026** (`frontend/public/data/states/30/`).
   - **Prohibido** inventar polígonos, estimar presupuestos o rellenar datos faltantes sin respaldo oficial verificable.

## 4. Alcance actual: solo el estado de Veracruz (212 municipios)

El visor atiende **únicamente el estado de Veracruz** (`cve_ent = 30`) con **todos sus municipios (212)**. No incluye otras entidades federativas. El contrato `StateAuditProvider` y la carpeta `frontend/public/data/states/30/` dejan espacio para crecer, pero la implementación actual **no es multiestatal**: hay rutas `/data/states/30/...`, geometrías de Veracruz y el código de estado `'30'` fijos en varios módulos. La lista completa está en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#3-alcance-actual-solo-el-estado-de-veracruz-clave-30-212-municipios).

Por eso:

- **Actualizar estadísticas 2026 o fotos ORFIS:**
  ```bash
  npm run pipeline:stats
  npm run sync:photos
  npm run validate:data
  ```
- **Proponer soporte para otra entidad federativa:** es un **refactor de arquitectura**, no solo agregar datos. Abre un issue con la plantilla *Propuesta de soporte multiestatal (refactor)* describiendo la fuente oficial, el esquema de datos y el alcance; el equipo mantenedor evaluará primero la viabilidad.

## 5. Checklist obligatorio antes de abrir un Pull Request

El PR apunta a `develop` y necesita los checks `verify` y `e2e` en verde.

1. `npm run check` termina con **0 errores** (`typecheck`, `lint`, `check:arch`, `test`, `test:analytics` y `validate:data`). Si tocaste interfaz, corre también `npm run build && npm run test:e2e`.
2. `npm run build` termina con código `0`.
3. Si modificaste interfaz o mapa, probaste el build (`npm run preview`) en escritorio (`1440×900`) y móvil (`390×844`) con **0 errores en consola**.
4. Si integraste dominios externos nuevos (tiles, APIs o imágenes), actualizaste la `Content-Security-Policy` en `frontend/security/cspPolicy.mjs` y `customHttp.yml`.

> **Seguridad:** no publiques vulnerabilidades en issues públicos. Sigue [SECURITY.md](SECURITY.md).
