#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const FRONTEND_SRC_DIR = path.join(ROOT, 'frontend', 'src');
const FRONTEND_TESTS_DIR = path.join(ROOT, 'frontend', 'tests');
const FRONTEND_PROXY_DIR = path.join(ROOT, 'frontend', 'dev-proxy');
const PIPELINE_DIR = path.join(ROOT, 'data-pipeline');

const MAX_LINES_HARD = 1000;
const MAX_LINES_WARN = 500;
const LINE_EXEMPTIONS = new Set();
const CODE_EXTS = new Set(['.ts', '.tsx', '.css', '.py', '.mjs']);

const UNSAFE_SINK_RE =
  /(dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\s*\(|new\s+Function\s*\(|document\.write\s*\()/;
const CONSOLE_DEBUG_RE = /\bconsole\.(log|debug)\s*\(/;
const LEGACY_KEY_RE = /(valle-orizaba:|observatorio-orizaba:)/;

function hasRuntimeImportFromComponents(source) {
  const staticImportRe = /\bimport\s+([\s\S]*?)\s+from\s+['"]([^'"]*)['"]/g;
  for (const match of source.matchAll(staticImportRe)) {
    const clause = match[1].trim();
    const target = match[2];
    if (!/(?:^|\/)components\//.test(target)) continue;
    if (/^type\b/.test(clause)) continue;
    const namedMatch = clause.match(/^\{([\s\S]*)\}$/);
    if (namedMatch) {
      const specs = namedMatch[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (specs.length > 0 && specs.every((s) => /^type\b/.test(s))) continue;
    }
    return true;
  }
  return /\bimport\s*\(\s*['"][^'"]*components\//.test(source);
}

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const errors = [];
const warnings = [];

for (const file of [...walk(FRONTEND_SRC_DIR), ...walk(FRONTEND_PROXY_DIR), ...walk(PIPELINE_DIR)]) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const ext = path.extname(file);
  if (!CODE_EXTS.has(ext)) continue;

  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/).length;

  if (!LINE_EXEMPTIONS.has(rel)) {
    if (lines >= MAX_LINES_HARD) {
      errors.push(`${rel}: ${lines} líneas (límite estricto < ${MAX_LINES_HARD})`);
    } else if (lines > MAX_LINES_WARN) {
      warnings.push(`${rel}: ${lines} líneas (recomendado < 500)`);
    }
  }

  if (rel.startsWith('frontend/src/')) {
    if (/from\s+['"]lucide-react['"]/.test(content)) {
      errors.push(`${rel}: importa 'lucide-react' (prohibido; usa @fluentui/react-icons vía Icon.tsx)`);
    }

    if (
      (rel.startsWith('frontend/src/components/') ||
        rel.startsWith('frontend/src/state/') ||
        rel === 'frontend/src/App.tsx') &&
      /from\s+['"][^'"]*api\/orfis['"]/.test(content)
    ) {
      errors.push(
        `${rel}: importa 'src/api/orfis' directamente (debe entrar vía frontend/src/providers/registry.ts o frontend/src/domain/types.ts)`
      );
    }

    if (
      rel !== 'frontend/src/providers/registry.ts' &&
      /from\s+['"][^'"]*providers\/orfisProvider['"]/.test(content)
    ) {
      errors.push(
        `${rel}: importa 'providers/orfisProvider' directamente (debe entrar vía frontend/src/providers/registry.ts)`
      );
    }

    if (
      (rel.startsWith('frontend/src/state/') ||
        rel.startsWith('frontend/src/providers/') ||
        rel.startsWith('frontend/src/api/')) &&
      hasRuntimeImportFromComponents(content)
    ) {
      errors.push(
        `${rel}: importa runtime desde 'src/components/' (viola dependencias unidireccionales)`
      );
    }

    if (CONSOLE_DEBUG_RE.test(content)) {
      errors.push(`${rel}: contiene console.log/console.debug (prohibido en producción)`);
    }

    if (UNSAFE_SINK_RE.test(content)) {
      errors.push(`${rel}: contiene un sink inseguro (innerHTML/eval/new Function/document.write)`);
    }

    // The state catalog is immutable and flows through CatalogContext (spec state-catalog).
    if (rel.startsWith('frontend/src/data/') && /\.splice\(|^export\s+let\s/m.test(content)) {
      errors.push(`${rel}: estado mutable en src/data (usa StateCatalog inmutable vía CatalogContext)`);
    }

    if (rel !== 'frontend/src/utils/storage.ts' && LEGACY_KEY_RE.test(content)) {
      errors.push(`${rel}: contiene clave legada (valle-orizaba:/observatorio-orizaba:) fuera de storage.ts`);
    }
  }
}

// Gate 4: vite.config.ts must keep sourcemap: false
const viteConfigPath = path.join(ROOT, 'frontend', 'vite.config.ts');
if (fs.existsSync(viteConfigPath)) {
  const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
  if (/sourcemap\s*:\s*true/.test(viteConfig) || !/sourcemap\s*:\s*false/.test(viteConfig)) {
    errors.push('frontend/vite.config.ts: debe mantener sourcemap: false en producción');
  }
}

// Gate 5: CSP origin parity between frontend/security/cspPolicy.mjs and customHttp.yml
const cspPolicyPath = path.join(ROOT, 'frontend', 'security', 'cspPolicy.mjs');
const customHttpPath = path.join(ROOT, 'customHttp.yml');
if (fs.existsSync(cspPolicyPath) && fs.existsSync(customHttpPath)) {
  const { CSP_DIRECTIVES } = await import(pathToFileURL(cspPolicyPath).href);
  const customHttp = fs.readFileSync(customHttpPath, 'utf8');
  for (const [directive, sources] of Object.entries(CSP_DIRECTIVES)) {
    for (const src of sources) {
      if (src.startsWith('https://') && !customHttp.includes(src)) {
        errors.push(
          `customHttp.yml: falta el origen '${src}' declarado en cspPolicy.mjs (${directive})`
        );
      }
    }
  }
}

// Gate 6: Orphan TypeScript modules in frontend/src (no consumers in src/, tests/, or dev-proxy/)
const ENTRYPOINTS = new Set(['frontend/src/main.tsx']);
const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const REL_SPECIFIER_RE =
  /\b(?:from|import)\s+['"](\.[^'"]+)['"]|\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
const referencedSrcFiles = new Set();

for (const consumer of [
  ...walk(FRONTEND_SRC_DIR),
  ...walk(FRONTEND_TESTS_DIR),
  ...walk(FRONTEND_PROXY_DIR),
]) {
  if (!/\.(?:ts|tsx|mjs)$/.test(consumer)) continue;
  const srcText = fs.readFileSync(consumer, 'utf8');
  const baseDir = path.dirname(consumer);
  for (const m of srcText.matchAll(REL_SPECIFIER_RE)) {
    const spec = m[1] || m[2];
    if (!spec) continue;
    for (const suffix of RESOLVE_SUFFIXES) {
      const candidate = path.resolve(baseDir, spec + suffix);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        referencedSrcFiles.add(path.relative(ROOT, candidate).replace(/\\/g, '/'));
        break;
      }
    }
  }
}

for (const file of walk(FRONTEND_SRC_DIR)) {
  if (!/\.(?:ts|tsx)$/.test(file) || file.endsWith('.d.ts')) continue;
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (ENTRYPOINTS.has(rel)) continue;
  if (!referencedSrcFiles.has(rel)) {
    errors.push(`${rel}: módulo huérfano sin consumidores en frontend/src/ ni frontend/tests/`);
  }
}

for (const w of warnings) {
  console.warn(`[WARN] ${w}`);
}

if (errors.length > 0) {
  for (const e of errors) {
    console.error(`[ERROR] ${e}`);
  }
  process.exit(1);
}

console.log('ARQUITECTURA Y SSD OK: 0 errores de fronteras modulares, seguridad, iconos ni tamaño de archivo.');
