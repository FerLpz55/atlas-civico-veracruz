import { ALLOWED_MEDIA_HOSTS, isAllowedHttpsUrl } from './security';

export const STORAGE_KEYS = {
  legalAccepted: 'atlas-veracruz:legal-accepted:v1',
  tutorialSeen: 'atlas-veracruz:tutorial-seen:v1',
  photoCache: 'atlas-veracruz:photos:v1',
} as const;

const LEGACY_KEYS = {
  legalAccepted: 'valle-orizaba:legal-accepted:v1',
  tutorialSeen: 'valle-orizaba:tutorial-seen:v1',
  photoCache: 'observatorio-orizaba:photos:v2',
} as const;

const PHOTO_TTL_MS = 24 * 60 * 60_000;
const MAX_CACHED_PHOTOS = 60;

export interface CachedPlacePhoto {
  key: string;
  title: string;
  description: string;
  extract: string;
  imageUrl: string | null;
  pageUrl: string | null;
}

interface PhotoCacheEntry {
  photo: CachedPlacePhoto;
  savedAt: number;
}

function sanitizePhotoEntry(raw: unknown, now: number): PhotoCacheEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { photo?: Partial<CachedPlacePhoto>; savedAt?: unknown };
  if (typeof candidate.savedAt !== 'number' || now - candidate.savedAt >= PHOTO_TTL_MS) {
    return null;
  }
  const p = candidate.photo;
  if (!p || typeof p.key !== 'string' || typeof p.title !== 'string') return null;
  const safeImageUrl =
    p.imageUrl && isAllowedHttpsUrl(p.imageUrl, ALLOWED_MEDIA_HOSTS.wikiPhotos)
      ? p.imageUrl
      : null;
  const safePageUrl =
    typeof p.pageUrl === 'string' && p.pageUrl.startsWith('https://') ? p.pageUrl : null;
  return {
    savedAt: candidate.savedAt,
    photo: {
      key: p.key,
      title: p.title,
      description: typeof p.description === 'string' ? p.description : '',
      extract: typeof p.extract === 'string' ? p.extract : '',
      imageUrl: safeImageUrl,
      pageUrl: safePageUrl,
    },
  };
}

/** One-time migration from legacy prototype keys to canonical atlas-veracruz:* keys. */
export function migrateLegacyStorageKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    const ls = window.localStorage;
    for (const field of ['legalAccepted', 'tutorialSeen'] as const) {
      const oldKey = LEGACY_KEYS[field];
      const newKey = STORAGE_KEYS[field];
      const oldVal = ls.getItem(oldKey);
      if (oldVal !== null) {
        if (ls.getItem(newKey) === null && oldVal === '1') {
          ls.setItem(newKey, '1');
        }
        ls.removeItem(oldKey);
      }
    }

    const oldPhotos = ls.getItem(LEGACY_KEYS.photoCache);
    if (oldPhotos !== null) {
      if (ls.getItem(STORAGE_KEYS.photoCache) === null) {
        const parsed = JSON.parse(oldPhotos) as Record<string, unknown>;
        const now = Date.now();
        const cleaned: Record<string, PhotoCacheEntry> = {};
        let count = 0;
        for (const [k, v] of Object.entries(parsed)) {
          if (count >= MAX_CACHED_PHOTOS) break;
          const entry = sanitizePhotoEntry(v, now);
          if (entry) {
            cleaned[k] = entry;
            count += 1;
          }
        }
        if (count > 0) ls.setItem(STORAGE_KEYS.photoCache, JSON.stringify(cleaned));
      }
      ls.removeItem(LEGACY_KEYS.photoCache);
    }
  } catch {
    // ignore storage access or quota errors
  }
}

export function getStorageFlag(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function setStorageFlag(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // ignore storage access errors
  }
}

export function loadPhotoCache(): Map<string, CachedPlacePhoto> {
  const out = new Map<string, CachedPlacePhoto>();
  if (typeof window === 'undefined') return out;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.photoCache);
    if (!raw) return out;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      const entry = sanitizePhotoEntry(v, now);
      if (entry) out.set(k, entry.photo);
    }
  } catch {
    // ignore storage errors
  }
  return out;
}

export function savePhotoCacheEntry(key: string, photo: CachedPlacePhoto): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.photoCache);
    const parsed: Record<string, PhotoCacheEntry> = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    parsed[key] = { photo, savedAt: now };

    const entries = Object.entries(parsed)
      .sort((a, b) => (b[1]?.savedAt ?? 0) - (a[1]?.savedAt ?? 0))
      .slice(0, MAX_CACHED_PHOTOS);
    window.localStorage.setItem(STORAGE_KEYS.photoCache, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage errors
  }
}
