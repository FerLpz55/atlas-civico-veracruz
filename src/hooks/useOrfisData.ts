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

export function useOrfisData(
  municipalityId: string | null,
  selectedObraId: number | null
) {
  const [allObras, setAllObras] = useState<OrfisObra[]>([]);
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
    const enteIds = Object.values(ORFIS_ENTE_IDS);
    Promise.all(
      enteIds.map((enteId) =>
        orfis.obras(enteId, ORFIS_EJERCICIO_2026.Id).catch(() => [] as OrfisObra[])
      )
    ).then((groups) => {
      if (cancelled) return;
      const merged = groups
        .flat()
        .filter((o) => o.Activo && o.EsObra && o.Lat && o.Lng && o.Lat !== 0 && o.Lng !== 0);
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
    resumen,
    pgiTechos,
    loading,
    error,
    obraPhotos,
    photosLoading,
  };
}
