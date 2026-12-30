export const CSP_ALLOWED_HOSTS = {
  orfisPhotos: ['sim.orfis.gob.mx'],
  wikiPhotos: ['upload.wikimedia.org'],
  rainTiles: ['tilecache.rainviewer.com'],
};

export const CSP_DIRECTIVES = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'img-src': [
    "'self'",
    'data:',
    'blob:',
    'https://server.arcgisonline.com',
    'https://s3.amazonaws.com',
    'https://sim.orfis.gob.mx',
    'https://upload.wikimedia.org',
    'https://tilecache.rainviewer.com',
  ],
  'connect-src': [
    "'self'",
    'https://server.arcgisonline.com',
    'https://s3.amazonaws.com',
    'https://demotiles.maplibre.org',
    'https://sistemas.orfis.gob.mx',
    'https://es.wikipedia.org',
    'https://en.wikipedia.org',
    'https://api.open-meteo.com',
    'https://api.rainviewer.com',
    'https://tilecache.rainviewer.com',
  ],
  'worker-src': ["'self'", 'blob:'],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
};

export function buildCspString({ includeFrameAncestors = false } = {}) {
  const entries = Object.entries(CSP_DIRECTIVES).map(([k, v]) => `${k} ${v.join(' ')}`);
  if (includeFrameAncestors) entries.push("frame-ancestors 'none'");
  return entries.join('; ');
}

export const SECURITY_HTTP_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Content-Security-Policy': buildCspString({ includeFrameAncestors: true }),
};
