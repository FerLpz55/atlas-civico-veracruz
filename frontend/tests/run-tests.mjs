import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-veracruz-tests-'));

const testFiles = [
  'security.test.ts',
  'urlState.test.ts',
  'search.test.ts',
  'orfis-filters.test.ts',
  'orfis-csv.test.ts',
  'orfis-resumen.test.ts',
  'coords.test.ts',
  'state-catalog.test.ts',
  'orfis-client.test.ts',
];

try {
  const outFiles = [];
  for (const file of testFiles) {
    const entry = path.join(__dirname, file);
    const out = path.join(tmpDir, file.replace(/\.ts$/, '.mjs'));
    await esbuild.build({
      entryPoints: [entry],
      outfile: out,
      bundle: true,
      format: 'esm',
      platform: 'node',
      target: 'node20',
      logLevel: 'silent',
    });
    outFiles.push(out);
  }

  execFileSync(process.execPath, ['--test', ...outFiles], { stdio: 'inherit' });
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
