#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FRONTEND_SRC_DIR = path.join(ROOT, 'frontend', 'src');
const FRONTEND_PROXY_DIR = path.join(ROOT, 'frontend', 'dev-proxy');
const PIPELINE_DIR = path.join(ROOT, 'data-pipeline');

const MAX_LINES_HARD = 1000;
const MAX_LINES_WARN = 580;
const LINE_EXEMPTIONS = new Set(['frontend/src/data/municipalGeometries.ts']);
const CODE_EXTS = new Set(['.ts', '.tsx', '.css', '.py', '.mjs']);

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

  if (rel.startsWith('frontend/src/') && /from\s+['"]lucide-react['"]/.test(content)) {
    errors.push(`${rel}: importa 'lucide-react' (prohibido; usa @fluentui/react-icons vía Icon.tsx)`);
  }

  if (
    (rel.startsWith('frontend/src/components/') ||
      rel.startsWith('frontend/src/state/') ||
      rel === 'frontend/src/App.tsx') &&
    /from\s+['"][^'"]*api\/orfis['"]/.test(content)
  ) {
    errors.push(
      `${rel}: importa 'src/api/orfis' directamente (debe entrar vía frontend/src/providers/ o frontend/src/domain/types.ts)`
    );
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

console.log('ARQUITECTURA OK: 0 errores de fronteras modulares, iconos ni tamaño de archivo.');
