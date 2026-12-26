import { useEffect, useState } from 'react';
import {
  ORFIS_ENTE_IDS,
  orfis,
  resumir,
  type OrfisEjercicio,
  type OrfisObraPhoto,
  type OrfisPgiTecho,
  type OrfisResumen,
} from '../api/orfis';

export function useOrfisData(
  municipalityId: string | null,
  selectedObraId: number | null
) {
  const [ejercicios, setEjercicios] = useState<OrfisEjercicio[]>([]);
  const [selectedEjercicioId, setSelectedEjercicioId] = useState<number>(14); // 2026
  const [resumen, setResumen] = useState<OrfisResumen | null>(null);
  const [pgiTechos, setPgiTechos] = useState<OrfisPgiTecho[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [obraPhotos, setObraPhotos] = useState<OrfisObraPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    orfis
      .ejercicios()
      .then((list) => {
        if (cancelled) return;
        setEjercicios(list);
        if (list.length > 0 && !list.some((e) => e.Id === selectedEjercicioId)) {
          setSelectedEjercicioId(list[0].Id);
        }
      })
      .catch(() => {
        // Silent fallback
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEjercicioId]);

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

    const ejObj =
      ejercicios.find((e) => e.Id === selectedEjercicioId) ?? {
        Id: selectedEjercicioId,
        Ds: selectedEjercicioId === 14 ? '2026' : String(selectedEjercicioId),
      };

    Promise.all([
      orfis.obras(enteId, selectedEjercicioId),
      orfis.pgiTechos(enteId, selectedEjercicioId).catch(() => [] as OrfisPgiTecho[]),
    ])
      .then(([obras, techos]) => {
        if (cancelled) return;
        setResumen(resumir(ejObj, obras));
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
  }, [municipalityId, selectedEjercicioId, ejercicios]);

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
    ejercicios,
    selectedEjercicioId,
    setSelectedEjercicioId,
    resumen,
    pgiTechos,
    loading,
    error,
    obraPhotos,
    photosLoading,
  };
}
