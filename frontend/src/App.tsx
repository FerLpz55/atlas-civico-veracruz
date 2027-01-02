import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HelpTutorialDialog } from './components/HelpTutorialDialog';
import { LegalDialog } from './components/LegalDialog';
import {
  AtlasSidebar,
  type MunicipalTab,
  type RegionalTab,
} from './components/AtlasSidebar';
import {
  RegionMap3D,
  type FocusRequest,
  type MapLayerMode,
} from './components/RegionMap3D';
import { getAuditProvider } from './providers/registry';
import { obraLngLat, type OrfisObra } from './domain/types';
import type { MappedZone, MunicipalityRecord } from './data/veracruzCatalog';
import { useVeracruzCatalog } from './state/useVeracruzCatalog';
import { CatalogProvider, useCatalog } from './state/CatalogContext';
import { useOrfisData } from './state/useOrfisData';
import { usePlacePhotos } from './state/usePlacePhotos';
import { useWeatherData } from './state/useWeatherData';
import { useVeracruzStats } from './state/useVeracruzStats';
import { usePovertyData } from './state/usePovertyData';
import { useUrlSync } from './state/useUrlSync';
import {
  DEFAULT_EJERCICIO_ID,
  parseInitialUrlState,
} from './utils/urlState';
import {
  STORAGE_KEYS,
  getStorageFlag,
  migrateLegacyStorageKeys,
  setStorageFlag,
} from './utils/storage';

function readBootUrlState(validMuniIds: ReadonlySet<string>) {
  if (typeof window === 'undefined') {
    return {
      municipalityId: null,
      ejercicioId: DEFAULT_EJERCICIO_ID,
      pendingObraId: null,
      needsNormalization: false,
    };
  }
  const ejercicios = getAuditProvider('30')
    .getFiscalYears()
    .map((y) => ({ Id: Number(y.id), Ds: y.label }));
  return parseInitialUrlState(
    window.location.search,
    window.location.pathname,
    validMuniIds,
    ejercicios
  );
}

function AtlasApp() {
  const auditProvider = useMemo(() => getAuditProvider('30'), []);
  const catalog = useCatalog();
  const validMuniIds = useMemo(() => new Set(catalog.byId.keys()), [catalog]);
  const bootUrlRef = useRef<ReturnType<typeof readBootUrlState> | null>(null);
  if (bootUrlRef.current === null) {
    bootUrlRef.current = readBootUrlState(validMuniIds);
  }
  const bootUrl = bootUrlRef.current;

  const initialMuni = useMemo(
    () =>
      bootUrl.municipalityId
        ? catalog.byId.get(bootUrl.municipalityId) ?? null
        : null,
    [bootUrl.municipalityId, catalog]
  );

  const [panelOpen, setPanelOpen] = useState(true);
  const [is3D, setIs3D] = useState(true);
  const [showContours, setShowContours] = useState(true);
  const [showRainRadar, setShowRainRadar] = useState(false);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('choropleth');
  const [regionalTab, setRegionalTab] = useState<RegionalTab>('resumen');
  const [municipalTab, setMunicipalTab] = useState<MunicipalTab>(
    bootUrl.pendingObraId !== null ? 'informe' : 'resumen'
  );
  const [selectedMunicipality, setSelectedMunicipality] = useState<MunicipalityRecord | null>(
    initialMuni
  );
  const [selectedZone, setSelectedZone] = useState<MappedZone | null>(null);
  const [selectedOrfisObra, setSelectedOrfisObra] = useState<OrfisObra | null>(null);
  const [hoveredMunicipalityId, setHoveredMunicipalityId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(() =>
    initialMuni ? { type: 'municipality', id: initialMuni.id, nonce: 1 } : null
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const nonceRef = useRef(1);

  useEffect(() => {
    migrateLegacyStorageKeys();
    if (!getStorageFlag(STORAGE_KEYS.legalAccepted)) {
      setLegalOpen(true);
      return;
    }
    if (!getStorageFlag(STORAGE_KEYS.tutorialSeen)) {
      setHelpOpen(true);
    }
  }, []);

  const handleCloseLegal = useCallback(() => {
    setLegalOpen(false);
    setStorageFlag(STORAGE_KEYS.legalAccepted);
    if (!getStorageFlag(STORAGE_KEYS.tutorialSeen)) {
      setHelpOpen(true);
    }
  }, []);

  const handleCloseHelp = useCallback(() => {
    setHelpOpen(false);
    setStorageFlag(STORAGE_KEYS.tutorialSeen);
  }, []);

  const { getPhoto } = usePlacePhotos(catalog.municipalities, selectedMunicipality);
  const { weatherByMuni, rainTileUrl } = useWeatherData(catalog.municipalities, showRainRadar, selectedMunicipality);
  const veracruzStats = useVeracruzStats();
  const povertyStats = usePovertyData();
  const orfisState = useOrfisData(
    selectedMunicipality?.id ?? null,
    selectedOrfisObra?.Id ?? null,
    bootUrl.ejercicioId
  );

  const requestFocus = useCallback(
    (type: FocusRequest['type'], id?: string, coords?: [number, number]) => {
      nonceRef.current += 1;
      setFocusRequest({ type, id, coords, nonce: nonceRef.current });
    },
    []
  );

  useUrlSync({
    initialPendingObraId: bootUrl.pendingObraId,
    initialNeedsNormalization: bootUrl.needsNormalization,
    ejercicios: orfisState.ejercicios,
    selectedEjercicioId: orfisState.selectedEjercicioId,
    selectedMunicipality,
    selectedOrfisObra,
    allObras: orfisState.allObras,
    orfisResumen: orfisState.resumen,
    orfisLoading: orfisState.loading,
    validMuniIds,
    municipalitiesById: catalog.byId,
    setSelectedMunicipality,
    setSelectedEjercicioId: orfisState.setSelectedEjercicioId,
    setSelectedOrfisObra,
    setMunicipalTab,
    setPanelOpen,
    requestFocus,
  });

  const handleSelectMunicipality = useCallback(
    (muni: MunicipalityRecord) => {
      setPanelOpen(true);
      setHoveredMunicipalityId(null);
      setSelectedZone(null);
      setSelectedOrfisObra(null);
      setSelectedMunicipality(muni);
      setMunicipalTab('resumen');
      requestFocus('municipality', muni.id);
    },
    [requestFocus]
  );

  const handleSelectZone = useCallback(
    (zone: MappedZone) => {
      setPanelOpen(true);
      setHoveredMunicipalityId(null);
      setSelectedOrfisObra(null);
      if (layerMode === 'boundaries') {
        setLayerMode('zones');
      }
      setSelectedZone(zone);
      const muni = catalog.byId.get(zone.municipalityId) ?? null;
      if (muni) {
        setSelectedMunicipality(muni);
        setMunicipalTab('resumen');
      }
      requestFocus('zone', zone.id);
    },
    [catalog, layerMode, requestFocus]
  );

  const handleSelectOrfisObra = useCallback(
    (obra: OrfisObra | null) => {
      setPanelOpen(true);
      setSelectedZone(null);
      setSelectedOrfisObra(obra);
      if (!obra) return;
      const slug = auditProvider.getMunicipalitySlugByExternalId(obra.MunicipioId);
      if (slug) {
        const muni = catalog.byId.get(slug) ?? null;
        if (muni) setSelectedMunicipality(muni);
      }
      setMunicipalTab('informe');
      const coords = obraLngLat(obra);
      if (coords) {
        if (typeof window !== 'undefined' && window.innerWidth <= 860) {
          setSheetExpanded(false);
        }
        requestFocus('point', String(obra.Id), coords);
      }
    },
    [auditProvider, catalog, requestFocus]
  );

  const handleChangeOrfisEjercicio = useCallback(
    (id: number) => {
      setSelectedOrfisObra(null);
      orfisState.setSelectedEjercicioId(id);
    },
    [orfisState.setSelectedEjercicioId]
  );

  const handleResetRegion = useCallback(() => {
    setSelectedMunicipality(null);
    setSelectedZone(null);
    setSelectedOrfisObra(null);
    setHoveredMunicipalityId(null);
    orfisState.setSelectedEjercicioId(DEFAULT_EJERCICIO_ID);
    requestFocus('region');
  }, [requestFocus, orfisState.setSelectedEjercicioId]);

  const handleMobileTab = useCallback(
    (target: 'mapa' | 'municipios' | 'obras' | 'ayuda') => {
      if (target === 'ayuda') {
        setHelpOpen(true);
        return;
      }
      if (target === 'mapa') {
        setPanelOpen(false);
        setSheetExpanded(false);
        return;
      }
      if (target === 'municipios') {
        setPanelOpen(true);
        setSheetExpanded(false);
        if (selectedMunicipality) {
          setMunicipalTab('resumen');
        } else {
          setRegionalTab('resumen');
        }
        return;
      }
      if (target === 'obras') {
        setPanelOpen(true);
        setSheetExpanded(false);
        if (selectedMunicipality) {
          setMunicipalTab('informe');
        } else {
          setRegionalTab('cifras');
        }
      }
    },
    [selectedMunicipality]
  );

  const mobileActive: 'mapa' | 'municipios' | 'obras' = !panelOpen
    ? 'mapa'
    : (selectedMunicipality && municipalTab === 'informe') ||
        (!selectedMunicipality && regionalTab === 'cifras')
      ? 'obras'
      : 'municipios';

  return (
    <main className="gm-app">
      <ErrorBoundary variant="map">
        <RegionMap3D
          is3D={is3D}
          showContours={showContours}
          showRainRadar={showRainRadar}
          rainTileUrl={rainTileUrl}
          panelOpen={panelOpen}
          layerMode={layerMode}
          selectedMunicipality={selectedMunicipality}
          selectedZone={selectedZone}
          orfisResumen={orfisState.resumen}
          allOrfisObras={orfisState.allObras}
          selectedOrfisObra={selectedOrfisObra}
          veracruzStats={veracruzStats}
          povertyStats={povertyStats}
          focusRequest={focusRequest}
          hoveredMunicipalityId={hoveredMunicipalityId}
          onToggle3D={() => setIs3D((v) => !v)}
          onToggleContours={() => setShowContours((v) => !v)}
          onToggleRainRadar={() => setShowRainRadar((v) => !v)}
          onOpenHelp={() => setHelpOpen(true)}
          onChangeLayerMode={setLayerMode}
          onResetRegion={handleResetRegion}
          onSelectMunicipality={handleSelectMunicipality}
          onSelectZone={handleSelectZone}
          onSelectOrfisObra={handleSelectOrfisObra}
        />
      </ErrorBoundary>

      <AtlasSidebar
        panelOpen={panelOpen}
        sheetExpanded={sheetExpanded}
        onToggleSheetExpand={() => setSheetExpanded((v) => !v)}
        regionalTab={regionalTab}
        municipalTab={municipalTab}
        selectedMunicipality={selectedMunicipality}
        selectedZone={selectedZone}
        selectedOrfisObra={selectedOrfisObra}
        orfisEjercicios={orfisState.ejercicios}
        orfisEjercicioId={orfisState.selectedEjercicioId}
        orfisResumen={orfisState.resumen}
        orfisCountsByMuni={orfisState.countsByMuni}
        orfisLastUpdated={orfisState.lastUpdatedLabel}
        orfisPgiTechos={orfisState.pgiTechos}
        orfisHistoryRows={orfisState.historyRows}
        orfisHistoryLoading={orfisState.historyLoading}
        onChangeOrfisEjercicio={handleChangeOrfisEjercicio}
        onLoadOrfisHistory={orfisState.loadHistory}
        orfisObraPhotos={orfisState.obraPhotos}
        orfisPhotosLoading={orfisState.photosLoading}
        orfisLoading={orfisState.loading}
        orfisError={orfisState.error}
        orfisPortalUrl={auditProvider.getPortalUrl()}
        hoveredMunicipalityId={hoveredMunicipalityId}
        weatherByMuni={weatherByMuni}
        veracruzStats={veracruzStats}
        povertyStats={povertyStats}
        getPhoto={getPhoto}
        onTogglePanel={() => setPanelOpen((v) => !v)}
        onHoverMunicipality={setHoveredMunicipalityId}
        onChangeRegionalTab={setRegionalTab}
        onChangeMunicipalTab={setMunicipalTab}
        onSelectMunicipality={handleSelectMunicipality}
        onSelectZone={handleSelectZone}
        onSelectOrfisObra={handleSelectOrfisObra}
        onOpenLegal={() => setLegalOpen(true)}
        onResetRegion={handleResetRegion}
      />

      <HelpTutorialDialog open={helpOpen} onClose={handleCloseHelp} />
      <LegalDialog open={legalOpen} onClose={handleCloseLegal} />

      {/* Mobile-only thumb-friendly bottom navigation bar (<= 860px) */}
      <nav className="mobile-bottom-nav" aria-label="Navegación principal">
        <button
          type="button"
          className={`mobile-nav-btn ${mobileActive === 'mapa' ? 'is-active' : ''}`}
          aria-current={mobileActive === 'mapa' ? 'page' : undefined}
          onClick={() => handleMobileTab('mapa')}
        >
          <Icon name="map" size={21} filled={mobileActive === 'mapa'} />
          <span>Mapa</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileActive === 'municipios' ? 'is-active' : ''}`}
          aria-current={mobileActive === 'municipios' ? 'page' : undefined}
          onClick={() => handleMobileTab('municipios')}
        >
          <Icon name="location_city" size={21} filled={mobileActive === 'municipios'} />
          <span>Municipios</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileActive === 'obras' ? 'is-active' : ''}`}
          aria-current={mobileActive === 'obras' ? 'page' : undefined}
          onClick={() => handleMobileTab('obras')}
        >
          <Icon name="construction" size={21} filled={mobileActive === 'obras'} />
          <span>{selectedMunicipality ? 'Obras' : 'Cifras'}</span>
        </button>

        <button
          type="button"
          className="mobile-nav-btn"
          onClick={() => handleMobileTab('ayuda')}
        >
          <Icon name="help" size={21} />
          <span>Ayuda</span>
        </button>
      </nav>
    </main>
  );
}

export function App() {
  const { catalog, error, retry } = useVeracruzCatalog('30');

  if (error) {
    return (
      <main className="error-boundary-shell" role="alert">
        <div className="error-boundary-card">
          <h1>No se pudo cargar el visor</h1>
          <p>{error}</p>
          <div className="error-boundary-actions">
            <button type="button" className="error-boundary-btn" onClick={retry}>
              Reintentar
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!catalog) {
    return (
      <main className="error-boundary-shell" aria-busy="true">
        <div className="error-boundary-card">
          <p>Cargando catálogo municipal de Veracruz…</p>
        </div>
      </main>
    );
  }

  return (
    <CatalogProvider catalog={catalog}>
      <AtlasApp />
    </CatalogProvider>
  );
}

export default App;
