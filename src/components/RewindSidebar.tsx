import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import type {
  OrfisEjercicio,
  OrfisObra,
  OrfisObraPhoto,
  OrfisPgiTecho,
  OrfisResumen,
} from '../api/orfis';
import {
  CORRIDOR_SUMMARY,
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  THEME_META,
  type MappedZone,
  type MunicipalityRecord,
} from '../data/regionRewind2026';
import type { PlacePhoto } from '../hooks/usePlacePhotos';
import type { OrfisHistoryRow, OrfisMuniCount } from '../hooks/useOrfisData';
import type { MunicipalityWeather } from '../hooks/useWeatherData';
import type { VeracruzDataset } from './VeracruzAnalytics';
import type { VeracruzPovertyDataset } from '../hooks/usePovertyData';
import { MunicipalPanel } from './sidebar/MunicipalPanel';
import { OrfisLightboxDialog } from './sidebar/OrfisLightboxDialog';
import { RegionalPanel } from './sidebar/RegionalPanel';
import {
  MUNICIPAL_TABS,
  REGIONAL_TABS,
  intFmt,
  type MunicipalTab,
  type RegionalTab,
} from './sidebar/types';

export type { MunicipalTab, RegionalTab };

interface GoogleMapsPanelProps {
  panelOpen: boolean;
  sheetExpanded?: boolean;
  onToggleSheetExpand?: () => void;
  regionalTab: RegionalTab;
  municipalTab: MunicipalTab;
  selectedMunicipality: MunicipalityRecord | null;
  selectedZone: MappedZone | null;
  selectedOrfisObra: OrfisObra | null;
  orfisEjercicios: OrfisEjercicio[];
  orfisEjercicioId: number;
  orfisResumen: OrfisResumen | null;
  orfisCountsByMuni: Record<string, OrfisMuniCount>;
  orfisLastUpdated: string | null;
  orfisPgiTechos: OrfisPgiTecho[];
  orfisObraPhotos: OrfisObraPhoto[];
  orfisPhotosLoading: boolean;
  orfisLoading: boolean;
  orfisError: string | null;
  orfisPortalUrl: string;
  orfisHistoryRows: OrfisHistoryRow[];
  orfisHistoryLoading: boolean;
  hoveredMunicipalityId: string | null;
  weatherByMuni: Record<string, MunicipalityWeather>;
  veracruzStats?: VeracruzDataset | null;
  povertyStats?: VeracruzPovertyDataset | null;
  getPhoto: (muniId: string) => PlacePhoto | null;
  onTogglePanel: () => void;
  onHoverMunicipality: (id: string | null) => void;
  onChangeRegionalTab: (tab: RegionalTab) => void;
  onChangeMunicipalTab: (tab: MunicipalTab) => void;
  onChangeOrfisEjercicio: (id: number) => void;
  onLoadOrfisHistory: (municipalityId: string) => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onSelectZone: (zone: MappedZone) => void;
  onSelectOrfisObra: (obra: OrfisObra | null) => void;
  onOpenLegal: () => void;
  onResetRegion: () => void;
}

export function RewindSidebar(props: GoogleMapsPanelProps) {
  const {
    panelOpen,
    sheetExpanded = false,
    onToggleSheetExpand,
    regionalTab,
    municipalTab,
    selectedMunicipality,
    weatherByMuni,
    getPhoto,
    onTogglePanel,
    onChangeRegionalTab,
    onChangeMunicipalTab,
    onSelectMunicipality,
    onSelectZone,
    onResetRegion,
  } = props;

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    startY: 0,
    startTime: 0,
    lastY: 0,
    fromScrollTop: false,
    moved: false,
  });

  const isMobileViewport = () => typeof window !== 'undefined' && window.innerWidth <= 860;

  const beginSheetDrag = useCallback((clientY: number, fromScrollTop: boolean) => {
    if (!isMobileViewport() || !panelRef.current) return;
    dragStateRef.current = {
      active: true,
      startY: clientY,
      startTime: performance.now(),
      lastY: clientY,
      fromScrollTop,
      moved: false,
    };
  }, []);

  const rafRef = useRef<number | null>(null);
  const moveSheetDrag = useCallback(
    (clientY: number) => {
      const st = dragStateRef.current;
      const panel = panelRef.current;
      if (!st.active || !panel) return;
      const dy = clientY - st.startY;
      if (st.fromScrollTop && dy <= 0) {
        panel.classList.remove('is-dragging');
        panel.style.transform = '';
        return;
      }
      if (Math.abs(dy) < 5 && !st.moved) return;
      st.moved = true;
      st.lastY = clientY;
      panel.classList.add('is-dragging');
      const basePx = sheetExpanded ? 0 : Math.round(window.innerHeight * 0.34);
      const rawY = basePx + dy;
      const targetY = rawY < 0 ? rawY * 0.22 : rawY;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (panelRef.current) {
          panelRef.current.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;
        }
        rafRef.current = null;
      });
    },
    [sheetExpanded]
  );

  const endSheetDrag = useCallback(
    (clientY: number) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const st = dragStateRef.current;
      const panel = panelRef.current;
      if (!st.active) return;
      st.active = false;
      if (!panel) return;
      panel.classList.remove('is-dragging');
      panel.style.transform = '';
      if (!st.moved) return;
      const dy = clientY - st.startY;
      const velocity = dy / Math.max(16, performance.now() - st.startTime);
      if (dy > 60 || velocity > 0.42) {
        if (sheetExpanded) onToggleSheetExpand?.();
        else onTogglePanel();
      } else if (!st.fromScrollTop && (dy < -48 || velocity < -0.38)) {
        if (!sheetExpanded) onToggleSheetExpand?.();
      }
    },
    [onTogglePanel, onToggleSheetExpand, sheetExpanded]
  );

  useEffect(() => {
    setLightboxIdx(null);
  }, [props.selectedOrfisObra?.Id]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [selectedMunicipality?.id, regionalTab, municipalTab]);

  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href;
    const shareTitle = selectedMunicipality
      ? `${selectedMunicipality.officialName} — Atlas Cívico Veracruz`
      : 'Atlas Cívico Veracruz · 212 municipios';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      }
    } catch {
      // ignore cancel
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  }, [selectedMunicipality]);

  const photo = selectedMunicipality ? getPhoto(selectedMunicipality.id) : null;
  const validPhotoUrl = photo?.imageUrl && photo.imageUrl !== failedUrl ? photo.imageUrl : null;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const munis = MUNICIPALITIES.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.officialName.toLowerCase().includes(q) ||
        m.inegiCode.includes(q)
    ).map((m) => ({
      kind: 'muni' as const,
      id: m.id,
      title: m.officialName,
      subtitle: `${m.subregion ?? 'Veracruz'} · ${intFmt.format(m.population2020)} hab.`,
      record: m,
    }));
    const zones = MAPPED_ZONES_2026.filter(
      (z) => z.name.toLowerCase().includes(q) || z.municipalityName.toLowerCase().includes(q)
    ).map((z) => ({
      kind: 'zone' as const,
      id: z.id,
      title: z.name,
      subtitle: `${z.municipalityName} · ${THEME_META[z.theme].label}`,
      record: z,
    }));
    return [...munis, ...zones].slice(0, 8);
  }, [query]);

  const activeTabs = selectedMunicipality ? MUNICIPAL_TABS : REGIONAL_TABS;
  const currentTabId = selectedMunicipality ? municipalTab : regionalTab;

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const idx = activeTabs.findIndex((t) => t.id === currentTabId);
      if (idx === -1) return;
      let nextIdx: number | null = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % activeTabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + activeTabs.length) % activeTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = activeTabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        const nextId = activeTabs[nextIdx].id;
        if (selectedMunicipality) onChangeMunicipalTab(nextId as MunicipalTab);
        else onChangeRegionalTab(nextId as RegionalTab);
        tabRefs.current[nextIdx]?.focus();
      }
    },
    [activeTabs, currentTabId, onChangeMunicipalTab, onChangeRegionalTab, selectedMunicipality]
  );

  const wx = selectedMunicipality ? weatherByMuni[selectedMunicipality.id] : undefined;
  const wxIconName = wx?.isFogRisk
    ? 'foggy'
    : wx?.isRainRisk
      ? 'rainy'
      : (wx?.cloudCoverPct ?? 0) >= 45
        ? 'cloud'
        : 'wb_sunny';

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {selectedMunicipality
          ? `Municipio seleccionado: ${selectedMunicipality.officialName}`
          : 'Vista general de Atlas Cívico Veracruz'}
      </div>

      {!panelOpen && (
        <button type="button" className="gm-collapsed-search-btn" onClick={onTogglePanel} aria-label="Abrir buscador y panel">
          <Icon name="search" size={18} />
          <span>Buscar en Veracruz</span>
        </button>
      )}

      <aside
        ref={panelRef}
        className={`gm-panel ${panelOpen ? 'is-open' : 'is-collapsed'} ${sheetExpanded ? 'is-sheet-expanded' : ''}`}
        aria-label="Información estatal y municipal de Veracruz"
      >
        <button
          type="button"
          className="mobile-sheet-grabber"
          onClick={() => { if (!dragStateRef.current.moved) onToggleSheetExpand?.(); }}
          onTouchStart={(e) => { const y = e.touches[0]?.clientY; if (y !== undefined) beginSheetDrag(y, false); }}
          onTouchMove={(e) => { const y = e.touches[0]?.clientY; if (y !== undefined) moveSheetDrag(y); }}
          onTouchEnd={(e) => { endSheetDrag(e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY); }}
          aria-label={sheetExpanded ? 'Reducir panel para ver más mapa' : 'Ampliar panel para leer mejor'}
        >
          <span className="grabber-bar" aria-hidden="true" />
        </button>

        <div
          className="gm-panel-search-bar"
          onTouchStart={(e) => {
            const tag = (e.target as HTMLElement).tagName;
            if (tag === 'INPUT' || tag === 'BUTTON') return;
            const y = e.touches[0]?.clientY;
            if (y !== undefined) beginSheetDrag(y, false);
          }}
          onTouchMove={(e) => { const y = e.touches[0]?.clientY; if (y !== undefined) moveSheetDrag(y); }}
          onTouchEnd={(e) => { endSheetDrag(e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY); }}
        >
          <div className={`gm-search-box ${searchFocused && searchResults.length > 0 ? 'has-results' : ''}`}>
            {selectedMunicipality ? (
              <button
                type="button"
                className="gm-search-icon-btn"
                onClick={() => { setQuery(''); onResetRegion(); }}
                aria-label="Volver a Veracruz"
                title="Volver a la vista estatal"
              >
                <Icon name="arrow_back" size={19} />
              </button>
            ) : (
              <span className="gm-search-leading" aria-hidden="true">
                <Icon name="search" size={19} />
              </span>
            )}

            <input
              type="text"
              className="gm-search-input"
              value={query}
              placeholder={selectedMunicipality ? selectedMunicipality.officialName : 'Buscar municipio (212)…'}
              aria-label="Buscar municipio o zona"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setQuery('');
                  setSearchFocused(false);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              onChange={(e) => { setQuery(e.target.value); setSearchFocused(true); }}
            />

            {query && (
              <button type="button" className="gm-search-icon-btn" onClick={() => setQuery('')} aria-label="Limpiar búsqueda">
                <Icon name="close" size={19} />
              </button>
            )}
          </div>

          {searchFocused && query.trim().length > 0 && (
            <ul className="gm-autocomplete" role="listbox" aria-label="Resultados en Veracruz">
              {searchResults.length === 0 ? (
                <li className="gm-auto-empty" role="status">
                  Sin resultados para &ldquo;{query.trim()}&rdquo;
                </li>
              ) : (
                searchResults.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      type="button"
                      className="gm-auto-item"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setQuery('');
                        setSearchFocused(false);
                        if (!panelOpen) onTogglePanel();
                        if (item.kind === 'muni') onSelectMunicipality(item.record);
                        else onSelectZone(item.record);
                      }}
                    >
                      <Icon name="location_on" size={18} filled className="gm-auto-pin" />
                      <span className="gm-auto-text">
                        <span className="gm-auto-title">{item.title}</span>
                        <span className="gm-auto-sub">{item.subtitle}</span>
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        <div
          ref={scrollRef}
          className="gm-panel-scroll"
          onTouchStart={(e) => {
            if (!scrollRef.current || scrollRef.current.scrollTop > 1) return;
            const y = e.touches[0]?.clientY;
            if (y !== undefined) beginSheetDrag(y, true);
          }}
          onTouchMove={(e) => {
            if (!dragStateRef.current.fromScrollTop) return;
            if (scrollRef.current && scrollRef.current.scrollTop > 1) {
              dragStateRef.current.active = false;
              if (panelRef.current) {
                panelRef.current.classList.remove('is-dragging');
                panelRef.current.style.transform = '';
              }
              return;
            }
            const y = e.touches[0]?.clientY;
            if (y !== undefined) moveSheetDrag(y);
          }}
          onTouchEnd={(e) => {
            if (!dragStateRef.current.fromScrollTop) return;
            endSheetDrag(e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY);
          }}
        >
          {validPhotoUrl && (
            <div className="gm-hero-photo">
              <img
                key={validPhotoUrl}
                src={validPhotoUrl}
                alt={selectedMunicipality ? selectedMunicipality.officialName : CORRIDOR_SUMMARY.name}
                referrerPolicy="no-referrer"
                decoding="async"
                onError={() => setFailedUrl(validPhotoUrl)}
              />
            </div>
          )}

          <div className="gm-place-header">
            <div className="gm-place-title-row">
              <h1 className="gm-place-title">
                {selectedMunicipality ? selectedMunicipality.officialName : CORRIDOR_SUMMARY.name}
              </h1>
              <button
                type="button"
                className="gm-share-btn"
                onClick={handleShare}
                title="Compartir enlace de esta vista"
                aria-label={copiedShare ? 'Enlace copiado' : 'Compartir enlace'}
              >
                <Icon name={copiedShare ? 'check' : 'share'} size={16} />
                <span>{copiedShare ? 'Copiado' : 'Compartir'}</span>
              </button>
            </div>
            <p className="gm-place-sub">
              {selectedMunicipality
                ? selectedMunicipality.altitudeM > 0
                  ? `Veracruz · ${intFmt.format(selectedMunicipality.altitudeM)} m s.n.m.`
                  : `Veracruz · ${selectedMunicipality.subregion ?? 'Atlas estatal'}`
                : CORRIDOR_SUMMARY.subtitle}
            </p>
            {wx ? (
              <p className="gm-weather-line tabular-nums">
                <Icon name={wxIconName} size={16} filled />
                <span>
                  {wx.temperatureC}°C · {wx.label} · {wx.rainProbPct}% lluvia
                  {wx.isFogRisk ? ` · Vis. baja (${wx.visibilityKm} km)` : ` · Viento ${wx.windKmh} km/h`}
                </span>
              </p>
            ) : (
              <p className="gm-weather-line gm-weather-placeholder" aria-hidden="true">
                &nbsp;
              </p>
            )}
          </div>

          <div className="gm-tabs" role="tablist" aria-label="Secciones" onKeyDown={handleTabKeyDown}>
            {activeTabs.map((tab, i) => {
              const selected = currentTabId === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[i] = el; }}
                  id={`gm-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  className="gm-tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() =>
                    selectedMunicipality
                      ? onChangeMunicipalTab(tab.id as MunicipalTab)
                      : onChangeRegionalTab(tab.id as RegionalTab)
                  }
                >
                  <span className="gm-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {selectedMunicipality ? (
            <MunicipalPanel
              municipality={selectedMunicipality}
              municipalTab={municipalTab}
              selectedZone={props.selectedZone}
              selectedOrfisObra={props.selectedOrfisObra}
              orfisEjercicios={props.orfisEjercicios}
              orfisEjercicioId={props.orfisEjercicioId}
              orfisResumen={props.orfisResumen}
              orfisCountsByMuni={props.orfisCountsByMuni}
              orfisLastUpdated={props.orfisLastUpdated}
              orfisPgiTechos={props.orfisPgiTechos}
              orfisObraPhotos={props.orfisObraPhotos}
              orfisPhotosLoading={props.orfisPhotosLoading}
              orfisLoading={props.orfisLoading}
              orfisError={props.orfisError}
              orfisPortalUrl={props.orfisPortalUrl}
              orfisHistoryRows={props.orfisHistoryRows}
              orfisHistoryLoading={props.orfisHistoryLoading}
              veracruzStats={props.veracruzStats}
              povertyStats={props.povertyStats}
              onChangeOrfisEjercicio={props.onChangeOrfisEjercicio}
              onLoadOrfisHistory={props.onLoadOrfisHistory}
              onSelectMunicipality={props.onSelectMunicipality}
              onSelectZone={props.onSelectZone}
              onSelectOrfisObra={props.onSelectOrfisObra}
              onOpenLightbox={setLightboxIdx}
            />
          ) : (
            <RegionalPanel
              regionalTab={regionalTab}
              veracruzStats={props.veracruzStats}
              onHoverMunicipality={props.onHoverMunicipality}
              onChangeRegionalTab={props.onChangeRegionalTab}
              onSelectMunicipality={props.onSelectMunicipality}
              onOpenLegal={props.onOpenLegal}
            />
          )}
        </div>

        <button
          type="button"
          className="gm-collapse-tab"
          onClick={onTogglePanel}
          aria-label={panelOpen ? 'Contraer panel lateral' : 'Expandir panel lateral'}
          title={panelOpen ? 'Contraer panel lateral' : 'Expandir panel lateral'}
        >
          <Icon name={panelOpen ? 'chevron_left' : 'chevron_right'} size={18} />
        </button>
      </aside>

      <OrfisLightboxDialog
        photos={props.orfisObraPhotos}
        selectedObra={props.selectedOrfisObra}
        lightboxIdx={lightboxIdx}
        onChangeIdx={setLightboxIdx}
      />
    </>
  );
}
