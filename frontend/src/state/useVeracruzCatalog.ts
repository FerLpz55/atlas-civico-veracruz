import { useCallback, useEffect, useState } from 'react';
import { loadVeracruzCatalog } from '../data/veracruzCatalog';

export function useVeracruzCatalog(stateCode = '30') {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    loadVeracruzCatalog(stateCode)
      .then(() => {
        if (!cancelled) setReady(true);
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

  return { ready, error, retry };
}
