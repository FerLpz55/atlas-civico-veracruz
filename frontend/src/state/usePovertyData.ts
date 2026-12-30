import { useEffect, useState } from 'react';

export interface MunicipalityPovertyStat {
  inegiCode: string;
  pobreza: number;
  extrema: number;
  moderada: number;
  rezagoEdu: number;
  sinSalud: number;
  sinSegSoc: number;
  vivienda: number;
  serviciosBas: number;
  alimentacion: number;
}

export interface VeracruzPovertyDataset {
  source: string;
  count: number;
  byMunicipality: Record<string, MunicipalityPovertyStat>;
}

let cachedPromise: Promise<VeracruzPovertyDataset | null> | null = null;

export function usePovertyData() {
  const [data, setData] = useState<VeracruzPovertyDataset | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!cachedPromise) {
      cachedPromise = fetch('/data/states/30/pobreza-2020.json')
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json() as Promise<VeracruzPovertyDataset>;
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
