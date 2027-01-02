import { useCallback, useEffect, useState } from 'react';
import { loadStateCatalog, type StateCatalog } from '../data/veracruzCatalog';

export function useVeracruzCatalog(stateCode = '30') {
  const [catalog, setCatalog] = useState<StateCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    loadStateCatalog(stateCode)
      .then((loaded) => {
        if (!cancelled) setCatalog(loaded);
      })
      .catch(() => {
        if (!cancelled) {
          setError('No se pudo cargar el catálogo de municipios de Veracruz.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [stateCode, attempt]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return { catalog, error, retry };
}
