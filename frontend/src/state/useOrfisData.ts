import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAuditProvider } from '../providers/registry';
import type {
  OrfisEjercicio,
  OrfisObra,
  OrfisObraPhoto,
  OrfisPgiTecho,
  OrfisResumen,
} from '../domain/types';
import { ALLOWED_MEDIA_HOSTS, isAllowedHttpsUrl } from '../utils/security';

export interface OrfisMuniCount {
  total: number;
  fisicas: number;
  monto: number;
}

export interface OrfisHistoryRow {
  ejercicioId: number;
  year: string;
  fisicas: number;
  total: number;
  monto: number;
}

let cachedObras2026Promise: Promise<OrfisObra[]> | null = null;

function loadStatewideObras2026(): Promise<OrfisObra[]> {
  if (!cachedObras2026Promise) {
    const provider = getAuditProvider('30');
    cachedObras2026Promise = fetch(provider.getStatewideSnapshotUrl())
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          payload: {
            points?: Array<[number, number, number, string, number, string, string, string]>;
          } | null
        ) => {
          if (!payload?.points) return [];
          return payload.points.map(
            ([lng, lat, id, slug, monto, programa, fondo, localidad]) => ({
              Id: id,
              ProgramaId: 0,
              Programa: programa,
              Numero: '',
              Descripcion: '',
              LocalidadId: 0,
              ClaveLocalidad: '',
              MunicipioId: Number(provider.getExternalEntityId(slug) ?? 0),
              Localidad: localidad,
              Lat: lat,
              Lng: lng,
              Fondo: fondo,
              LatLocalidad: lat,
              LngLocalidad: lng,
              EsObra: true,
              Activo: true,
              MontoTotal: monto,
              NombreMunicipio: slug,
            })
          );
        }
      )
      .catch(() => {
        cachedObras2026Promise = null;
        return [];
      });
  }
  return cachedObras2026Promise;
}

export function useOrfisData(
  municipalityId: string | null,
  selectedObraId: number | null,
  initialEjercicioId = 14
) {
  const provider = useMemo(() => getAuditProvider('30'), []);
  const ejercicios = useMemo<OrfisEjercicio[]>(
    () => provider.getFiscalYears().map((y) => ({ Id: Number(y.id), Ds: y.label })),
    [provider]
  );

  const [selectedEjercicioId, setSelectedEjercicioId] = useState<number>(initialEjercicioId);
  const [allObras, setAllObras] = useState<OrfisObra[]>([]);
  const [countsByMuni, setCountsByMuni] = useState<Record<string, OrfisMuniCount>>({});
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string | null>(null);
  const [resumen, setResumen] = useState<OrfisResumen | null>(null);
  const [pgiTechos, setPgiTechos] = useState<OrfisPgiTecho[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [historyRows, setHistoryRows] = useState<OrfisHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [obraPhotos, setObraPhotos] = useState<OrfisObraPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  // Load geocoded 2026 obras across Veracruz from the static statewide index (1 request instead of 212)
  useEffect(() => {
    let cancelled = false;
    if (selectedEjercicioId !== 14) {
      setAllObras([]);
      return;
    }
    loadStatewideObras2026().then((mapped) => {
      if (!cancelled) setAllObras(mapped);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedEjercicioId]);

  // Clear history table whenever the user switches municipality
  useEffect(() => {
    setHistoryRows([]);
    setHistoryLoading(false);
  }, [municipalityId]);

  useEffect(() => {
    if (!municipalityId) {
      setResumen(null);
      setPgiTechos([]);
      setError(null);
      return;
    }

    const enteId = provider.getExternalEntityId(municipalityId);
    if (!enteId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const techosPromise = provider.getProgramTechos
      ? provider.getProgramTechos(enteId, selectedEjercicioId).catch(() => [] as OrfisPgiTecho[])
      : Promise.resolve([] as OrfisPgiTecho[]);

    Promise.all([provider.getMunicipalitySummary(enteId, selectedEjercicioId), techosPromise])
      .then(([summary, techos]) => {
        if (cancelled) return;
        setResumen(summary);
        setPgiTechos(techos);
        setCountsByMuni((prev) => ({
          ...prev,
          [municipalityId]: {
            total: summary.registros,
            fisicas: summary.obrasFisicas,
            monto: summary.montoTotal,
          },
        }));
        setLastUpdatedLabel(
          new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(new Date())
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Error al consultar ORFIS');
        setResumen(null);
        setPgiTechos([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [municipalityId, selectedEjercicioId, provider]);

  const loadHistory = useCallback(
    async (slug: string) => {
      const enteId = provider.getExternalEntityId(slug);
      if (!enteId) return;
      setHistoryLoading(true);
      try {
        const results: OrfisHistoryRow[] = [];
        // Fetch 12 years in small gentle batches of 4 so ORFIS stays responsive
        for (let i = 0; i < ejercicios.length; i += 4) {
          const batch = ejercicios.slice(i, i + 4);
          const batchRes = await Promise.all(
            batch.map(async (ej) => {
              try {
                const summary = await provider.getMunicipalitySummary(enteId, ej.Id);
                return {
                  ejercicioId: ej.Id,
                  year: ej.Ds,
                  fisicas: summary.obrasFisicas,
                  total: summary.registros,
                  monto: summary.montoTotal,
                };
              } catch {
                return {
                  ejercicioId: ej.Id,
                  year: ej.Ds,
                  fisicas: 0,
                  total: 0,
                  monto: 0,
                };
              }
            })
          );
          results.push(...batchRes);
        }
        setHistoryRows(results);
      } finally {
        setHistoryLoading(false);
      }
    },
    [ejercicios, provider]
  );

  useEffect(() => {
    if (!selectedObraId || !provider.getWorkPhotos) {
      setObraPhotos([]);
      setPhotosLoading(false);
      return;
    }
    let cancelled = false;
    setPhotosLoading(true);
    provider
      .getWorkPhotos(selectedObraId)
      .then((photos) => {
        if (!cancelled) {
          const safePhotos = photos.filter((p) =>
            isAllowedHttpsUrl(p.url, ALLOWED_MEDIA_HOSTS.orfisPhotos)
          );
          setObraPhotos(safePhotos);
        }
      })
      .catch(() => {
        if (!cancelled) setObraPhotos([]);
      })
      .finally(() => {
        if (!cancelled) setPhotosLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedObraId, provider]);

  return {
    ejercicios,
    selectedEjercicioId,
    setSelectedEjercicioId,
    allObras,
    countsByMuni,
    lastUpdatedLabel,
    resumen,
    pgiTechos,
    loading,
    error,
    historyRows,
    historyLoading,
    loadHistory,
    obraPhotos,
    photosLoading,
  };
}
