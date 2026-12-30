import { useCallback, useEffect, useState } from 'react';
import {
  ORFIS_EJERCICIOS_HISTORICOS,
  ORFIS_ENTE_IDS,
  orfis,
  resumir,
} from '../providers/orfisProvider';
import type {
  OrfisObra,
  OrfisObraPhoto,
  OrfisPgiTecho,
  OrfisResumen,
} from '../domain/types';
import { ALLOWED_MEDIA_HOSTS, isAllowedHttpsUrl } from '../utils/security';

const CORE_SLUGS = [
  'ciudad-mendoza',
  'nogales',
  'huiloapan',
  'rio-blanco',
  'orizaba',
  'ixtaczoquitlan',
];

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
    cachedObras2026Promise = fetch('/data/states/30/obras-2026.json')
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
              MunicipioId: ORFIS_ENTE_IDS[slug] ?? 0,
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
      .catch(() =>
        Promise.all(
          CORE_SLUGS.map((slug) => {
            const enteId = ORFIS_ENTE_IDS[slug];
            return orfis
              .obras(enteId, 14)
              .then((list) => list.filter((o) => o.Activo && o.EsObra && o.Lat && o.Lng))
              .catch(() => [] as OrfisObra[]);
          })
        ).then((groups) => groups.flat())
      );
  }
  return cachedObras2026Promise;
}

export function useOrfisData(
  municipalityId: string | null,
  selectedObraId: number | null,
  initialEjercicioId = 14
) {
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

  // Load all 4,689+ geocoded ORFIS 2026 obras across Veracruz from the static statewide index
  // so "Obras y puntos" shows clusters in ALL 212 municipalities immediately (1 request instead of 212!).
  // For historical years (2015–2025), selected municipality loads live on demand when clicked.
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

    const enteId = ORFIS_ENTE_IDS[municipalityId];
    if (!enteId) return;

    const ejObj =
      ORFIS_EJERCICIOS_HISTORICOS.find((e) => e.Id === selectedEjercicioId) ??
      ORFIS_EJERCICIOS_HISTORICOS[0];

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      orfis.obras(enteId, selectedEjercicioId),
      orfis.pgiTechos(enteId, selectedEjercicioId).catch(() => [] as OrfisPgiTecho[]),
    ])
      .then(([obras, techos]) => {
        if (cancelled) return;
        const summary = resumir(ejObj, obras);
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
  }, [municipalityId, selectedEjercicioId]);

  const loadHistory = useCallback(async (slug: string) => {
    const enteId = ORFIS_ENTE_IDS[slug];
    if (!enteId) return;
    setHistoryLoading(true);
    try {
      const results: OrfisHistoryRow[] = [];
      // Fetch 12 years in small gentle batches of 4 so ORFIS stays responsive
      for (let i = 0; i < ORFIS_EJERCICIOS_HISTORICOS.length; i += 4) {
        const batch = ORFIS_EJERCICIOS_HISTORICOS.slice(i, i + 4);
        const batchRes = await Promise.all(
          batch.map(async (ej) => {
            try {
              const obras = await orfis.obras(enteId, ej.Id);
              const activas = obras.filter((o) => o.Activo);
              return {
                ejercicioId: ej.Id,
                year: ej.Ds,
                fisicas: activas.filter((o) => o.EsObra).length,
                total: activas.length,
                monto: activas.reduce((s, o) => s + (o.MontoTotal || 0), 0),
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
  }, []);

  useEffect(() => {
    if (!selectedObraId) {
      setObraPhotos([]);
      setPhotosLoading(false);
      return;
    }
    let cancelled = false;
    setPhotosLoading(true);
    orfis
      .detalleObra(selectedObraId)
      .then((res) => {
        if (!cancelled) {
          const safePhotos = (res.photos ?? []).filter((p) =>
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
  }, [selectedObraId]);

  return {
    ejercicios: ORFIS_EJERCICIOS_HISTORICOS,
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
