import { useEffect, useState } from 'react';
import type { MunicipalityRecord } from '../data/regionRewind2026';

export interface PlacePhoto {
  key: string;
  title: string;
  description: string;
  extract: string;
  imageUrl: string | null;
  pageUrl: string | null;
}

interface WikiSummary {
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source?: string };
  originalimage?: { source?: string };
  content_urls?: { desktop?: { page?: string } };
}

const PHOTO_CACHE_KEY = 'observatorio-orizaba:photos:v2';
const PHOTO_TTL_MS = 24 * 60 * 60_000;
const memoryCache = new Map<string, PlacePhoto>();
const inflight = new Set<string>();
let storageHydrated = false;

function hydrateCache(): void {
  if (storageHydrated || typeof window === 'undefined') return;
  storageHydrated = true;
  try {
    const raw = window.localStorage.getItem(PHOTO_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, { photo: PlacePhoto; savedAt: number }>;
    const now = Date.now();
    for (const [k, entry] of Object.entries(parsed)) {
      if (entry?.photo && entry.savedAt && now - entry.savedAt < PHOTO_TTL_MS) {
        memoryCache.set(k, entry.photo);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistPhoto(key: string, photo: PlacePhoto): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PHOTO_CACHE_KEY);
    const parsed: Record<string, { photo: PlacePhoto; savedAt: number }> = raw
      ? JSON.parse(raw)
      : {};
    parsed[key] = { photo, savedAt: Date.now() };
    window.localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

async function fetchWikiSummary(lang: 'es' | 'en', title: string): Promise<WikiSummary | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const encoded = encodeURIComponent(title.replace(/\s+/g, '_'));
    const res = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encoded}?redirect=true`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    return (await res.json()) as WikiSummary;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function pickPhotoUrl(summary: WikiSummary | null): string | null {
  if (!summary) return null;
  const candidates = [summary.thumbnail?.source, summary.originalimage?.source].filter(
    (u): u is string => typeof u === 'string' && u.startsWith('https://')
  );
  const realPhoto = candidates.find(
    (u) => !/(\.svg|flag_of|coat_of_arms|escudo|locator|location_map|mapa_de)/i.test(u)
  );
  return realPhoto ?? null;
}

async function fetchPlacePhoto(muni: MunicipalityRecord): Promise<PlacePhoto> {
  const esSummary = await fetchWikiSummary('es', muni.wikiTitle);
  const esImg = pickPhotoUrl(esSummary);

  let enSummary: WikiSummary | null = null;
  let enImg: string | null = null;
  if (!esImg) {
    enSummary = await fetchWikiSummary('en', muni.wikiTitle);
    enImg = pickPhotoUrl(enSummary);
  }

  return {
    key: muni.id,
    title: esSummary?.title ?? enSummary?.title ?? muni.officialName,
    description: esSummary?.description ?? enSummary?.description ?? '',
    extract: esSummary?.extract ?? enSummary?.extract ?? muni.executiveOverview,
    imageUrl: esImg ?? enImg ?? null,
    pageUrl:
      esSummary?.content_urls?.desktop?.page ??
      enSummary?.content_urls?.desktop?.page ??
      null,
  };
}

export function usePlacePhotos(
  municipalities: MunicipalityRecord[],
  selected: MunicipalityRecord | null
) {
  hydrateCache();

  const [photos, setPhotos] = useState<Record<string, PlacePhoto>>(() => {
    const init: Record<string, PlacePhoto> = {};
    for (const [k, v] of memoryCache.entries()) init[k] = v;
    return init;
  });

  const targetId = selected?.id ?? '';

  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;
    const target = municipalities.find((m) => m.id === targetId);
    if (!target) return;

    if (memoryCache.has(target.id)) {
      const cached = memoryCache.get(target.id)!;
      setPhotos((prev) => (prev[target.id] ? prev : { ...prev, [target.id]: cached }));
      return;
    }
    if (inflight.has(target.id)) return;
    inflight.add(target.id);

    fetchPlacePhoto(target)
      .then((photo) => {
        memoryCache.set(target.id, photo);
        persistPhoto(target.id, photo);
        if (!cancelled) {
          setPhotos((prev) => ({ ...prev, [target.id]: photo }));
        }
      })
      .catch(() => {
        // silent fallback
      })
      .finally(() => {
        inflight.delete(target.id);
      });

    return () => {
      cancelled = true;
    };
  }, [municipalities, targetId]);

  const getPhoto = (muniId: string): PlacePhoto | null =>
    photos[muniId] ?? memoryCache.get(muniId) ?? null;

  return { getPhoto };
}
