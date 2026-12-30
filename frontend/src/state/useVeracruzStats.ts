import { useEffect, useState } from 'react';

export interface VeracruzMuniStat {
  id: string;
  name: string;
  inegiCode: string;
  orfisId: number;
  region: string;
  pop: number;
  fisicas: number;
  total: number;
  monto: number;
  faismun: number;
  fortamundf: number;
  otros: number;
  perCapita: number;
  obraRatio: number;
  zScore: number;
  percentile: number;
}

export interface VeracruzDataset {
  generatedAt: string;
  source: string;
  summary: {
    municipalities: number;
    reportingMunicipalities: number;
    totalPopulation: number;
    totalObrasFisicas: number;
    totalRegistros: number;
    totalMonto: number;
    avgPerCapitaState: number;
    meanPerCapita: number;
    medianPerCapita: number;
    p25PerCapita: number;
    p75PerCapita: number;
    stdevPerCapita: number;
    giniMonto: number;
    giniPerCapita: number;
    top10SharePct: number;
    top20SharePct: number;
  };
  lorenz: Array<{ popPct: number; valPct: number }>;
  histogram: Array<{ label: string; count: number }>;
  regions: Array<{
    region: string;
    munis: number;
    pop: number;
    fisicas: number;
    total: number;
    monto: number;
    perCapita: number;
  }>;
  byMunicipality: Record<string, VeracruzMuniStat>;
}

let cachedPromise: Promise<VeracruzDataset | null> | null = null;

export function useVeracruzStats() {
  const [data, setData] = useState<VeracruzDataset | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!cachedPromise) {
      cachedPromise = fetch('/data/states/30/stats-2026.json')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    cachedPromise.then((res) => {
      if (!cancelled && res) setData(res as VeracruzDataset);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}
