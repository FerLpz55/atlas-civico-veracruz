const CSV_FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

export const ALLOWED_MEDIA_HOSTS = {
  orfisPhotos: ['sim.orfis.gob.mx'] as const,
  wikiPhotos: ['upload.wikimedia.org'] as const,
  rainTiles: ['tilecache.rainviewer.com'] as const,
};

/** Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and quotes CSV cells. */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Strict HTTPS URL validator against an explicit hostname allowlist. */
export function isAllowedHttpsUrl(
  raw: unknown,
  allowedHosts: readonly string[]
): raw is string {
  if (typeof raw !== 'string' || raw.trim().length === 0) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return allowedHosts.some((allowed) => host === allowed.toLowerCase());
  } catch {
    return false;
  }
}

/** Parses a strictly positive safe integer from a URL query parameter (max 10 digits). */
export function parsePositiveIntParam(raw: string | null): number | null {
  if (!raw || !/^\d{1,10}$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
