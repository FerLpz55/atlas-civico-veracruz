import { useMemo, useState } from 'react';
import { Icon } from '../Icon';
import {
  STATE_SUMMARY_COPY,
  SOURCES_CATALOG,
  type MunicipalityRecord,
} from '../../data/veracruzCatalog';
import { useCatalog } from '../../state/CatalogContext';
import { VeracruzAnalytics } from '../VeracruzAnalytics';
import type { VeracruzDataset } from '../../state/useVeracruzStats';
import {
  SourceLinks,
  intFmt,
  oneDecFmt,
  type RegionalTab,
} from './types';

type MuniSortKey = 'monto' | 'perCapita' | 'pop' | 'name';

const VERACRUZ_REGIONS = [
  'todos',
  'Altas Montañas',
  'Capital',
  'Huasteca',
  'Los Tuxtlas',
  'Nautla',
  'Olmeca',
  'Papaloapan',
  'Sotavento',
  'Totonaca',
] as const;

const OFFICIAL_SOURCE_IDS = new Set([
  'orfis_simver',
  'inegi_censo',
  'inegi_economicos',
  'coneval_orfis',
  'sefiplan_congreso',
  'gob_veracruz_siop',
  'imt_sict',
  'capufe_gn',
  'inegi_atus',
  'datamexico',
  'pnt_nacional',
]);

interface RegionalPanelProps {
  regionalTab: RegionalTab;
  veracruzStats?: VeracruzDataset | null;
  onHoverMunicipality: (id: string | null) => void;
  onChangeRegionalTab: (tab: RegionalTab) => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onOpenLegal: () => void;
}

export function RegionalPanel({
  regionalTab,
  veracruzStats,
  onHoverMunicipality,
  onChangeRegionalTab,
  onSelectMunicipality,
  onOpenLegal,
}: RegionalPanelProps) {
  const catalog = useCatalog();
  const [regionFilter, setRegionFilter] = useState<string>('todos');
  const [sortBy, setSortBy] = useState<MuniSortKey>('monto');
  const [showAllMunis, setShowAllMunis] = useState(false);

  const topFiveMonto = useMemo(() => {
    if (!veracruzStats) return [];
    return Object.values(veracruzStats.byMunicipality)
      .sort((a, b) => b.monto - a.monto)
      .slice(0, 5);
  }, [veracruzStats]);

  const sortedFilteredMunis = useMemo(() => {
    const base =
      regionFilter === 'todos'
        ? catalog.municipalities
        : catalog.municipalities.filter((m) => (m.subregion ?? 'Altas Montañas') === regionFilter);

    const byId = veracruzStats?.byMunicipality;
    return [...base].sort((a, b) => {
      if (sortBy === 'name') return a.officialName.localeCompare(b.officialName, 'es');
      if (sortBy === 'pop') return b.population2020 - a.population2020;
      const sa = byId?.[a.id];
      const sb = byId?.[b.id];
      if (sortBy === 'perCapita') return (sb?.perCapita ?? 0) - (sa?.perCapita ?? 0);
      return (sb?.monto ?? 0) - (sa?.monto ?? 0);
    });
  }, [catalog, regionFilter, sortBy, veracruzStats]);

  const visibleMunis = showAllMunis ? sortedFilteredMunis : sortedFilteredMunis.slice(0, 40);

  const officialSources = useMemo(
    () =>
      Object.values(SOURCES_CATALOG).filter((src) => OFFICIAL_SOURCE_IDS.has(src.id)),
    []
  );

  const handleJumpToRegion = (regionName: string) => {
    setRegionFilter(regionName);
    setShowAllMunis(true);
    onChangeRegionalTab('municipios');
  };

  return (
    <div>
      {/* Resumen */}
      <div role="tabpanel" aria-labelledby="gm-tab-resumen" hidden={regionalTab !== 'resumen'}>
        <div className="gm-section">
          <p className="gm-copy">{STATE_SUMMARY_COPY.overview}</p>
          <div className="gm-facts">
            <div className="gm-fact-row">
              <span>Población estatal (INEGI 2020)</span>
              <strong className="tabular-nums">
                {intFmt.format(catalog.totalPopulation)} hab.
              </strong>
            </div>
            <div className="gm-fact-row">
              <span>Municipios con reporte ORFIS 2026</span>
              <strong className="tabular-nums">
                {veracruzStats?.summary.reportingMunicipalities ?? 212} / 212
              </strong>
            </div>
            {veracruzStats && (
              <>
                <div className="gm-fact-row">
                  <span>Obras físicas registradas</span>
                  <strong className="tabular-nums">
                    {intFmt.format(veracruzStats.summary.totalObrasFisicas)} obras
                  </strong>
                </div>
                <div className="gm-fact-row">
                  <span>Inversión total (ORFIS 2026)</span>
                  <strong className="tabular-nums">
                    ${oneDecFmt.format(veracruzStats.summary.totalMonto / 1e9)} mil M MXN
                  </strong>
                </div>
                <div className="gm-fact-row">
                  <span>Promedio estatal por habitante</span>
                  <strong className="tabular-nums">
                    ${intFmt.format(Math.round(veracruzStats.summary.avgPerCapitaState))} MXN/hab.
                  </strong>
                </div>
              </>
            )}
          </div>
          <SourceLinks ids={['orfis_simver', 'inegi_censo', 'coneval_orfis']} />
        </div>

        {veracruzStats && (
          <div className="gm-section">
            <div className="gm-section-head">
              <h2 className="gm-section-title" style={{ margin: 0 }}>
                Las 9 regiones de Veracruz
              </h2>
              <button
                type="button"
                className="gm-text-link-btn"
                onClick={() => onChangeRegionalTab('cifras')}
              >
                Ver análisis
              </button>
            </div>
            <table className="gm-table">
              <thead>
                <tr>
                  <th scope="col">Región</th>
                  <th scope="col" className="num">Mun.</th>
                  <th scope="col" className="num">$/hab.</th>
                  <th scope="col" className="num">Monto</th>
                </tr>
              </thead>
              <tbody>
                {veracruzStats.regions.map((r) => (
                  <tr key={r.region}>
                    <td>
                      <button
                        type="button"
                        className="gm-row-btn"
                        onClick={() => handleJumpToRegion(r.region)}
                      >
                        {r.region}
                      </button>
                    </td>
                    <td className="num tabular-nums">{r.munis}</td>
                    <td className="num tabular-nums">${intFmt.format(Math.round(r.perCapita))}</td>
                    <td className="num tabular-nums">${oneDecFmt.format(r.monto / 1e6)}M</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {topFiveMonto.length > 0 && (
          <div className="gm-section">
            <div className="gm-section-head">
              <h2 className="gm-section-title" style={{ margin: 0 }}>
                Mayor inversión registrada (2026)
              </h2>
              <button
                type="button"
                className="gm-text-link-btn"
                onClick={() => {
                  setRegionFilter('todos');
                  setSortBy('monto');
                  onChangeRegionalTab('municipios');
                }}
              >
                Ver 212
              </button>
            </div>
            <ul className="gm-place-list">
              {topFiveMonto.map((st) => {
                const muni = catalog.byId.get(st.id);
                if (!muni) return null;
                return (
                  <li key={st.id}>
                    <button
                      type="button"
                      className="gm-place-item"
                      onMouseEnter={() => onHoverMunicipality(muni.id)}
                      onMouseLeave={() => onHoverMunicipality(null)}
                      onClick={() => onSelectMunicipality(muni)}
                    >
                      <Icon name="location_on" size={18} filled className="gm-list-pin" />
                      <span className="gm-place-item-body">
                        <span className="gm-place-item-head">
                          <span className="gm-place-item-name">{muni.officialName}</span>
                          <span className="gm-place-item-stat tabular-nums">
                            ${oneDecFmt.format(st.monto / 1e6)}M
                          </span>
                        </span>
                        <span className="gm-place-item-sub">
                          {st.region} · {intFmt.format(st.fisicas)} obras · ${intFmt.format(Math.round(st.perCapita))}/hab.
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="gm-legal-footnote">
              Datos públicos solo para consulta.{' '}
              <button type="button" className="gm-legal-trigger" onClick={onOpenLegal}>
                Aviso legal y términos
              </button>
            </p>
          </div>
        )}
      </div>

      {/* Cifras */}
      <div role="tabpanel" aria-labelledby="gm-tab-cifras" hidden={regionalTab !== 'cifras'}>
        {veracruzStats ? (
          <VeracruzAnalytics
            stats={veracruzStats}
            onSelectMuniId={(id) => {
              const found = catalog.byId.get(id);
              if (found) onSelectMunicipality(found);
            }}
          />
        ) : (
          <div className="gm-section">
            <p className="gm-note">Cargando estadísticas estatales de ORFIS 2026…</p>
          </div>
        )}
      </div>

      {/* Municipios */}
      <div role="tabpanel" aria-labelledby="gm-tab-municipios" hidden={regionalTab !== 'municipios'}>
        <div className="gm-section">
          <div className="gm-section-head" style={{ marginBottom: '10px' }}>
            <h2 className="gm-section-title" style={{ margin: 0 }}>
              {regionFilter === 'todos'
                ? 'Los 212 municipios'
                : `${regionFilter} (${sortedFilteredMunis.length})`}
            </h2>
            <label className="gm-sort-control">
              <span className="sr-only">Ordenar municipios por</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MuniSortKey)}
                className="gm-sort-select"
              >
                <option value="monto">Mayor inversión</option>
                <option value="perCapita">$/habitante</option>
                <option value="pop">Población</option>
                <option value="name">A–Z</option>
              </select>
            </label>
          </div>

          <fieldset className="gm-event-filters" aria-label="Filtrar por región">
            {VERACRUZ_REGIONS.map((region) => (
              <button
                key={region}
                type="button"
                className={`gm-event-filter-btn ${regionFilter === region ? 'is-active' : ''}`}
                aria-pressed={regionFilter === region}
                onClick={() => {
                  setRegionFilter(region);
                  setShowAllMunis(false);
                }}
              >
                {region === 'todos' ? `Todos (${catalog.municipalities.length})` : region}
              </button>
            ))}
          </fieldset>

          <ul className="gm-place-list">
            {visibleMunis.map((m) => {
              const st = veracruzStats?.byMunicipality[m.id];
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    className="gm-place-item"
                    onMouseEnter={() => onHoverMunicipality(m.id)}
                    onMouseLeave={() => onHoverMunicipality(null)}
                    onClick={() => onSelectMunicipality(m)}
                  >
                    <Icon name="location_on" size={18} filled className="gm-list-pin" />
                    <span className="gm-place-item-body">
                      <span className="gm-place-item-head">
                        <span className="gm-place-item-name">{m.officialName}</span>
                        <span className="gm-place-item-stat tabular-nums">
                          {sortBy === 'pop'
                            ? `${intFmt.format(m.population2020)} hab.`
                            : sortBy === 'perCapita' && st
                              ? `$${intFmt.format(Math.round(st.perCapita))}/hab.`
                              : st
                                ? `$${oneDecFmt.format(st.monto / 1e6)}M`
                                : `${intFmt.format(m.population2020)} hab.`}
                        </span>
                      </span>
                      <span className="gm-place-item-sub">
                        {st
                          ? `${st.region} · ${intFmt.format(st.fisicas)} obras · ${intFmt.format(m.population2020)} hab.`
                          : `${m.subregion ?? 'Veracruz'} · INEGI ${m.inegiCode}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {!showAllMunis && sortedFilteredMunis.length > visibleMunis.length && (
            <button
              type="button"
              className="gm-show-more-btn"
              onClick={() => setShowAllMunis(true)}
            >
              Mostrar los {sortedFilteredMunis.length} municipios
            </button>
          )}
        </div>
      </div>

      {/* Vialidad */}
      <div role="tabpanel" aria-labelledby="gm-tab-vialidad" hidden={regionalTab !== 'vialidad'}>
        <div className="gm-section">
          <h2 className="gm-section-title">Reportes oficiales en carreteras federales</h2>
          <ul className="gm-place-list">
            <li>
              <a href="https://x.com/CAPUFE" target="_blank" rel="noopener noreferrer" className="gm-place-item gm-external-row">
                <Icon name="warning" size={18} filled className="gm-zone-icon" style={{ color: '#B4532A' }} />
                <span className="gm-place-item-body">
                  <span className="gm-place-item-name">CAPUFE (@CAPUFE)</span>
                  <span className="gm-place-item-sub">Cierres totales o parciales, accidentes y casetas</span>
                </span>
                <Icon name="open_in_new" size={14} className="gm-row-ext" />
              </a>
            </li>
            <li>
              <a href="tel:074" className="gm-place-item gm-external-row">
                <Icon name="call" size={18} filled className="gm-zone-icon" style={{ color: '#2E5E4E' }} />
                <span className="gm-place-item-body">
                  <span className="gm-place-item-name">Línea CAPUFE 074</span>
                  <span className="gm-place-item-sub">Auxilio vial, grúa y reporte de incidentes</span>
                </span>
              </a>
            </li>
            <li>
              <a href="https://x.com/GN_Carreteras" target="_blank" rel="noopener noreferrer" className="gm-place-item gm-external-row">
                <Icon name="directions_car" size={18} filled className="gm-zone-icon" style={{ color: '#37474f' }} />
                <span className="gm-place-item-body">
                  <span className="gm-place-item-name">Guardia Nacional (@GN_Carreteras)</span>
                  <span className="gm-place-item-sub">Alertas oficiales por vehículos varados y bloqueos</span>
                </span>
                <Icon name="open_in_new" size={14} className="gm-row-ext" />
              </a>
            </li>
            <li>
              <a href="https://www.waze.com/es/live-map" target="_blank" rel="noopener noreferrer" className="gm-place-item gm-external-row">
                <Icon name="route" size={18} filled className="gm-zone-icon" style={{ color: '#1E5F74' }} />
                <span className="gm-place-item-body">
                  <span className="gm-place-item-name">Mapa en vivo de tráfico (Waze)</span>
                  <span className="gm-place-item-sub">Filas vehiculares y reportes en tiempo real</span>
                </span>
                <Icon name="open_in_new" size={14} className="gm-row-ext" />
              </a>
            </li>
          </ul>
          <p className="gm-note">
            Activa el botón <strong>Lluvia</strong> en el mapa para superponer el radar de precipitación en vivo (RainViewer) sobre todo el estado de Veracruz.
          </p>
        </div>

        <div className="gm-section">
          <h2 className="gm-section-title">Estadística oficial de siniestros (IMT / SICT / INEGI)</h2>
          <p className="gm-copy">
            El <strong>Anuario Estadístico de Colisiones en Carreteras Federales</strong> (IMT/SICT) y la estadística <strong>ATUS</strong> (INEGI) documentan accidentes en la red federal y zonas urbanas de Veracruz y el país.
          </p>
          <div className="gm-facts">
            <div className="gm-fact-row">
              <span>Colisiones federales 2024 (IMT)</span>
              <strong className="tabular-nums">13,771 (1,812 fallecidos)</strong>
            </div>
            <div className="gm-fact-row">
              <span>Colisiones federales 2025 (est.)</span>
              <strong className="tabular-nums">~15,000 (+8.9%)</strong>
            </div>
          </div>
          <SourceLinks ids={['imt_sict', 'capufe_gn', 'inegi_atus']} />
        </div>
      </div>

      {/* Fuentes */}
      <div role="tabpanel" aria-labelledby="gm-tab-fuentes" hidden={regionalTab !== 'fuentes'}>
        <div className="gm-section">
          <p className="gm-note" style={{ marginTop: 0 }}>
            Datasets oficiales, censos públicos y portales institucionales verificables utilizados en los 212 municipios de Veracruz:
          </p>
          <ul className="gm-biblio-list">
            {officialSources.map((src) => (
              <li key={src.id} className="gm-biblio-item">
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="gm-biblio-link">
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
  );
}
