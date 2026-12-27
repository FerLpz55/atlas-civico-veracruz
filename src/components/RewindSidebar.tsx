import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import {
  ORFIS_OBRA_URL,
  obraLngLat,
  type OrfisEjercicio,
  type OrfisObra,
  type OrfisObraPhoto,
  type OrfisPgiTecho,
  type OrfisResumen,
} from '../api/orfis';
import {
  CORRIDOR_SUMMARY,
  EMERGENCY_CONTACTS,
  EVENT_CATEGORY_META,
  MAPPED_ZONES_2026,
  MUNICIPALITIES,
  SOCIAL_EVENTS_2026,
  SOURCES_CATALOG,
  THEME_META,
  type EventCategory,
  type MappedZone,
  type MunicipalityRecord,
  type SocialEvent2026,
} from '../data/regionRewind2026';
import type { PlacePhoto } from '../hooks/usePlacePhotos';
import type { OrfisHistoryRow, OrfisMuniCount } from '../hooks/useOrfisData';
import type { MunicipalityWeather } from '../hooks/useWeatherData';
import { VeracruzAnalytics, type VeracruzDataset } from './VeracruzAnalytics';

export type RegionalTab = 'resumen' | 'eventos' | 'vialidad' | 'comparativa' | 'lugares' | 'fuentes';
export type MunicipalTab = 'resumen' | 'informe' | 'datos' | 'fuentes';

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
  orfisHistoryRows: OrfisHistoryRow[];
  orfisHistoryLoading: boolean;
  onChangeOrfisEjercicio: (id: number) => void;
  onLoadOrfisHistory: (municipalityId: string) => void;
  orfisObraPhotos: OrfisObraPhoto[];
  orfisPhotosLoading: boolean;
  orfisLoading: boolean;
  orfisError: string | null;
  orfisPortalUrl: string;
  hoveredMunicipalityId: string | null;
  weatherByMuni: Record<string, MunicipalityWeather>;
  veracruzStats?: VeracruzDataset | null;
  getPhoto: (muniId: string) => PlacePhoto | null;
  onTogglePanel: () => void;
  onHoverMunicipality: (id: string | null) => void;
  onChangeRegionalTab: (tab: RegionalTab) => void;
  onChangeMunicipalTab: (tab: MunicipalTab) => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onSelectZone: (zone: MappedZone) => void;
  onSelectEvent?: (event: SocialEvent2026) => void;
  onSelectOrfisObra: (obra: OrfisObra | null) => void;
  onOpenLegal: () => void;
  onResetRegion: () => void;
}

const intFmt = new Intl.NumberFormat('es-MX');
const decFmt = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const oneDecFmt = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const THEME_ICON_NAMES: Record<string, string> = {
  hidraulica: 'water_drop',
  vialidad: 'route',
  patrimonio: 'account_balance',
  industria: 'factory',
  turismo: 'park',
};

const EVENT_ICON_NAMES: Record<EventCategory, string> = {
  civico: 'flag',
  festival: 'celebration',
  feria: 'calendar_month',
  patronal: 'music_note',
  navidad: 'ac_unit',
};

const REGIONAL_TABS: Array<{ id: RegionalTab; label: string }> = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'eventos', label: 'Eventos' },
  { id: 'vialidad', label: 'Vialidad' },
  { id: 'comparativa', label: 'Cifras' },
  { id: 'lugares', label: 'Lugares' },
  { id: 'fuentes', label: 'Fuentes' },
];

const MUNICIPAL_TABS: Array<{ id: MunicipalTab; label: string }> = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'informe', label: 'Obras 2026' },
  { id: 'datos', label: 'Cifras' },
  { id: 'fuentes', label: 'Fuentes' },
];

function SourceLinks({ ids }: { ids: string[] }) {
  const sources = ids.map((id) => SOURCES_CATALOG[id]).filter(Boolean);
  if (sources.length === 0) return null;
  return (
    <div className="gm-sources-inline">
      {sources.map((src) => (
        <a
          key={src.id}
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="gm-source-link"
          title={`${src.institution} — ${src.documentTitle}`}
        >
          <span>{src.shortName}</span>
          <Icon name="open_in_new" size={13} />
        </a>
      ))}
    </div>
  );
}

/**
 * CalTopo / Swisstopo style interactive topographic elevation profile (West -> East)
 * Cross-links hover and click directly with the 2D/3D map polygons.
 */
function ValleyElevationProfile({
  hoveredId,
  onHover,
  onSelect,
}: {
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (m: MunicipalityRecord) => void;
}) {
  const width = 340;
  const height = 104;
  const padX = 24;
  const padTop = 20;
  const padBottom = 26;
  const minEl = 1080;
  const maxEl = 1390;

  const coreMunis = MUNICIPALITIES.filter((m) => (m.tier ?? 'core') === 'core');
  const pts = coreMunis.map((m, idx) => {
    const x = padX + (idx / (coreMunis.length - 1)) * (width - padX * 2);
    const y =
      padTop +
      (1 - (m.altitudeM - minEl) / (maxEl - minEl)) * (height - padTop - padBottom);
    return { muni: m, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${height - padBottom} L${pts[0].x.toFixed(1)},${height - padBottom} Z`;

  const activeNode = pts.find((p) => p.muni.id === hoveredId) ?? null;

  return (
    <div className="topo-profile" onMouseLeave={() => onHover(null)}>
      <div className="topo-profile-header">
        <span className="topo-profile-title">Altura de los municipios (Poniente a Oriente)</span>
        <span className="topo-profile-readout tabular-nums">
          {activeNode
            ? `${activeNode.muni.name}: ${intFmt.format(activeNode.muni.altitudeM)} m`
            : 'Desnivel 198 m'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="topo-profile-svg"
        role="img"
        aria-label="Perfil de elevación desde Camerino Z. Mendoza (1,340 m) hasta Ixtaczoquitlán (1,142 m)"
      >
        <defs>
          <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E3A5F" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1E3A5F" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Reference datum lines */}
        <line
          x1={padX}
          y1={padTop}
          x2={width - padX}
          y2={padTop}
          stroke="#e8eaed"
          strokeDasharray="2 2"
        />
        <line
          x1={padX}
          y1={height - padBottom}
          x2={width - padX}
          y2={height - padBottom}
          stroke="#dadce0"
        />

        <path d={areaPath} fill="url(#elevFill)" />
        <path d={linePath} fill="none" stroke="#1E3A5F" strokeWidth="2" />

        {pts.map((p, idx) => {
          const isHovered = hoveredId === p.muni.id;
          const shortTag =
            idx === 0
              ? 'Mendoza'
              : idx === pts.length - 1
                ? 'Ixtac'
                : p.muni.name.split(' ')[0];
          return (
            <g
              key={p.muni.id}
              className="topo-node-group"
              onMouseEnter={() => onHover(p.muni.id)}
              onClick={() => onSelect(p.muni)}
            >
              <line
                x1={p.x}
                y1={p.y}
                x2={p.x}
                y2={height - padBottom}
                stroke={isHovered ? '#B4432C' : '#dadce0'}
                strokeWidth={isHovered ? 1.5 : 1}
                strokeDasharray={isHovered ? undefined : '2 2'}
              />
              {/* Invisible 22px Fitts's Law hit target */}
              <circle cx={p.x} cy={p.y} r="11" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 4.8 : 3.4}
                fill={isHovered ? '#B4432C' : '#ffffff'}
                stroke={isHovered ? '#ffffff' : '#1E3A5F'}
                strokeWidth="2"
              />
              {(idx === 0 || idx === 4 || idx === 5 || isHovered) && (
                <text
                  x={p.x}
                  y={p.y - 7}
                  textAnchor="middle"
                  className="topo-svg-elev"
                >
                  {p.muni.altitudeM}m
                </text>
              )}
              <text
                x={p.x}
                y={height - 9}
                textAnchor="middle"
                className={`topo-svg-label ${isHovered ? 'is-hovered' : ''}`}
              >
                {shortTag}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function RewindSidebar({
  panelOpen,
  sheetExpanded = false,
  onToggleSheetExpand,
  regionalTab,
  municipalTab,
  selectedMunicipality,
  selectedZone,
  selectedOrfisObra,
  orfisEjercicios,
  orfisEjercicioId,
  orfisResumen,
  orfisCountsByMuni,
  orfisLastUpdated,
  orfisPgiTechos,
  orfisHistoryRows,
  orfisHistoryLoading,
  onChangeOrfisEjercicio,
  onLoadOrfisHistory,
  orfisObraPhotos,
  orfisPhotosLoading,
  orfisLoading,
  orfisError,
  orfisPortalUrl,
  hoveredMunicipalityId,
  weatherByMuni,
  veracruzStats,
  getPhoto,
  onTogglePanel,
  onHoverMunicipality,
  onChangeRegionalTab,
  onChangeMunicipalTab,
  onSelectMunicipality,
  onSelectZone,
  onSelectEvent,
  onSelectOrfisObra,
  onOpenLegal,
  onResetRegion,
}: GoogleMapsPanelProps) {
  const [query, setQuery] = useState('');
  const [orfisFilter, setOrfisFilter] = useState('');
  const [showAllOrfis, setShowAllOrfis] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [eventMuniFilter, setEventMuniFilter] = useState<string>('todos');
  const [subregionFilter, setSubregionFilter] = useState<string>('corredor');
  const [searchFocused, setSearchFocused] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    lastY: number;
    fromScrollTop: boolean;
    moved: boolean;
  }>({
    active: false,
    startY: 0,
    startTime: 0,
    lastY: 0,
    fromScrollTop: false,
    moved: false,
  });

  const isMobileViewport = () =>
    typeof window !== 'undefined' && window.innerWidth <= 860;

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

  const moveSheetDrag = useCallback((clientY: number) => {
    const st = dragStateRef.current;
    const panel = panelRef.current;
    if (!st.active || !panel) return;
    const dy = clientY - st.startY;
    // If pulling from inside the scroll container, only hijack downward pulls when at top
    if (st.fromScrollTop && dy <= 0) {
      panel.classList.remove('is-dragging');
      panel.style.transform = '';
      return;
    }
    if (Math.abs(dy) < 6 && !st.moved) return;
    st.moved = true;
    st.lastY = clientY;
    panel.classList.add('is-dragging');
    // Slight elastic resistance when pulling up past expanded height
    const clampedDy = sheetExpanded && dy < 0 ? dy * 0.22 : dy < 0 ? Math.max(dy, -220) : dy;
    panel.style.transform = `translate3d(0, ${clampedDy.toFixed(1)}px, 0)`;
  }, [sheetExpanded]);

  const endSheetDrag = useCallback((clientY: number) => {
    const st = dragStateRef.current;
    const panel = panelRef.current;
    if (!st.active) return;
    st.active = false;
    if (!panel) return;
    panel.classList.remove('is-dragging');
    panel.style.transform = '';
    if (!st.moved) return;

    const dy = clientY - st.startY;
    const elapsed = Math.max(16, performance.now() - st.startTime);
    const velocity = dy / elapsed; // px/ms

    if (dy > 65 || velocity > 0.45) {
      // Flick / drag down: shrink if expanded, otherwise collapse to map
      if (sheetExpanded) onToggleSheetExpand?.();
      else onTogglePanel();
    } else if (!st.fromScrollTop && (dy < -50 || velocity < -0.4)) {
      // Flick / drag up: expand sheet
      if (!sheetExpanded) onToggleSheetExpand?.();
    }
  }, [onTogglePanel, onToggleSheetExpand, sheetExpanded]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lightboxIdx !== null && !dlg.open) {
      dlg.showModal();
    } else if (lightboxIdx === null && dlg.open) {
      dlg.close();
    }
  }, [lightboxIdx]);

  useEffect(() => {
    setLightboxIdx(null);
  }, [selectedOrfisObra?.Id]);

  useEffect(() => {
    setShowAllOrfis(false);
  }, [selectedMunicipality?.id, orfisFilter]);

  // Reset scroll to top whenever the user changes municipality or tab
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [selectedMunicipality?.id, regionalTab, municipalTab]);

  const heroTargetId = selectedMunicipality?.id ?? 'orizaba';
  const photo = getPhoto(heroTargetId);
  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href;
    const shareTitle = selectedMunicipality
      ? `${selectedMunicipality.officialName} — Rewind Altas Montañas 2026`
      : 'Rewind Altas Montañas 2026';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      }
    } catch {
      // User cancelled or share unsupported — fall back to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }, [selectedMunicipality]);

  const validPhotoUrl =
    photo?.imageUrl && photo.imageUrl !== failedUrl ? photo.imageUrl : null;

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
      subtitle: `Municipio · ${intFmt.format(m.population2020)} hab.`,
      record: m,
    }));

    const zones = MAPPED_ZONES_2026.filter(
      (z) =>
        z.name.toLowerCase().includes(q) ||
        z.municipalityName.toLowerCase().includes(q) ||
        z.summary.toLowerCase().includes(q)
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
      else if (e.key === 'ArrowLeft')
        nextIdx = (idx - 1 + activeTabs.length) % activeTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = activeTabs.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        const nextId = activeTabs[nextIdx].id;
        if (selectedMunicipality) {
          onChangeMunicipalTab(nextId as MunicipalTab);
        } else {
          onChangeRegionalTab(nextId as RegionalTab);
        }
        tabRefs.current[nextIdx]?.focus();
      }
    },
    [activeTabs, currentTabId, onChangeMunicipalTab, onChangeRegionalTab, selectedMunicipality]
  );

  const muniZones = selectedMunicipality
    ? MAPPED_ZONES_2026.filter((z) => z.municipalityId === selectedMunicipality.id)
    : MAPPED_ZONES_2026;

  const muniEvents = useMemo(
    () =>
      selectedMunicipality
        ? SOCIAL_EVENTS_2026.filter((ev) => ev.municipalityId === selectedMunicipality.id).sort(
            (a, b) => a.month - b.month
          )
        : [],
    [selectedMunicipality]
  );

  const featuredEvents = useMemo(
    () =>
      SOCIAL_EVENTS_2026.filter((ev) => ev.featured).sort((a, b) => a.month - b.month),
    []
  );

  const filteredEvents = useMemo(() => {
    const list =
      eventMuniFilter === 'todos'
        ? SOCIAL_EVENTS_2026
        : SOCIAL_EVENTS_2026.filter((ev) => ev.municipalityId === eventMuniFilter);
    return [...list].sort((a, b) => a.month - b.month);
  }, [eventMuniFilter]);

  const allFilteredOrfisObras = useMemo(() => {
    if (!orfisResumen) return [];
    const q = orfisFilter.trim().toLowerCase();
    return q
      ? orfisResumen.obras.filter(
          (o) =>
            o.Descripcion.toLowerCase().includes(q) ||
            o.Programa.toLowerCase().includes(q) ||
            o.Fondo.toLowerCase().includes(q) ||
            o.Localidad.toLowerCase().includes(q)
        )
      : orfisResumen.obras;
  }, [orfisResumen, orfisFilter]);

  const filteredOrfisObras = useMemo(
    () => (showAllOrfis ? allFilteredOrfisObras : allFilteredOrfisObras.slice(0, 25)),
    [allFilteredOrfisObras, showAllOrfis]
  );

  const activePhoto =
    lightboxIdx !== null && orfisObraPhotos[lightboxIdx]
      ? orfisObraPhotos[lightboxIdx]
      : null;

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {selectedMunicipality
          ? `Municipio seleccionado: ${selectedMunicipality.officialName}`
          : 'Vista general de Rewind Altas Montañas 2026'}
      </div>
      {/* Collapsed floating search trigger (only shown when sidebar is collapsed) */}
      {!panelOpen && (
        <button
          type="button"
          className="gm-collapsed-search-btn"
          onClick={onTogglePanel}
          aria-label="Abrir buscador y panel"
        >
          <Icon name="search" size={18} />
          <span>Buscar en Altas Montañas</span>
        </button>
      )}

      {/* Docked Google Maps / Earth Left Panel (becomes Bottom Sheet on mobile <= 860px) */}
      <aside
        ref={panelRef}
        className={`gm-panel ${panelOpen ? 'is-open' : 'is-collapsed'} ${sheetExpanded ? 'is-sheet-expanded' : ''}`}
        aria-label="Información regional y municipal 2026"
      >
        <button
          type="button"
          className="mobile-sheet-grabber"
          onClick={() => {
            if (!dragStateRef.current.moved) onToggleSheetExpand?.();
          }}
          onTouchStart={(e) => {
            const y = e.touches[0]?.clientY;
            if (y !== undefined) beginSheetDrag(y, false);
          }}
          onTouchMove={(e) => {
            const y = e.touches[0]?.clientY;
            if (y !== undefined) moveSheetDrag(y);
          }}
          onTouchEnd={(e) => {
            const y = e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY;
            endSheetDrag(y);
          }}
          aria-label={sheetExpanded ? 'Reducir panel para ver más mapa' : 'Ampliar panel para leer mejor'}
        >
          <span className="grabber-bar" aria-hidden="true" />
        </button>

        {/* Integrated, crisp Search Navbar inside the panel header */}
        <div
          className="gm-panel-search-bar"
          onTouchStart={(e) => {
            const tag = (e.target as HTMLElement).tagName;
            if (tag === 'INPUT' || tag === 'BUTTON') return;
            const y = e.touches[0]?.clientY;
            if (y !== undefined) beginSheetDrag(y, false);
          }}
          onTouchMove={(e) => {
            const y = e.touches[0]?.clientY;
            if (y !== undefined) moveSheetDrag(y);
          }}
          onTouchEnd={(e) => {
            const y = e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY;
            endSheetDrag(y);
          }}
        >
          <div
            className={`gm-search-box ${searchFocused && searchResults.length > 0 ? 'has-results' : ''}`}
          >
            {selectedMunicipality ? (
              <button
                type="button"
                className="gm-search-icon-btn"
                onClick={() => {
                  setQuery('');
                  onResetRegion();
                }}
                aria-label="Volver a Altas Montañas"
                title="Volver a la vista general"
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
              placeholder={
                selectedMunicipality
                  ? selectedMunicipality.officialName
                  : 'Buscar municipio o zona…'
              }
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
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
            />

            {query && (
              <button
                type="button"
                className="gm-search-icon-btn"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                title="Limpiar búsqueda"
              >
                <Icon name="close" size={19} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="gm-mobile-map-btn"
            onClick={onTogglePanel}
            aria-label="Ver mapa"
            title="Ver mapa"
          >
            <span>Mapa</span>
          </button>

          {searchFocused && query.trim().length > 0 && (
            <ul className="gm-autocomplete" role="listbox" aria-label="Resultados en la región">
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
                        if (item.kind === 'muni') {
                          onSelectMunicipality(item.record);
                        } else {
                          onSelectZone(item.record);
                        }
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
            const sc = scrollRef.current;
            if (!sc || sc.scrollTop > 1) return;
            const y = e.touches[0]?.clientY;
            if (y !== undefined) beginSheetDrag(y, true);
          }}
          onTouchMove={(e) => {
            if (!dragStateRef.current.fromScrollTop) return;
            const sc = scrollRef.current;
            if (sc && sc.scrollTop > 1) {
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
            const y = e.changedTouches[0]?.clientY ?? dragStateRef.current.lastY;
            endSheetDrag(y);
          }}
        >

          {validPhotoUrl && (
            <div className="gm-hero-photo">
              <img
                key={validPhotoUrl}
                src={validPhotoUrl}
                alt={
                  selectedMunicipality
                    ? selectedMunicipality.officialName
                    : 'Rewind Altas Montañas 2026'
                }
                referrerPolicy="no-referrer"
                decoding="async"
                onError={() => setFailedUrl(validPhotoUrl)}
              />
            </div>
          )}

          <div className="gm-place-header">
            <div className="gm-place-title-row">
              <h1 className="gm-place-title">
                {selectedMunicipality
                  ? selectedMunicipality.officialName
                  : CORRIDOR_SUMMARY.name}
              </h1>
              <button
                type="button"
                className="gm-share-btn"
                onClick={handleShare}
                title="Compartir enlace de esta vista"
                aria-label={copiedShare ? 'Enlace copiado' : 'Compartir enlace'}
              >
                {copiedShare ? (
                  <>
                    <Icon name="check" size={16} />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Icon name="share" size={16} />
                    <span>Compartir</span>
                  </>
                )}
              </button>
            </div>
            <p className="gm-place-sub">
              {selectedMunicipality
                ? `Veracruz · ${intFmt.format(selectedMunicipality.altitudeM)} m s.n.m.`
                : CORRIDOR_SUMMARY.subtitle}
            </p>
            {(() => {
              const wx = weatherByMuni[selectedMunicipality?.id ?? 'orizaba'];
              if (!wx) {
                return (
                  <p className="gm-weather-line gm-weather-placeholder" aria-hidden="true">
                    &nbsp;
                  </p>
                );
              }
              const wxIconName = wx.isFogRisk
                ? 'foggy'
                : wx.isRainRisk
                  ? 'rainy'
                  : wx.cloudCoverPct >= 45
                    ? 'cloud'
                    : 'wb_sunny';
              return (
                <p className="gm-weather-line tabular-nums">
                  <Icon name={wxIconName} size={16} filled />
                  <span>
                    {wx.temperatureC}°C · {wx.label} · {wx.rainProbPct}% lluvia
                    {wx.isFogRisk
                      ? ` · Vis. baja (${wx.visibilityKm} km)`
                      : ` · Viento ${wx.windKmh} km/h`}
                  </span>
                </p>
              );
            })()}
          </div>

          {/* 4-item Tab Bar (Miller's Law: 4 clear cognitive chunks) */}
          <div
            className="gm-tabs"
            role="tablist"
            aria-label="Secciones"
            onKeyDown={handleTabKeyDown}
          >
            {activeTabs.map((tab, i) => {
              const selected = currentTabId === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={`gm-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  className="gm-tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    if (selectedMunicipality) {
                      onChangeMunicipalTab(tab.id as MunicipalTab);
                    } else {
                      onChangeRegionalTab(tab.id as RegionalTab);
                    }
                  }}
                >
                  <span className="gm-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ================= MUNICIPAL SHEET CONTENT ================= */}
          {selectedMunicipality ? (
            <div>
              <div
                role="tabpanel"
                aria-labelledby="gm-tab-resumen"
                hidden={municipalTab !== 'resumen'}
              >
                <div className="gm-section">
                  {selectedZone && selectedZone.municipalityId === selectedMunicipality.id && (() => {
                    return (
                      <div className="gm-active-zone">
                        <div className="gm-zone-head">
                          <Icon name={THEME_ICON_NAMES[selectedZone.theme] || "account_balance"} size={17} filled style={{ color: THEME_META[selectedZone.theme].color }} />
                          <strong>{selectedZone.name}</strong>
                        </div>
                        <p className="gm-zone-meta">
                          {selectedZone.status2026} · {selectedZone.keyFigure}
                        </p>
                        <p className="gm-copy">{selectedZone.summary}</p>
                        <SourceLinks ids={selectedZone.sourceIds} />
                      </div>
                    );
                  })()}

                  <p className="gm-copy">{selectedMunicipality.executiveOverview}</p>

                  <div className="gm-facts">
                    <div className="gm-fact-row">
                      <span>Población total (INEGI 2020)</span>
                      <strong className="tabular-nums">
                        {intFmt.format(selectedMunicipality.population2020)} hab.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Presupuesto / Ingresos 2026</span>
                      <strong className="tabular-nums">
                        ${decFmt.format(selectedMunicipality.budget2026Mxn)} M MXN
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Superficie y densidad</span>
                      <strong className="tabular-nums">
                        {oneDecFmt.format(selectedMunicipality.areaKm2)} km² ·{' '}
                        {intFmt.format(selectedMunicipality.densityHabKm2)} hab/km²
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Pobreza multidimensional</span>
                      <strong className="tabular-nums">
                        {selectedMunicipality.povertyPct > 0
                          ? `${oneDecFmt.format(selectedMunicipality.povertyPct)}% (CONEVAL 2020)`
                          : 'Consulta CONEVAL'}
                      </strong>
                    </div>
                    {(() => {
                      const st = veracruzStats?.byMunicipality[selectedMunicipality.id];
                      if (!st) return null;
                      return (
                        <>
                          <div className="gm-fact-row">
                            <span>Inversión ORFIS 2026 / hab.</span>
                            <strong className="tabular-nums">
                              ${intFmt.format(Math.round(st.perCapita))} MXN
                            </strong>
                          </div>
                          <div className="gm-fact-row">
                            <span>Percentil estatal (212 mun.)</span>
                            <strong className="tabular-nums">
                              P{st.percentile} · z = {st.zScore >= 0 ? '+' : ''}
                              {st.zScore}
                            </strong>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {muniZones.length > 0 && (
                  <div className="gm-section">
                    <h2 className="gm-section-title">Zonas trazadas en el mapa</h2>
                    <ul className="gm-place-list">
                      {muniZones.map((zone) => {
                        return (
                          <li key={zone.id}>
                            <button
                              type="button"
                              className={`gm-place-item ${selectedZone?.id === zone.id ? 'is-selected' : ''}`}
                              onClick={() => onSelectZone(zone)}
                            >
                              <Icon name={THEME_ICON_NAMES[zone.theme] || "account_balance"} size={18} filled className="gm-zone-icon" style={{ color: THEME_META[zone.theme].color }} />
                              <span className="gm-place-item-body">
                                <span className="gm-place-item-name">{zone.name}</span>
                                <span className="gm-place-item-sub">{zone.keyFigure}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {muniEvents.length > 0 && (
                  <div className="gm-section">
                    <h2 className="gm-section-title">Eventos sociales y culturales 2026</h2>
                    <ul className="gm-place-list">
                      {muniEvents.map((ev) => {
                        return (
                          <li key={ev.id}>
                            <button
                              type="button"
                              className="gm-place-item"
                              onClick={() => onSelectEvent?.(ev)}
                            >
                              <Icon name={EVENT_ICON_NAMES[ev.category] || "calendar_month"} size={18} filled className="gm-zone-icon" style={{ color: EVENT_CATEGORY_META[ev.category].color }} />
                              <span className="gm-place-item-body">
                                <span className="gm-place-item-name">{ev.title}</span>
                                <span className="gm-place-item-sub">
                                  {ev.dateLabel} · {ev.venue}
                                </span>
                                <span className="gm-event-desc">{ev.summary}</span>
                                <span className="gm-event-source">{ev.sourceLabel}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                <div className="gm-section">
                  <h2 className="gm-section-title">Teléfonos de emergencia</h2>
                  <ul className="gm-place-list">
                    {EMERGENCY_CONTACTS.filter(
                      (c) =>
                        c.municipalityIds === 'all' ||
                        c.municipalityIds.includes(selectedMunicipality.id)
                    ).map((contact) => (
                      <li key={contact.id}>
                        <a
                          href={`tel:${contact.phone}`}
                          className="gm-place-item gm-external-row"
                        >
                          <Icon name="call" size={18} filled className="gm-zone-icon" style={{ color: '#2E5E4E' }} />
                          <span className="gm-place-item-body">
                            <span className="gm-place-item-name">{contact.label}</span>
                            <span className="gm-place-item-sub">{contact.detail}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-informe"
                hidden={municipalTab !== 'informe'}
              >
                {selectedMunicipality.reportSections.map((sec) => (
                  <div key={sec.heading} className="gm-section">
                    <h2 className="gm-section-title">{sec.heading}</h2>
                    <p className="gm-copy">{sec.body}</p>
                    {sec.figures && sec.figures.length > 0 && (
                      <div className="gm-facts">
                        {sec.figures.map((f) => (
                          <div key={f.label} className="gm-fact-row">
                            <span>{f.label}</span>
                            <strong className="tabular-nums">{f.value}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                    <SourceLinks ids={sec.sourceIds} />
                  </div>
                ))}

                {/* Live ORFIS SIMVER / COMVER API Section */}
                <div className="gm-section">
                  <div className="orfis-head">
                    <h2 className="gm-section-title" style={{ margin: 0 }}>
                      Obras y gastos reportados (ORFIS)
                    </h2>
                    <select
                      aria-label="Ejercicio fiscal ORFIS"
                      className="orfis-year-select"
                      value={orfisEjercicioId}
                      onChange={(e) => onChangeOrfisEjercicio(Number(e.target.value))}
                    >
                      {orfisEjercicios.map((ej) => (
                        <option key={ej.Id} value={ej.Id}>
                          {ej.Ds}
                        </option>
                      ))}
                    </select>
                  </div>

                  {orfisLoading && (
                    <div className="orfis-loading" role="status">
                      <progress className="orfis-progress" aria-label="Cargando datos del ORFIS" />
                      <span>Consultando registro oficial del ORFIS…</span>
                    </div>
                  )}

                  {orfisError && (
                    <p className="gm-note">
                      No se pudo conectar en este momento ({orfisError}).
                    </p>
                  )}

                  {!orfisLoading && orfisResumen && (
                    <>
                      <div className="gm-facts" style={{ marginTop: '10px' }}>
                        <div className="gm-fact-row">
                          <span>Monto registrado ({orfisResumen.ejercicio.Ds})</span>
                          <strong className="tabular-nums">
                            ${decFmt.format(orfisResumen.montoTotal / 1e6)} M MXN
                          </strong>
                        </div>
                        <div className="gm-fact-row">
                          <span>Obras y acciones activas</span>
                          <strong className="tabular-nums">
                            {orfisResumen.registros} ({orfisResumen.obrasFisicas} obras ·{' '}
                            {orfisResumen.conGps} con GPS)
                          </strong>
                        </div>
                        {orfisResumen.porFondo.slice(0, 3).map((f) => (
                          <div key={f.fondo} className="gm-fact-row">
                            <span>Fondo {f.fondo}</span>
                            <strong className="tabular-nums">
                              ${decFmt.format(f.monto / 1e6)} M ({f.n})
                            </strong>
                          </div>
                        ))}
                      </div>

                      {/* Selected ORFIS Obra Detail & Field Photos */}
                      {selectedOrfisObra && (
                        <div className="orfis-selected-card">
                          <div className="orfis-selected-head">
                            <span className="orfis-selected-num">
                              Obra #{selectedOrfisObra.Numero}
                            </span>
                            <div className="orfis-selected-actions">
                              <a
                                href={ORFIS_OBRA_URL(selectedOrfisObra.Id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="gm-source-link"
                              >
                                <span>Ficha ORFIS</span>
                                <Icon name="open_in_new" size={13} />
                              </a>
                              <button
                                type="button"
                                className="orfis-close-btn"
                                onClick={() => onSelectOrfisObra(null)}
                                aria-label="Cerrar detalle de obra"
                                title="Cerrar"
                              >
                                <Icon name="close" size={16} />
                              </button>
                            </div>
                          </div>
                          <p className="orfis-selected-desc">{selectedOrfisObra.Descripcion}</p>

                          {orfisPhotosLoading ? (
                            <p className="gm-note" style={{ margin: '6px 0 0' }}>
                              Cargando fotografías de avance físico…
                            </p>
                          ) : orfisObraPhotos.length > 0 ? (
                            <div className="orfis-photo-strip" role="list">
                              {orfisObraPhotos.map((ph, idx) => (
                                <button
                                  key={`${ph.url}-${idx}`}
                                  type="button"
                                  role="listitem"
                                  className="orfis-photo-item"
                                  onClick={() => setLightboxIdx(idx)}
                                  aria-label={`Ampliar foto ${idx + 1} (${ph.month}): ${ph.caption}`}
                                  title={ph.caption || ph.month}
                                >
                                  <img
                                    src={ph.url}
                                    alt={ph.caption || `Avance ${ph.month}`}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                  />
                                  <span className="orfis-photo-badge">{ph.month || 'ORFIS'}</span>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="gm-note" style={{ margin: '6px 0 0' }}>
                              Sin fotografías de reporte cargadas aún en SIMVER para esta obra.
                            </p>
                          )}
                        </div>
                      )}

                      {orfisPgiTechos.length > 0 && (
                        <p className="gm-note" style={{ marginTop: '8px' }}>
                          Fondos PGI registrados:{' '}
                          {orfisPgiTechos
                            .map((t) => t.clave || t.fondo)
                            .filter(Boolean)
                            .join(', ')}
                          .
                        </p>
                      )}

                      <input
                        type="search"
                        className="orfis-filter-input"
                        value={orfisFilter}
                        onChange={(e) => setOrfisFilter(e.target.value)}
                        placeholder="Buscar obra, fondo o localidad en ORFIS…"
                        aria-label="Filtrar obras en ORFIS"
                      />

                      {filteredOrfisObras.length === 0 ? (
                        <div className="orfis-empty">
                          <p className="gm-note">
                            No se encontraron obras con &ldquo;{orfisFilter}&rdquo;.
                          </p>
                          {orfisFilter && (
                            <button
                              type="button"
                              className="gm-clear-filter-btn"
                              onClick={() => setOrfisFilter('')}
                            >
                              Limpiar filtro
                            </button>
                          )}
                        </div>
                      ) : (
                        <ul className="orfis-list">
                          {filteredOrfisObras.map((obra) => {
                            const coords = obraLngLat(obra);
                            const hasExactGps = Boolean(obra.Lat && obra.Lng);
                            const isSelected = selectedOrfisObra?.Id === obra.Id;
                            return (
                              <li key={obra.Id}>
                                <button
                                  type="button"
                                  className={`orfis-item ${isSelected ? 'is-selected' : ''}`}
                                  onClick={() => onSelectOrfisObra(obra)}
                                  disabled={!coords}
                                >
                                  <span className="orfis-item-top">
                                    <span className="orfis-item-prog">{obra.Programa}</span>
                                    <strong className="tabular-nums">
                                      ${intFmt.format(Math.round(obra.MontoTotal))}
                                    </strong>
                                  </span>
                                  <span className="orfis-item-desc">{obra.Descripcion}</span>
                                  <span className="orfis-item-meta">
                                    {obra.Fondo} · {obra.Localidad}
                                    {hasExactGps ? ' · Toca para ver en mapa' : ''}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {allFilteredOrfisObras.length > filteredOrfisObras.length && (
                        <button
                          type="button"
                          className="gm-clear-filter-btn orfis-more-btn"
                          onClick={() => setShowAllOrfis(true)}
                        >
                          Ver todas las obras ({allFilteredOrfisObras.length})
                        </button>
                      )}
                    </>
                  )}

                  <div className="gm-sources-inline" style={{ marginTop: '10px', alignItems: 'center' }}>
                    <a
                      href={orfisPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gm-source-link"
                    >
                      <span>Portal oficial SIMVER / COMVER (ORFIS)</span>
                      <Icon name="open_in_new" size={13} />
                    </a>
                    {allFilteredOrfisObras.length > 0 && (
                      <button
                        type="button"
                        className="gm-text-link-btn"
                        onClick={() => {
                          const esc = (v: unknown) =>
                            `"${String(v ?? '').replace(/"/g, '""')}"`;
                          const rows = [
                            ['Numero', 'Fondo', 'Programa', 'Localidad', 'Tipo', 'MontoTotal', 'Lat', 'Lng', 'Descripcion', 'FichaORFIS'],
                            ...allFilteredOrfisObras.map((o) => [
                              o.Numero,
                              o.Fondo,
                              o.Programa,
                              o.Localidad,
                              o.EsObra ? 'Obra fisica' : 'Accion/Servicio',
                              o.MontoTotal,
                              o.Lat || '',
                              o.Lng || '',
                              o.Descripcion,
                              ORFIS_OBRA_URL(o.Id),
                            ]),
                          ]
                            .map((r) => r.map(esc).join(','))
                            .join('\n');
                          const blob = new Blob(['\uFEFF' + rows], {
                            type: 'text/csv;charset=utf-8;',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `orfis-${orfisResumen?.ejercicio.Ds ?? '2026'}-${selectedMunicipality.id}.csv`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        Descargar CSV
                      </button>
                    )}
                    <button
                      type="button"
                      className="gm-text-link-btn"
                      onClick={() => onLoadOrfisHistory(selectedMunicipality.id)}
                      disabled={orfisHistoryLoading}
                    >
                      {orfisHistoryLoading
                        ? 'Cargando histórico…'
                        : orfisHistoryRows.length > 0
                          ? 'Actualizar histórico 2015–2026'
                          : 'Ver histórico 2015–2026'}
                    </button>
                  </div>
                  {orfisHistoryRows.length > 0 && (
                    <div style={{ marginTop: '14px' }}>
                      <h3 className="gm-section-title" style={{ marginBottom: '6px' }}>
                        Histórico oficial ORFIS (2015–2026)
                      </h3>
                      <table className="gm-table">
                        <thead>
                          <tr>
                            <th scope="col">Año</th>
                            <th scope="col" className="num">Obras</th>
                            <th scope="col" className="num">Total reg.</th>
                            <th scope="col" className="num">Monto</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orfisHistoryRows.map((row) => (
                            <tr
                              key={row.ejercicioId}
                              onClick={() => onChangeOrfisEjercicio(row.ejercicioId)}
                              style={{
                                fontWeight: row.ejercicioId === orfisEjercicioId ? 600 : 400,
                              }}
                            >
                              <td className="tabular-nums">{row.year}</td>
                              <td className="num tabular-nums">{row.fisicas}</td>
                              <td className="num tabular-nums">{row.total}</td>
                              <td className="num tabular-nums">
                                ${decFmt.format(row.monto / 1e6)}M
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {orfisLastUpdated && (
                    <p className="gm-note" style={{ marginTop: '6px' }}>
                      Consultado en vivo en ORFIS (SIMVERP): {orfisLastUpdated}. Nota: <em>Total reg.</em> incluye obras físicas y acciones/gastos operativos (p. ej. FORTAMUNDF).
                    </p>
                  )}
                </div>

                {Object.keys(orfisCountsByMuni).length > 0 && (
                  <div className="gm-section">
                    <h2 className="gm-section-title">
                      Obras totales por municipio (ORFIS 2026)
                    </h2>
                    <table className="gm-table">
                      <thead>
                        <tr>
                          <th scope="col">Municipio</th>
                          <th scope="col" className="num">Obras</th>
                          <th scope="col" className="num">Total reg.</th>
                          <th scope="col" className="num">Monto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...MUNICIPALITIES]
                          .sort(
                            (a, b) =>
                              (orfisCountsByMuni[b.id]?.fisicas ?? 0) -
                              (orfisCountsByMuni[a.id]?.fisicas ?? 0)
                          )
                          .map((m) => {
                            const c = orfisCountsByMuni[m.id];
                            if (!c) return null;
                            return (
                              <tr key={m.id} onClick={() => onSelectMunicipality(m)}>
                                <td>{m.name}</td>
                                <td className="num tabular-nums">{c.fisicas}</td>
                                <td className="num tabular-nums">{c.total}</td>
                                <td className="num tabular-nums">
                                  ${decFmt.format(c.monto / 1e6)}M
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                    <p className="gm-note tabular-nums" style={{ marginTop: '6px' }}>
                      Corredor completo:{' '}
                      <strong>
                        {Object.values(orfisCountsByMuni).reduce((s, c) => s + c.fisicas, 0)} obras
                        físicas
                      </strong>{' '}
                      ·{' '}
                      {Object.values(orfisCountsByMuni).reduce((s, c) => s + c.total, 0)} registros
                      activos · $
                      {decFmt.format(
                        Object.values(orfisCountsByMuni).reduce((s, c) => s + c.monto, 0) / 1e6
                      )}{' '}
                      M MXN.
                    </p>
                  </div>
                )}

                <div className="gm-section">
                  <h2 className="gm-section-title">Rezagos y retos documentados</h2>
                  <p className="gm-copy">{selectedMunicipality.documentedChallenges}</p>
                  <SourceLinks ids={['coneval_orfis', 'prensa_oem']} />
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-datos"
                hidden={municipalTab !== 'datos'}
              >
                <div className="gm-section">
                  <h2 className="gm-section-title">Cédula oficial INEGI / CONEVAL / Hacienda</h2>
                  <div className="gm-facts">
                    <div className="gm-fact-row">
                      <span>Clave municipal INEGI</span>
                      <strong className="tabular-nums">{selectedMunicipality.inegiCode}</strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Población total</span>
                      <strong className="tabular-nums">
                        {intFmt.format(selectedMunicipality.population2020)} hab.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Población en cabecera</span>
                      <strong className="tabular-nums">
                        {intFmt.format(selectedMunicipality.urbanHeadquartersPop)} hab.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Altitud media</span>
                      <strong className="tabular-nums">
                        {intFmt.format(selectedMunicipality.altitudeM)} m s.n.m.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Escolaridad promedio</span>
                      <strong>{selectedMunicipality.avgSchoolingYears}</strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Pobreza moderada</span>
                      <strong className="tabular-nums">
                        {oneDecFmt.format(selectedMunicipality.moderatePovertyPct)}%
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Pobreza extrema</span>
                      <strong className="tabular-nums">
                        {oneDecFmt.format(selectedMunicipality.extremePovertyPct)}%
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Presupuesto / Ingresos 2026</span>
                      <strong className="tabular-nums">
                        ${decFmt.format(selectedMunicipality.budget2026Mxn)} M MXN
                      </strong>
                    </div>
                  </div>
                  <p className="gm-note">{selectedMunicipality.budget2026Note}.</p>
                  <SourceLinks ids={['inegi_censo', 'coneval_orfis', 'sefiplan_congreso']} />
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-fuentes"
                hidden={municipalTab !== 'fuentes'}
              >
                <div className="gm-section">
                  <p className="gm-note" style={{ marginTop: 0 }}>
                    Fuentes oficiales y documentales verificables para {selectedMunicipality.officialName}:
                  </p>
                  <ul className="gm-biblio-list">
                    {selectedMunicipality.sourceIds
                      .map((id) => SOURCES_CATALOG[id])
                      .filter(Boolean)
                      .map((src) => (
                        <li key={src.id} className="gm-biblio-item">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gm-biblio-link"
                          >
                            <span>{src.institution}</span>
                            <Icon name="open_in_new" size={14} />
                          </a>
                          <span className="gm-biblio-doc">{src.documentTitle}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            /* ================= REGIONAL SHEET CONTENT ================= */
            <div>
              <div
                role="tabpanel"
                aria-labelledby="gm-tab-resumen"
                hidden={regionalTab !== 'resumen'}
              >
                <div className="gm-section">
                  <p className="gm-copy">{CORRIDOR_SUMMARY.overview}</p>
                  <div className="gm-facts">
                    <div className="gm-fact-row">
                      <span>Población del corredor (6 mun.)</span>
                      <strong className="tabular-nums">
                        {intFmt.format(CORRIDOR_SUMMARY.corridorPop)} hab.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Zona Metropolitana total (13 mun.)</span>
                      <strong className="tabular-nums">
                        {intFmt.format(CORRIDOR_SUMMARY.metroPop)} hab.
                      </strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Valor Agregado Censal Bruto</span>
                      <strong className="tabular-nums">&gt;$49,000 M MXN</strong>
                    </div>
                  </div>
                  <SourceLinks ids={['inegi_censo', 'inegi_economicos', 'datamexico']} />

                  {/* CalTopo / Swisstopo Interactive Elevation Profile — seamless flow without divider */}
                  <div className="topo-profile-wrap">
                    <ValleyElevationProfile
                      hoveredId={hoveredMunicipalityId}
                      onHover={onHoverMunicipality}
                      onSelect={onSelectMunicipality}
                    />
                  </div>
                </div>

                <div className="gm-section">
                  <div className="gm-section-head">
                    <h2 className="gm-section-title" style={{ margin: 0 }}>
                      Eventos sociales y culturales 2026
                    </h2>
                    <button
                      type="button"
                      className="gm-text-link-btn"
                      onClick={() => onChangeRegionalTab('eventos')}
                    >
                      Ver todos
                    </button>
                  </div>
                  <ul className="gm-place-list">
                    {featuredEvents.map((ev) => {
                      return (
                          <li key={ev.id}>
                          <button
                            type="button"
                            className="gm-place-item"
                            onClick={() => onSelectEvent?.(ev)}
                          >
                            <Icon name={EVENT_ICON_NAMES[ev.category] || "calendar_month"} size={18} filled className="gm-zone-icon" style={{ color: EVENT_CATEGORY_META[ev.category].color }} />
                            <span className="gm-place-item-body">
                              <span className="gm-place-item-name">{ev.title}</span>
                              <span className="gm-place-item-sub">
                                {ev.municipalityName} · {ev.dateLabel}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="gm-section">
                  <h2 className="gm-section-title">
                    Municipios de Altas Montañas ({MUNICIPALITIES.length})
                  </h2>
                  <div className="gm-event-filters" role="group" aria-label="Filtrar por región">
                    {[
                      { id: 'corredor', label: 'Corredor (6)' },
                      { id: 'Altas Montañas', label: 'Altas Montañas' },
                      { id: 'Capital', label: 'Capital' },
                      { id: 'Sotavento', label: 'Sotavento' },
                      { id: 'Olmeca', label: 'Olmeca' },
                      { id: 'Huasteca', label: 'Huasteca' },
                      { id: 'Totonaca', label: 'Totonaca' },
                      { id: 'Papaloapan', label: 'Papaloapan' },
                      { id: 'todos', label: `Todos (${MUNICIPALITIES.length})` },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`gm-event-filter-btn ${subregionFilter === opt.id ? 'is-active' : ''}`}
                        aria-pressed={subregionFilter === opt.id}
                        onClick={() => setSubregionFilter(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <ul className="gm-place-list">
                    {MUNICIPALITIES.filter((m) => {
                      if (subregionFilter === 'corredor') return (m.tier ?? 'core') === 'core';
                      if (subregionFilter === 'todos') return true;
                      return (
                        m.subregion === subregionFilter ||
                        (subregionFilter === 'Altas Montañas' && (m.tier ?? 'core') === 'core')
                      );
                    }).slice(0, 60).map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          className="gm-place-item"
                          onMouseEnter={() => onHoverMunicipality(m.id)}
                          onMouseLeave={() => onHoverMunicipality(null)}
                          onClick={() => onSelectMunicipality(m)}
                        >
                          <Icon name="location_on" size={19} filled className="gm-list-pin" />
                          <span className="gm-place-item-body">
                            <span className="gm-place-item-head">
                              <span className="gm-place-item-name">{m.officialName}</span>
                              <span className="gm-place-item-stat tabular-nums">
                                {intFmt.format(m.population2020)} hab.
                              </span>
                            </span>
                            <span className="gm-place-item-sub">
                              {m.budget2026Mxn > 0
                                ? `Presupuesto 2026: $${decFmt.format(m.budget2026Mxn)} M MXN · ${intFmt.format(m.altitudeM)} m s.n.m.`
                                : `${m.subregion ?? 'Altas Montañas'} · Clave INEGI ${m.inegiCode}`}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="gm-legal-footnote">
                    Datos públicos solo para consulta.{' '}
                    <button type="button" className="gm-legal-trigger" onClick={onOpenLegal}>
                      Aviso legal y términos
                    </button>
                  </p>
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-eventos"
                hidden={regionalTab !== 'eventos'}
              >
                <div className="gm-section">
                  <p className="gm-note" style={{ marginTop: 0, marginBottom: '10px' }}>
                    Ferias, festivales, fiestas patronales y eventos cívicos difundidos por los seis ayuntamientos durante 2026.
                  </p>
                  <div className="gm-event-filters" role="group" aria-label="Filtrar eventos por municipio">
                    <button
                      type="button"
                      className={`gm-event-filter-btn ${eventMuniFilter === 'todos' ? 'is-active' : ''}`}
                      aria-pressed={eventMuniFilter === 'todos'}
                      onClick={() => setEventMuniFilter('todos')}
                    >
                      Todos ({SOCIAL_EVENTS_2026.length})
                    </button>
                    {MUNICIPALITIES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`gm-event-filter-btn ${eventMuniFilter === m.id ? 'is-active' : ''}`}
                        aria-pressed={eventMuniFilter === m.id}
                        onClick={() => setEventMuniFilter(m.id)}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                  <ul className="gm-place-list">
                    {filteredEvents.map((ev) => {
                      return (
                          <li key={ev.id}>
                          <button
                            type="button"
                            className="gm-place-item"
                            onClick={() => onSelectEvent?.(ev)}
                          >
                            <Icon name={EVENT_ICON_NAMES[ev.category] || "calendar_month"} size={18} filled className="gm-zone-icon" style={{ color: EVENT_CATEGORY_META[ev.category].color }} />
                            <span className="gm-place-item-body">
                              <span className="gm-place-item-name">{ev.title}</span>
                              <span className="gm-place-item-sub">
                                {ev.municipalityName} · {ev.dateLabel} · {ev.venue}
                              </span>
                              <span className="gm-event-desc">{ev.summary}</span>
                              <span className="gm-event-source">{ev.sourceLabel}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-vialidad"
                hidden={regionalTab !== 'vialidad'}
              >
                <div className="gm-section">
                  <h2 className="gm-section-title">Clima y visibilidad actual (Open-Meteo)</h2>
                  <div className="gm-facts">
                    {MUNICIPALITIES.filter((m) => (m.tier ?? 'core') === 'core').map((muni) => {
                      const wx = weatherByMuni[muni.id];
                      if (!wx) return null;
                      return (
                        <div key={muni.id} className="gm-fact-row">
                          <strong className="gm-climate-muni">{muni.name}</strong>
                          <span className="gm-climate-val tabular-nums">
                            {wx.temperatureC}°C · {wx.label} · {wx.rainProbPct}% lluvia
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {Object.values(weatherByMuni).some((w) => w.isFogRisk || w.isRainRisk) ? (
                    <p className="gm-weather-alert">
                      <Icon name="warning" size={16} filled />
                      <span>
                        Precaución en carretera: se detecta lluvia o baja visibilidad en la zona. Activa el botón <strong>Lluvia</strong> en el mapa para ver el radar en vivo.
                      </span>
                    </p>
                  ) : (
                    <p className="gm-note">
                      Sin alertas de neblina densa o lluvia fuerte en este momento. Activa <strong>Lluvia</strong> en el mapa para ver el radar en vivo.
                    </p>
                  )}
                </div>

                <div className="gm-section">
                  <h2 className="gm-section-title">Reportes en vivo (Autopista 150D)</h2>
                  <p className="gm-copy">
                    Canales oficiales para revisar cierres, choques, obras o neblina en el tramo Puebla – Cumbres de Maltrata – Orizaba – Veracruz antes de salir.
                  </p>
                  <ul className="gm-place-list">
                    <li>
                      <a
                        href="https://x.com/CAPUFE"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gm-place-item gm-external-row"
                      >
                        <Icon name="warning" size={18} filled className="gm-zone-icon" style={{ color: '#B4532A' }} />
                        <span className="gm-place-item-body">
                          <span className="gm-place-item-name">
                            CAPUFE (@CAPUFE)
                          </span>
                          <span className="gm-place-item-sub">
                            Cierres totales o parciales, accidentes y estado de casetas
                          </span>
                        </span>
                        <Icon name="open_in_new" size={14} className="gm-row-ext" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="tel:074"
                        className="gm-place-item gm-external-row"
                      >
                        <Icon name="call" size={18} filled className="gm-zone-icon" style={{ color: '#2E5E4E' }} />
                        <span className="gm-place-item-body">
                          <span className="gm-place-item-name">
                            Línea CAPUFE 074
                          </span>
                          <span className="gm-place-item-sub">
                            Auxilio vial, grúa, atención médica y reporte de incidentes
                          </span>
                        </span>
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://x.com/GN_Carreteras"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gm-place-item gm-external-row"
                      >
                        <Icon name="directions_car" size={18} filled className="gm-zone-icon" style={{ color: '#37474f' }} />
                        <span className="gm-place-item-body">
                          <span className="gm-place-item-name">
                            Guardia Nacional Carreteras (@GN_Carreteras)
                          </span>
                          <span className="gm-place-item-sub">
                            Alertas oficiales por vehículos varados, lluvia y bloqueos
                          </span>
                        </span>
                        <Icon name="open_in_new" size={14} className="gm-row-ext" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://www.waze.com/es/live-map"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gm-place-item gm-external-row"
                      >
                        <Icon name="route" size={18} filled className="gm-zone-icon" style={{ color: '#1E5F74' }} />
                        <span className="gm-place-item-body">
                          <span className="gm-place-item-name">
                            Mapa en vivo de tráfico (Waze)
                          </span>
                          <span className="gm-place-item-sub">
                            Filas vehiculares y reportes en tiempo real de conductores
                          </span>
                        </span>
                        <Icon name="open_in_new" size={14} className="gm-row-ext" />
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="gm-section">
                  <h2 className="gm-section-title">Carreteras federales (IMT / SICT)</h2>
                  <p className="gm-copy">
                    El <strong>Anuario Estadístico de Colisiones en Carreteras Federales</strong> del Instituto Mexicano del Transporte (IMT) registra los siniestros vigilados por la Guardia Nacional en tramos como la autopista <strong>MEX-150D</strong> (Puebla – Córdoba / Veracruz).
                  </p>
                  <div className="gm-facts">
                    <div className="gm-fact-row">
                      <span>Colisiones federales 2024 (nacional)</span>
                      <strong className="tabular-nums">13,771 (1,812 fallecidos)</strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Colisiones federales 2025 (nacional)</span>
                      <strong className="tabular-nums">~15,000 (+8.9%)</strong>
                    </div>
                    <div className="gm-fact-row">
                      <span>Referencia tramo Puebla – Córdoba (150D)</span>
                      <strong className="tabular-nums">270–400 colisiones/año</strong>
                    </div>
                  </div>
                  <p className="gm-note">
                    El descenso de Cumbres de Maltrata hacia Ciudad Mendoza y Nogales se mantiene entre los tramos de mayor atención por transporte pesado, pendientes pronunciadas y neblina.
                  </p>
                  <SourceLinks ids={['imt_sict', 'capufe_gn']} />
                </div>

                <div className="gm-section">
                  <h2 className="gm-section-title">Accidentes urbanos (INEGI ATUS)</h2>
                  <p className="gm-copy">
                    El programa <strong>ATUS</strong> registra únicamente los accidentes en calles y zonas urbanas o suburbanas (sin autopistas federales). Puedes consultar y descargar los datos abiertos oficiales usando la clave INEGI de cada municipio:
                  </p>
                  <div className="gm-facts">
                    {MUNICIPALITIES.map((m) => (
                      <div key={m.id} className="gm-fact-row">
                        <span>{m.officialName}</span>
                        <strong className="tabular-nums">Clave {m.inegiCode}</strong>
                      </div>
                    ))}
                  </div>
                  <p className="gm-note">
                    Incluye tipo de accidente, vehículos involucrados, hora, día, heridos y fallecidos en el sitio.
                  </p>
                  <SourceLinks ids={['inegi_atus']} />
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-comparativa"
                hidden={regionalTab !== 'comparativa'}
              >
                {veracruzStats && (
                  <VeracruzAnalytics
                    stats={veracruzStats}
                    onSelectMuniId={(id) => {
                      const found = MUNICIPALITIES.find((m) => m.id === id);
                      if (found) onSelectMunicipality(found);
                    }}
                  />
                )}
                <div className="gm-section">
                  <h2 className="gm-section-title">Corredor principal · Presupuesto 2026 (INEGI)</h2>
                  <table className="gm-table">
                    <thead>
                      <tr>
                        <th scope="col">Municipio</th>
                        <th scope="col" className="num">Presup. 2026</th>
                        <th scope="col" className="num">hab/km²</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...MUNICIPALITIES]
                        .filter((m) => (m.tier ?? 'core') === 'core')
                        .sort((a, b) => b.budget2026Mxn - a.budget2026Mxn)
                        .map((m) => (
                          <tr
                            key={m.id}
                            onMouseEnter={() => onHoverMunicipality(m.id)}
                            onMouseLeave={() => onHoverMunicipality(null)}
                            onClick={() => onSelectMunicipality(m)}
                          >
                            <td>{m.name}</td>
                            <td className="num tabular-nums">${decFmt.format(m.budget2026Mxn)}M</td>
                            <td className="num tabular-nums">{intFmt.format(m.densityHabKm2)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <SourceLinks ids={['sefiplan_congreso', 'inegi_censo']} />
                </div>

                <div className="gm-section">
                  <h2 className="gm-section-title">Pobreza multidimensional (CONEVAL)</h2>
                  <table className="gm-table">
                    <thead>
                      <tr>
                        <th scope="col">Municipio</th>
                        <th scope="col" className="num">Total</th>
                        <th scope="col" className="num">Moderada</th>
                        <th scope="col" className="num">Extrema</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...MUNICIPALITIES]
                        .filter((m) => (m.tier ?? 'core') === 'core')
                        .sort((a, b) => b.povertyPct - a.povertyPct)
                        .map((m) => (
                          <tr
                            key={m.id}
                            onMouseEnter={() => onHoverMunicipality(m.id)}
                            onMouseLeave={() => onHoverMunicipality(null)}
                            onClick={() => onSelectMunicipality(m)}
                          >
                            <td>{m.name}</td>
                            <td className="num tabular-nums">{oneDecFmt.format(m.povertyPct)}%</td>
                            <td className="num tabular-nums">
                              {oneDecFmt.format(m.moderatePovertyPct)}%
                            </td>
                            <td className="num tabular-nums">
                              {oneDecFmt.format(m.extremePovertyPct)}%
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <SourceLinks ids={['coneval_orfis']} />
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-lugares"
                hidden={regionalTab !== 'lugares'}
              >
                <div className="gm-section">
                  <p className="gm-note" style={{ marginTop: 0, marginBottom: '10px' }}>
                    Polígonos reales de obras hidráulicas, vialidades, complejos fabriles, reservas y centros históricos documentados en 2026:
                  </p>
                  <ul className="gm-place-list">
                    {MAPPED_ZONES_2026.map((zone) => {
                      return (
                          <li key={zone.id}>
                          <button
                            type="button"
                            className="gm-place-item"
                            onClick={() => onSelectZone(zone)}
                          >
                            <Icon name={THEME_ICON_NAMES[zone.theme] || "account_balance"} size={18} filled className="gm-zone-icon" style={{ color: THEME_META[zone.theme].color }} />
                            <span className="gm-place-item-body">
                              <span className="gm-place-item-name">{zone.name}</span>
                              <span className="gm-place-item-sub">
                                {zone.municipalityName} · {zone.keyFigure}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div
                role="tabpanel"
                aria-labelledby="gm-tab-fuentes"
                hidden={regionalTab !== 'fuentes'}
              >
                <div className="gm-section">
                  <p className="gm-note" style={{ marginTop: 0 }}>
                    Síntesis estrictamente apartidista elaborada a partir de censos oficiales, leyes de ingresos aprobadas e informes públicos 2026:
                  </p>
                  <ul className="gm-biblio-list">
                    {Object.values(SOURCES_CATALOG).map((src) => (
                      <li key={src.id} className="gm-biblio-item">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gm-biblio-link"
                        >
                          <span>{src.institution}</span>
                          <Icon name="open_in_new" size={14} />
                        </a>
                        <span className="gm-biblio-doc">
                          {src.documentTitle} ({src.year})
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="gm-legal-footnote">
                    Sitio independiente de consulta informativa.{' '}
                    <button type="button" className="gm-legal-trigger" onClick={onOpenLegal}>
                      Aviso legal y condiciones de uso
                    </button>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Google Maps Side Collapse Handle */}
        <button
          type="button"
          className="gm-collapse-tab"
          onClick={onTogglePanel}
          aria-label={panelOpen ? 'Contraer panel lateral' : 'Expandir panel lateral'}
          title={panelOpen ? 'Contraer panel lateral' : 'Expandir panel lateral'}
        >
          {panelOpen ? <Icon name="chevron_left" size={18} /> : <Icon name="chevron_right" size={18} />}
        </button>
      </aside>

      {/* Native Accessible Lightbox Dialog for ORFIS Field Photos */}
      <dialog
        ref={dialogRef}
        className="orfis-lightbox"
        aria-labelledby="lightbox-title"
        onClose={() => setLightboxIdx(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setLightboxIdx(null);
        }}
      >
        {activePhoto && (
          <div className="lightbox-card">
            <div className="lightbox-header">
              <div>
                <span className="lightbox-month">{activePhoto.month || 'Reporte ORFIS'}</span>
                <h2 id="lightbox-title" className="lightbox-title">
                  Obra #{selectedOrfisObra?.Numero}
                </h2>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setLightboxIdx(null)}
                aria-label="Cerrar fotografía"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="lightbox-media">
              <img
                src={activePhoto.url}
                alt={activePhoto.caption || activePhoto.month}
                referrerPolicy="no-referrer"
              />
            </div>

            <p className="lightbox-caption">
              {activePhoto.caption || 'Evidencia fotográfica registrada en SIMVER.'}
            </p>

            <div className="lightbox-footer">
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="lightbox-nav-btn"
                  disabled={lightboxIdx === 0}
                  onClick={() =>
                    setLightboxIdx((i) => (i !== null && i > 0 ? i - 1 : i))
                  }
                >
                  <Icon name="chevron_left" size={17} />
                  <span>Anterior</span>
                </button>
                <span className="lightbox-count tabular-nums">
                  {(lightboxIdx ?? 0) + 1} / {orfisObraPhotos.length}
                </span>
                <button
                  type="button"
                  className="lightbox-nav-btn"
                  disabled={lightboxIdx === orfisObraPhotos.length - 1}
                  onClick={() =>
                    setLightboxIdx((i) =>
                      i !== null && i < orfisObraPhotos.length - 1 ? i + 1 : i
                    )
                  }
                >
                  <span>Siguiente</span>
                  <Icon name="chevron_right" size={17} />
                </button>
              </div>
              <a
                href={activePhoto.url}
                target="_blank"
                rel="noopener noreferrer"
                className="gm-source-link"
              >
                <span>Abrir imagen original</span>
                <Icon name="open_in_new" size={14} />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
