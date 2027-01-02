import { useEffect, useRef } from 'react';
import { getAuditProvider } from '../providers/registry';
import { obraLngLat, type OrfisEjercicio, type OrfisObra, type OrfisResumen } from '../domain/types';
import type { MunicipalityRecord } from '../data/veracruzCatalog';
import type { MunicipalTab } from '../components/AtlasSidebar';
import type { FocusRequest } from '../components/RegionMap3D';
import { buildCanonicalUrl, parseInitialUrlState } from '../utils/urlState';

interface UseUrlSyncOptions {
  initialPendingObraId: number | null;
  initialNeedsNormalization: boolean;
  ejercicios: readonly OrfisEjercicio[];
  selectedEjercicioId: number;
  selectedMunicipality: MunicipalityRecord | null;
  selectedOrfisObra: OrfisObra | null;
  allObras: OrfisObra[];
  orfisResumen: OrfisResumen | null;
  orfisLoading: boolean;
  validMuniIds: ReadonlySet<string>;
  municipalitiesById: ReadonlyMap<string, MunicipalityRecord>;
  setSelectedMunicipality: (muni: MunicipalityRecord | null) => void;
  setSelectedEjercicioId: (id: number) => void;
  setSelectedOrfisObra: (obra: OrfisObra | null) => void;
  setMunicipalTab: (tab: MunicipalTab) => void;
  setPanelOpen: (open: boolean) => void;
  requestFocus: (type: FocusRequest['type'], id?: string, coords?: [number, number]) => void;
}

export function useUrlSync({
  initialPendingObraId,
  initialNeedsNormalization,
  ejercicios,
  selectedEjercicioId,
  selectedMunicipality,
  selectedOrfisObra,
  allObras,
  orfisResumen,
  orfisLoading,
  validMuniIds,
  municipalitiesById,
  setSelectedMunicipality,
  setSelectedEjercicioId,
  setSelectedOrfisObra,
  setMunicipalTab,
  setPanelOpen,
  requestFocus,
}: UseUrlSyncOptions) {
  const pendingObraIdRef = useRef<number | null>(initialPendingObraId);
  const fromPopStateRef = useRef(false);
  const lastWrittenUrlRef = useRef<string | null>(null);
  const normalizedRef = useRef(false);

  // Normalize invalid SPA pathnames (e.g. /admin, /no-existe) or invalid params on mount only
  useEffect(() => {
    if (normalizedRef.current) return;
    normalizedRef.current = true;
    if (!initialNeedsNormalization) return;
    try {
      const activeYear = ejercicios.find((e) => e.Id === selectedEjercicioId)?.Ds;
      const nextUrl = buildCanonicalUrl(window.location.href, {
        municipalityId: selectedMunicipality?.id ?? null,
        yearLabel: activeYear,
        obraId: pendingObraIdRef.current ?? selectedOrfisObra?.Id ?? null,
      });
      window.history.replaceState(null, '', nextUrl);
      lastWrittenUrlRef.current = nextUrl;
    } catch {
      // ignore history errors
    }
  }, []);

  // Resolve pending ?obra=<id> from municipal summary (supports historical years) or statewide 2026 index
  useEffect(() => {
    const targetId = pendingObraIdRef.current;
    if (targetId === null) return;

    const clearUnmatchedPendingObra = () => {
      pendingObraIdRef.current = null;
      try {
        const activeYear = ejercicios.find((e) => e.Id === selectedEjercicioId)?.Ds;
        const cleanUrl = buildCanonicalUrl(window.location.href, {
          municipalityId: selectedMunicipality?.id ?? null,
          yearLabel: activeYear,
          obraId: null,
        });
        window.history.replaceState(null, '', cleanUrl);
        lastWrittenUrlRef.current = cleanUrl;
      } catch {
        // ignore history errors
      }
    };

    let match: OrfisObra | undefined;
    if (
      selectedMunicipality &&
      orfisResumen &&
      orfisResumen.ejercicio.Id === selectedEjercicioId
    ) {
      match = orfisResumen.obras.find((o) => o.Id === targetId);
      if (!match && !orfisLoading) {
        clearUnmatchedPendingObra();
        return;
      }
    } else if (!selectedMunicipality && allObras.length > 0) {
      match = allObras.find((o) => o.Id === targetId);
      if (!match) {
        clearUnmatchedPendingObra();
        return;
      }
    }

    if (!match) return;
    pendingObraIdRef.current = null;

    if (!selectedMunicipality) {
      const slug = getAuditProvider('30').getMunicipalitySlugByExternalId(match.MunicipioId);
      if (slug) {
        const muni = municipalitiesById.get(slug) ?? null;
        if (muni) setSelectedMunicipality(muni);
      }
    }

    setPanelOpen(true);
    setSelectedOrfisObra(match);
    setMunicipalTab('informe');
    const coords = obraLngLat(match);
    if (coords) requestFocus('point', String(match.Id), coords);
  }, [
    allObras,
    municipalitiesById,
    orfisLoading,
    orfisResumen,
    requestFocus,
    selectedEjercicioId,
    selectedMunicipality,
    setMunicipalTab,
    setPanelOpen,
    setSelectedMunicipality,
    setSelectedOrfisObra,
  ]);

  // Keep shareable URL in sync (uses pushState on navigation, preserves pending ?obra=)
  useEffect(() => {
    try {
      const activeYear = ejercicios.find((e) => e.Id === selectedEjercicioId)?.Ds;
      const effectiveObraId = pendingObraIdRef.current ?? selectedOrfisObra?.Id ?? null;
      const nextUrl = buildCanonicalUrl(window.location.href, {
        municipalityId: selectedMunicipality?.id ?? null,
        yearLabel: activeYear,
        obraId: effectiveObraId,
      });

      if (nextUrl === window.location.href) {
        lastWrittenUrlRef.current = nextUrl;
        fromPopStateRef.current = false;
        return;
      }

      if (fromPopStateRef.current || lastWrittenUrlRef.current === null) {
        window.history.replaceState(null, '', nextUrl);
      } else {
        window.history.pushState(null, '', nextUrl);
      }
      lastWrittenUrlRef.current = nextUrl;
      fromPopStateRef.current = false;
    } catch {
      // ignore history errors
    }
  }, [ejercicios, selectedEjercicioId, selectedMunicipality, selectedOrfisObra]);

  // Restore state on browser Back / Forward
  useEffect(() => {
    const onPopState = () => {
      fromPopStateRef.current = true;
      const parsed = parseInitialUrlState(
        window.location.search,
        window.location.pathname,
        validMuniIds,
        ejercicios
      );
      setSelectedEjercicioId(parsed.ejercicioId);
      pendingObraIdRef.current = parsed.pendingObraId;
      if (parsed.pendingObraId === null) {
        setSelectedOrfisObra(null);
      }
      if (parsed.municipalityId) {
        const muni = municipalitiesById.get(parsed.municipalityId) ?? null;
        setSelectedMunicipality(muni);
        if (muni) {
          setPanelOpen(true);
          if (parsed.pendingObraId === null) {
            setMunicipalTab('resumen');
            requestFocus('municipality', muni.id);
          }
        }
      } else {
        setSelectedMunicipality(null);
        setSelectedOrfisObra(null);
        requestFocus('region');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    ejercicios,
    municipalitiesById,
    requestFocus,
    setMunicipalTab,
    setPanelOpen,
    setSelectedEjercicioId,
    setSelectedMunicipality,
    setSelectedOrfisObra,
    validMuniIds,
  ]);
}
