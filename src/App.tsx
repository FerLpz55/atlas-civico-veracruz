import { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, HardHat, HelpCircle, Map as MapIcon } from 'lucide-react';
import { HelpTutorialDialog } from './components/HelpTutorialDialog';
import { LegalDialog } from './components/LegalDialog';
import {
  RewindSidebar,
  type MunicipalTab,
  type RegionalTab,
} from './components/RewindSidebar';
import {
  RegionMap3D,
  type FocusRequest,
  type MapLayerMode,
} from './components/RegionMap3D';
import {
  ORFIS_ENTE_IDS,
  ORFIS_PORTAL,
  obraLngLat,
  type OrfisObra,
} from './api/orfis';
import {
  MUNICIPALITIES,
  type MappedZone,
  type MunicipalityRecord,
  type SocialEvent2026,
} from './data/regionRewind2026';
import { useOrfisData } from './hooks/useOrfisData';
import { usePlacePhotos } from './hooks/usePlacePhotos';
import { useWeatherData } from './hooks/useWeatherData';

export function App() {
  const [panelOpen, setPanelOpen] = useState(true);
  const [is3D, setIs3D] = useState(true);
  const [showContours, setShowContours] = useState(true);
  const [showRainRadar, setShowRainRadar] = useState(false);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('zones');
  const [regionalTab, setRegionalTab] = useState<RegionalTab>('resumen');
  const [municipalTab, setMunicipalTab] = useState<MunicipalTab>('resumen');
  const [selectedMunicipality, setSelectedMunicipality] = useState<MunicipalityRecord | null>(
    null
  );
  const [selectedZone, setSelectedZone] = useState<MappedZone | null>(null);
  const [selectedOrfisObra, setSelectedOrfisObra] = useState<OrfisObra | null>(null);
  const [hoveredMunicipalityId, setHoveredMunicipalityId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const nonceRef = useRef(1);

  useEffect(() => {
    try {
      const legalSeen = window.localStorage.getItem('valle-orizaba:legal-accepted:v1');
      if (!legalSeen) {
        setLegalOpen(true);
        return;
      }
      const seen = window.localStorage.getItem('valle-orizaba:tutorial-seen:v1');
      if (!seen) {
        setHelpOpen(true);
      }
    } catch {
      // ignore storage access errors
    }
  }, []);

  const handleCloseLegal = useCallback(() => {
    setLegalOpen(false);
    try {
      window.localStorage.setItem('valle-orizaba:legal-accepted:v1', '1');
      const seen = window.localStorage.getItem('valle-orizaba:tutorial-seen:v1');
      if (!seen) {
        setHelpOpen(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleCloseHelp = useCallback(() => {
    setHelpOpen(false);
    try {
      window.localStorage.setItem('valle-orizaba:tutorial-seen:v1', '1');
    } catch {
      // ignore
    }
  }, []);

  const { getPhoto } = usePlacePhotos(MUNICIPALITIES, selectedMunicipality);
  const { weatherByMuni, rainTileUrl } = useWeatherData(showRainRadar);
  const orfisState = useOrfisData(
    selectedMunicipality?.id ?? null,
    selectedOrfisObra?.Id ?? null
  );

  const requestFocus = useCallback(
    (type: FocusRequest['type'], id?: string, coords?: [number, number]) => {
      nonceRef.current += 1;
      setFocusRequest({ type, id, coords, nonce: nonceRef.current });
    },
    []
  );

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
      const muni = MUNICIPALITIES.find((m) => m.id === zone.municipalityId) ?? null;
      if (muni) {
        setSelectedMunicipality(muni);
        setMunicipalTab('resumen');
      }
      requestFocus('zone', zone.id);
    },
    [layerMode, requestFocus]
  );

  const handleSelectOrfisObra = useCallback(
    (obra: OrfisObra | null) => {
      setPanelOpen(true);
      setSelectedZone(null);
      setSelectedOrfisObra(obra);
      if (!obra) return;
      const slugEntry = Object.entries(ORFIS_ENTE_IDS).find(
        ([, enteId]) => enteId === obra.MunicipioId
      );
      if (slugEntry) {
        const muni = MUNICIPALITIES.find((m) => m.id === slugEntry[0]) ?? null;
        if (muni) setSelectedMunicipality(muni);
      }
      setMunicipalTab('informe');
      const coords = obraLngLat(obra);
      if (coords) {
        requestFocus('point', String(obra.Id), coords);
      }
    },
    [requestFocus]
  );

  const handleSelectEvent = useCallback(
    (event: SocialEvent2026) => {
      setPanelOpen(true);
      setHoveredMunicipalityId(null);
      setSelectedZone(null);
      setSelectedOrfisObra(null);
      const muni = MUNICIPALITIES.find((m) => m.id === event.municipalityId) ?? null;
      if (muni) {
        setSelectedMunicipality(muni);
        setMunicipalTab('resumen');
      }
      requestFocus('point', event.id, event.coords);
    },
    [requestFocus]
  );

  const handleResetRegion = useCallback(() => {
    setSelectedMunicipality(null);
    setSelectedZone(null);
    setSelectedOrfisObra(null);
    setHoveredMunicipalityId(null);
    requestFocus('region');
  }, [requestFocus]);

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
        if (!selectedMunicipality) {
          const defaultMuni =
            MUNICIPALITIES.find((m) => m.id === 'orizaba') ?? MUNICIPALITIES[0];
          setSelectedMunicipality(defaultMuni);
          requestFocus('municipality', defaultMuni.id);
        }
        setMunicipalTab('informe');
      }
    },
    [requestFocus, selectedMunicipality]
  );

  const mobileActive: 'mapa' | 'municipios' | 'obras' = !panelOpen
    ? 'mapa'
    : selectedMunicipality && municipalTab === 'informe'
      ? 'obras'
      : 'municipios';

  return (
    <main className="gm-app">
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

      <RewindSidebar
        panelOpen={panelOpen}
        sheetExpanded={sheetExpanded}
        onToggleSheetExpand={() => setSheetExpanded((v) => !v)}
        regionalTab={regionalTab}
        municipalTab={municipalTab}
        selectedMunicipality={selectedMunicipality}
        selectedZone={selectedZone}
        selectedOrfisObra={selectedOrfisObra}
        orfisResumen={orfisState.resumen}
        orfisPgiTechos={orfisState.pgiTechos}
        orfisObraPhotos={orfisState.obraPhotos}
        orfisPhotosLoading={orfisState.photosLoading}
        orfisLoading={orfisState.loading}
        orfisError={orfisState.error}
        orfisPortalUrl={ORFIS_PORTAL}
        hoveredMunicipalityId={hoveredMunicipalityId}
        weatherByMuni={weatherByMuni}
        getPhoto={getPhoto}
        onTogglePanel={() => setPanelOpen((v) => !v)}
        onHoverMunicipality={setHoveredMunicipalityId}
        onChangeRegionalTab={setRegionalTab}
        onChangeMunicipalTab={setMunicipalTab}
        onSelectMunicipality={handleSelectMunicipality}
        onSelectZone={handleSelectZone}
        onSelectEvent={handleSelectEvent}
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
          <MapIcon size={20} strokeWidth={mobileActive === 'mapa' ? 2.2 : 1.8} aria-hidden="true" />
          <span>Mapa</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileActive === 'municipios' ? 'is-active' : ''}`}
          aria-current={mobileActive === 'municipios' ? 'page' : undefined}
          onClick={() => handleMobileTab('municipios')}
        >
          <Building2 size={20} strokeWidth={mobileActive === 'municipios' ? 2.2 : 1.8} aria-hidden="true" />
          <span>Municipios</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileActive === 'obras' ? 'is-active' : ''}`}
          aria-current={mobileActive === 'obras' ? 'page' : undefined}
          onClick={() => handleMobileTab('obras')}
        >
          <HardHat size={20} strokeWidth={mobileActive === 'obras' ? 2.2 : 1.8} aria-hidden="true" />
          <span>Obras</span>
        </button>

        <button
          type="button"
          className="mobile-nav-btn"
          onClick={() => handleMobileTab('ayuda')}
        >
          <HelpCircle size={20} strokeWidth={1.8} aria-hidden="true" />
          <span>Ayuda</span>
        </button>
      </nav>
    </main>
  );
}

export default App;
