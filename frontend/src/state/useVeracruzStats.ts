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
  faismunPerCapita?: number;
  obraRatio: number;
  zScore: number;
  robustZScore?: number;
  percentile: number;
}

export interface PovertyQuartileStat {
  label: string;
  minPovertyPct: number;
  maxPovertyPct: number;
  munis: number;
  pop: number;
  totalPerCapita: number;
  faismunPerCapita: number;
}

export interface PriorityGapMuni {
  id: string;
  name: string;
  pop: number;
  pobreza: number;
  extrema: number;
  perCapita: number;
  faismunPerCapita: number;
}

export interface PovertyEquitySummary {
  spearmanTotalPerCapita: number;
  spearmanFaismunTotal: number;
  spearmanFaismunExtreme: number;
  faismunQ4ToQ1Ratio: number;
  gapThresholds: { minPovertyPct: number; maxPerCapita: number };
  quartiles: PovertyQuartileStat[];
  priorityGaps: PriorityGapMuni[];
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
    madPerCapita?: number;
    giniMonto: number;
    giniPerCapita: number;
    giniWeightedPerCapita?: number;
    top10SharePct: number;
    top20SharePct: number;
    top10PopSharePct?: number;
    top20PopSharePct?: number;
  };
  lorenz: Array<{ popPct: number; valPct: number }>;
  histogram: Array<{ label: string; count: number }>;
  povertyEquity?: PovertyEquitySummary;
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
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json() as Promise<VeracruzDataset>;
        })
        .catch(() => {
          cachedPromise = null;
          return null;
        });
    }
    cachedPromise.then((res) => {
      if (!cancelled && res) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}
