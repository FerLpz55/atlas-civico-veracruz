# Guía de Contribución — Atlas Cívico Veracruz

¡Gracias por tu interés en colaborar! Este proyecto busca acercar información pública oficial (ORFIS 2026, INEGI y CONEVAL) con rigor técnico, diseño limpio y enfoque apartidista.

## 1. Requisitos del entorno

- **Node.js:** `>= 20.0.0` (ver `.nvmrc`).
- **Python:** `>= 3.10` (los scripts en `data-pipeline/` usan exclusivamente la biblioteca estándar; ver `data-pipeline/README.md`).
- **Sistema operativo:** Compatible con Windows (PowerShell), macOS y Linux.

## 2. Levantar el proyecto en local

```bash
git clone https://github.com/FerLpz55/valle-orizaba-mapa-2026.git
cd valle-orizaba-mapa-2026
npm ci
npm run dev
```

## 3. Reglas arquitectónicas y de diseño

El proyecto sigue un **monolito modular estricto** documentado en [AGENTS.md](AGENTS.md). Antes de enviar un PR ten presente:

1. **Dependencias unidireccionales:**
   - `frontend/src/components/**` y `frontend/src/state/**` **nunca** deben importar `frontend/src/api/*` directamente.
   - Usa `frontend/src/domain/types.ts` para tipos y `frontend/src/providers/registry.ts` para adaptadores.
2. **Tamaño de archivo:** Todo archivo de código (`.ts`, `.tsx`, `.css`, `.py`, `.mjs`) debe mantenerse por debajo de **500–600 líneas** (límite estricto `< 1,000` líneas, salvo `frontend/src/data/municipalGeometries.ts`).
3. **Iconografía y tipografía:**
   - Usa exclusivamente `@fluentui/react-icons` a través de `frontend/src/components/Icon.tsx`. **Prohibido** instalar o importar `lucide-react`.
   - Mantén `Public Sans` con `tabular-nums` en cifras y tablas.
4. **Diseño UX/UI y lenguaje ciudadano:**
   - Panel lateral anclado a altura completa en escritorio y bottom sheet fluido (`translate3d`) en móvil (`<= 860px`). Sin bento grids ni tarjetas flotantes decorativas.
   - Redacta textos de interfaz en español claro y neutral para usuario final (evita jerga técnica o tono partidista).
5. **Veracidad de datos (2026):**
   - Los datos de obra pública y presupuesto activo corresponden al **ejercicio fiscal 2026** (`frontend/public/data/states/30/`).
   - **Prohibido** inventar polígonos, estimar presupuestos o rellenar datos faltantes sin respaldo oficial verificable.

## 4. Cómo actualizar datos o proponer otro estado

- **Actualizar estadísticas 2026 o fotos ORFIS:**
  ```bash
  npm run pipeline:stats
  npm run sync:photos
  npm run validate:data
  ```
- **Proponer una nueva entidad federativa:**
  1. Implementa un adaptador que cumpla `StateAuditProvider` en `frontend/src/providers/`.
  2. Registra la entidad en `frontend/public/data/states/index.json` y coloca sus archivos validados bajo `frontend/public/data/states/{cve_ent}/`.
  3. Verifica con `python data-pipeline/validate_state.py --state {cve_ent}`.

## 5. Checklist obligatorio antes de abrir un Pull Request

1. `npm run check` termina con **0 errores** (`typecheck`, `check:arch` y `validate:data`).
2. `npm run build` termina con código `0`.
3. Si modificaste interfaz o mapa, probaste el build (`npm run preview`) en escritorio (`1440×900`) y móvil (`390×844`) con **0 errores en consola**.
4. Si integraste dominios externos nuevos (tiles, APIs o imágenes), actualizaste la `Content-Security-Policy` en `customHttp.yml`.
