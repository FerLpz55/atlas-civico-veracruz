import { useEffect, useState } from 'react';
import type { VeracruzDataset } from '../components/VeracruzAnalytics';
import type { VeracruzPovertyDataset } from '../hooks/usePovertyData';

export interface StateCatalogData {
  code: string;
  stats: VeracruzDataset | null;
  poverty: VeracruzPovertyDataset | null;
  loading: boolean;
}

const catalogCache = new Map<string, { stats: VeracruzDataset | null; poverty: VeracruzPovertyDataset | null }>();

export function useStateCatalog(stateCode = '30'): StateCatalogData {
  const cached = catalogCache.get(stateCode);
  const [stats, setStats] = useState<VeracruzDataset | null>(cached?.stats ?? null);
  const [poverty, setPoverty] = useState<VeracruzPovertyDataset | null>(cached?.poverty ?? null);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    const hit = catalogCache.get(stateCode);
    if (hit) {
      setStats(hit.stats);
      setPoverty(hit.poverty);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch(`/data/states/${stateCode}/stats-2026.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`/data/states/${stateCode}/pobreza-2020.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([st, pv]) => {
      if (cancelled) return;
      const entry = {
        stats: (st as VeracruzDataset) ?? null,
        poverty: (pv as VeracruzPovertyDataset) ?? null,
      };
      catalogCache.set(stateCode, entry);
      setStats(entry.stats);
      setPoverty(entry.poverty);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [stateCode]);

  return { code: stateCode, stats, poverty, loading };
}
