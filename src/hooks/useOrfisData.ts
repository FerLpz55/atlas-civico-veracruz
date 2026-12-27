import { useEffect, useState } from 'react';
import {
  ORFIS_ENTE_IDS,
  orfis,
  resumir,
  type OrfisEjercicio,
  type OrfisObra,
  type OrfisObraPhoto,
  type OrfisPgiTecho,
  type OrfisResumen,
} from '../api/orfis';

const ORFIS_EJERCICIO_2026: OrfisEjercicio = { Id: 14, Ds: '2026' };

export interface OrfisMuniCount {
  total: number;
  fisicas: number;
  monto: number;
}

export function useOrfisData(
  municipalityId: string | null,
  selectedObraId: number | null
) {
  const [allObras, setAllObras] = useState<OrfisObra[]>([]);
  const [countsByMuni, setCountsByMuni] = useState<Record<string, OrfisMuniCount>>({});
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string | null>(null);
  const [resumen, setResumen] = useState<OrfisResumen | null>(null);
  const [pgiTechos, setPgiTechos] = useState<OrfisPgiTecho[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [obraPhotos, setObraPhotos] = useState<OrfisObraPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  // Preload 2026 ORFIS obras for all 6 municipalities so map points appear immediately
  // in "Lugares y obras" even before drilling into a single municipality.
  useEffect(() => {
    let cancelled = false;
    const entries = Object.entries(ORFIS_ENTE_IDS);
    Promise.all(
      entries.map(([slug, enteId]) =>
        orfis
          .obras(enteId, ORFIS_EJERCICIO_2026.Id)
          .then((list) => ({ slug, list }))
          .catch(() => ({ slug, list: [] as OrfisObra[] }))
      )
    ).then((groups) => {
      if (cancelled) return;
      const nextCounts: Record<string, OrfisMuniCount> = {};
      const merged: OrfisObra[] = [];
      for (const { slug, list } of groups) {
        const activas = list.filter((o) => o.Activo);
        nextCounts[slug] = {
          total: activas.length,
          fisicas: activas.filter((o) => o.EsObra).length,
          monto: activas.reduce((s, o) => s + (o.MontoTotal || 0), 0),
        };
        for (const o of activas) {
          if (o.EsObra && o.Lat && o.Lng && o.Lat !== 0 && o.Lng !== 0) {
            merged.push(o);
          }
        }
      }
      setCountsByMuni(nextCounts);
      setAllObras(merged);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!municipalityId) {
      setResumen(null);
      setPgiTechos([]);
      setError(null);
      return;
    }

    const enteId = ORFIS_ENTE_IDS[municipalityId];
    if (!enteId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      orfis.obras(enteId, ORFIS_EJERCICIO_2026.Id),
      orfis.pgiTechos(enteId, ORFIS_EJERCICIO_2026.Id).catch(() => [] as OrfisPgiTecho[]),
    ])
      .then(([obras, techos]) => {
        if (cancelled) return;
        setResumen(resumir(ORFIS_EJERCICIO_2026, obras));
        setPgiTechos(techos);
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
  }, [municipalityId]);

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
        if (!cancelled) setObraPhotos(res.photos ?? []);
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
    allObras,
    countsByMuni,
    lastUpdatedLabel,
    resumen,
    pgiTechos,
    loading,
    error,
    obraPhotos,
    photosLoading,
  };
}
