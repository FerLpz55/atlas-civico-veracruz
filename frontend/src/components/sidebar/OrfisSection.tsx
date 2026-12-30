import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { getAuditProvider } from '../../providers/registry';
import { sanitizeCsvCell } from '../../utils/security';
import {
  obraLngLat,
  type OrfisEjercicio,
  type OrfisObra,
  type OrfisObraPhoto,
  type OrfisPgiTecho,
  type OrfisResumen,
} from '../../domain/types';
import {
  MUNICIPALITIES,
  type MunicipalityRecord,
} from '../../data/regionRewind2026';
import type { OrfisHistoryRow, OrfisMuniCount } from '../../state/useOrfisData';
import { decFmt, intFmt, normalizeSearchText } from './types';

interface OrfisSectionProps {
  municipality: MunicipalityRecord;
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
  onChangeOrfisEjercicio: (id: number) => void;
  onLoadOrfisHistory: (municipalityId: string) => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onSelectOrfisObra: (obra: OrfisObra | null) => void;
  onOpenLightbox: (idx: number) => void;
}

export function OrfisSection({
  municipality,
  selectedOrfisObra,
  orfisEjercicios,
  orfisEjercicioId,
  orfisResumen,
  orfisCountsByMuni,
  orfisLastUpdated,
  orfisPgiTechos,
  orfisObraPhotos,
  orfisPhotosLoading,
  orfisLoading,
  orfisError,
  orfisPortalUrl,
  orfisHistoryRows,
  orfisHistoryLoading,
  onChangeOrfisEjercicio,
  onLoadOrfisHistory,
  onSelectMunicipality,
  onSelectOrfisObra,
  onOpenLightbox,
}: OrfisSectionProps) {
  const [orfisFilter, setOrfisFilter] = useState('');
  const [showAllOrfis, setShowAllOrfis] = useState(false);
  const selectedCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowAllOrfis(false);
  }, [municipality.id, orfisFilter]);

  useEffect(() => {
    const card = selectedCardRef.current;
    if (!selectedOrfisObra || !card) return;
    const scroller = card.closest('.gm-panel-scroll') as HTMLElement | null;
    if (!scroller) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cardRect = card.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    const targetTop = Math.max(0, scroller.scrollTop + (cardRect.top - scrollerRect.top) - 12);
    scroller.scrollTo({
      top: targetTop,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [selectedOrfisObra?.Id]);

  const allFilteredObras = useMemo(() => {
    if (!orfisResumen) return [];
    const q = normalizeSearchText(orfisFilter);
    return q
      ? orfisResumen.obras.filter(
          (o) =>
            normalizeSearchText(o.Descripcion).includes(q) ||
            normalizeSearchText(o.Programa).includes(q) ||
            normalizeSearchText(o.Fondo).includes(q) ||
            normalizeSearchText(o.Localidad).includes(q)
        )
      : orfisResumen.obras;
  }, [orfisResumen, orfisFilter]);

  const visibleObras = useMemo(
    () => (showAllOrfis ? allFilteredObras : allFilteredObras.slice(0, 25)),
    [allFilteredObras, showAllOrfis]
  );

  const exportCsv = () => {
    const rows = [
      ['Numero', 'Fondo', 'Programa', 'Localidad', 'Tipo', 'MontoTotal', 'Lat', 'Lng', 'Descripcion', 'FichaORFIS'],
      ...allFilteredObras.map((o) => [
        o.Numero,
        o.Fondo,
        o.Programa,
        o.Localidad,
        o.EsObra ? 'Obra fisica' : 'Accion/Servicio',
        o.MontoTotal,
        o.Lat || '',
        o.Lng || '',
        o.Descripcion,
        getAuditProvider('30').getWorkUrl(o.Id),
      ]),
    ]
      .map((r) => r.map(sanitizeCsvCell).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orfis-${orfisResumen?.ejercicio.Ds ?? '2026'}-${municipality.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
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
          <p className="gm-note">No se pudo conectar en este momento ({orfisError}).</p>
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
                  {orfisResumen.registros} ({orfisResumen.obrasFisicas} obras · {orfisResumen.conGps} con GPS)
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

            {selectedOrfisObra && (
              <div ref={selectedCardRef} className="orfis-selected-card">
                <div className="orfis-selected-head">
                  <span className="orfis-selected-num">Obra #{selectedOrfisObra.Numero}</span>
                  <div className="orfis-selected-actions">
                    <a
                      href={getAuditProvider('30').getWorkUrl(selectedOrfisObra.Id)}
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
                        onClick={() => onOpenLightbox(idx)}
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
                Fondos PGI registrados: {orfisPgiTechos.map((t) => t.clave || t.fondo).filter(Boolean).join(', ')}.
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

            {visibleObras.length === 0 ? (
              <div className="orfis-empty">
                <p className="gm-note">No se encontraron obras con &ldquo;{orfisFilter}&rdquo;.</p>
                {orfisFilter && (
                  <button type="button" className="gm-clear-filter-btn" onClick={() => setOrfisFilter('')}>
                    Limpiar filtro
                  </button>
                )}
              </div>
            ) : (
              <ul className="orfis-list">
                {visibleObras.map((obra) => {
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
                          <strong className="tabular-nums">${intFmt.format(Math.round(obra.MontoTotal))}</strong>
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

            {allFilteredObras.length > visibleObras.length && (
              <button
                type="button"
                className="gm-clear-filter-btn orfis-more-btn"
                onClick={() => setShowAllOrfis(true)}
              >
                Ver todas las obras ({allFilteredObras.length})
              </button>
            )}
          </>
        )}

        <div className="gm-sources-inline" style={{ marginTop: '10px', alignItems: 'center' }}>
          <a href={orfisPortalUrl} target="_blank" rel="noopener noreferrer" className="gm-source-link">
            <span>Portal oficial SIMVER / COMVER (ORFIS)</span>
            <Icon name="open_in_new" size={13} />
          </a>
          {allFilteredObras.length > 0 && (
            <button type="button" className="gm-text-link-btn" onClick={exportCsv}>
              Descargar CSV
            </button>
          )}
          <button
            type="button"
            className="gm-text-link-btn"
            onClick={() => onLoadOrfisHistory(municipality.id)}
            disabled={orfisHistoryLoading}
          >
            {orfisHistoryLoading
              ? 'Cargando histórico…'
              : orfisHistoryRows.length > 0
                ? 'Actualizar histórico 2015–2026'
                : 'Ver histórico 2015–2026'}
          </button>
        </div>

        {orfisHistoryLoading && (
          <div className="orfis-loading" role="status">
            <progress className="orfis-progress" aria-label="Cargando histórico ORFIS" />
            <span>Consultando 12 ejercicios fiscales en ORFIS (2015–2026)…</span>
          </div>
        )}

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
                    style={{ fontWeight: row.ejercicioId === orfisEjercicioId ? 600 : 400 }}
                  >
                    <td className="tabular-nums">{row.year}</td>
                    <td className="num tabular-nums">{row.fisicas}</td>
                    <td className="num tabular-nums">{row.total}</td>
                    <td className="num tabular-nums">${decFmt.format(row.monto / 1e6)}M</td>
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
          <h2 className="gm-section-title">Municipios consultados en esta sesión</h2>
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
                .filter((m) => orfisCountsByMuni[m.id])
                .sort((a, b) => (orfisCountsByMuni[b.id]?.fisicas ?? 0) - (orfisCountsByMuni[a.id]?.fisicas ?? 0))
                .map((m) => {
                  const c = orfisCountsByMuni[m.id];
                  if (!c) return null;
                  return (
                    <tr key={m.id} onClick={() => onSelectMunicipality(m)}>
                      <td>{m.name}</td>
                      <td className="num tabular-nums">{c.fisicas}</td>
                      <td className="num tabular-nums">{c.total}</td>
                      <td className="num tabular-nums">${decFmt.format(c.monto / 1e6)}M</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
