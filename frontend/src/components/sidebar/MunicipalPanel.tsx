import { Icon } from '../Icon';
import type {
  OrfisEjercicio,
  OrfisObra,
  OrfisObraPhoto,
  OrfisPgiTecho,
  OrfisResumen,
} from '../../domain/types';
import {
  EMERGENCY_CONTACTS,
  MAPPED_ZONES_2026,
  SOURCES_CATALOG,
  THEME_META,
  type MappedZone,
  type MunicipalityRecord,
} from '../../data/regionRewind2026';
import type { OrfisHistoryRow, OrfisMuniCount } from '../../state/useOrfisData';
import type { VeracruzDataset } from '../../state/useVeracruzStats';
import type { VeracruzPovertyDataset } from '../../state/usePovertyData';
import { OrfisSection } from './OrfisSection';
import {
  SourceLinks,
  THEME_ICON_NAMES,
  decFmt,
  intFmt,
  oneDecFmt,
  type MunicipalTab,
} from './types';

interface MunicipalPanelProps {
  municipality: MunicipalityRecord;
  municipalTab: MunicipalTab;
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
  veracruzStats?: VeracruzDataset | null;
  povertyStats?: VeracruzPovertyDataset | null;
  onChangeOrfisEjercicio: (id: number) => void;
  onLoadOrfisHistory: (municipalityId: string) => void;
  onSelectMunicipality: (muni: MunicipalityRecord) => void;
  onSelectZone: (zone: MappedZone) => void;
  onSelectOrfisObra: (obra: OrfisObra | null) => void;
  onOpenLightbox: (idx: number) => void;
}

export function MunicipalPanel({
  municipality,
  municipalTab,
  selectedZone,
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
  veracruzStats,
  povertyStats,
  onChangeOrfisEjercicio,
  onLoadOrfisHistory,
  onSelectMunicipality,
  onSelectZone,
  onSelectOrfisObra,
  onOpenLightbox,
}: MunicipalPanelProps) {
  const muniZones = MAPPED_ZONES_2026.filter((z) => z.municipalityId === municipality.id);
  const verStat = veracruzStats?.byMunicipality[municipality.id];
  const verRank =
    verStat && veracruzStats
      ? (() => {
          const all = Object.values(veracruzStats.byMunicipality).sort(
            (a, b) => b.perCapita - a.perCapita
          );
          const idx = all.findIndex((m) => m.id === municipality.id);
          return idx >= 0 ? { rank: idx + 1, total: all.length } : null;
        })()
      : null;
  const povStat = povertyStats?.byMunicipality[municipality.id];
  const totalPov = povStat?.pobreza ?? municipality.povertyPct;
  const modPov = povStat?.moderada ?? municipality.moderatePovertyPct;
  const extPov = povStat?.extrema ?? municipality.extremePovertyPct;

  return (
    <div>
      <div role="tabpanel" aria-labelledby="gm-tab-resumen" hidden={municipalTab !== 'resumen'}>
        <div className="gm-section">
          {selectedZone && selectedZone.municipalityId === municipality.id && (
            <div className="gm-active-zone">
              <div className="gm-zone-head">
                <Icon
                  name={THEME_ICON_NAMES[selectedZone.theme] || 'account_balance'}
                  size={17}
                  filled
                  style={{ color: THEME_META[selectedZone.theme].color }}
                />
                <strong>{selectedZone.name}</strong>
              </div>
              <p className="gm-zone-meta">
                {selectedZone.status2026} · {selectedZone.keyFigure}
              </p>
              <p className="gm-copy">{selectedZone.summary}</p>
              <SourceLinks ids={selectedZone.sourceIds} />
            </div>
          )}

          <p className="gm-copy">{municipality.executiveOverview}</p>

          <div className="gm-facts">
            <div className="gm-fact-row">
              <span>Población total (INEGI 2020)</span>
              <strong className="tabular-nums">{intFmt.format(municipality.population2020)} hab.</strong>
            </div>
            {municipality.budget2026Mxn > 0 && (
              <div className="gm-fact-row">
                <span>Presupuesto / Ingresos 2026</span>
                <strong className="tabular-nums">${decFmt.format(municipality.budget2026Mxn)} M MXN</strong>
              </div>
            )}
            {municipality.areaKm2 > 0 && (
              <div className="gm-fact-row">
                <span>Superficie y densidad</span>
                <strong className="tabular-nums">
                  {oneDecFmt.format(municipality.areaKm2)} km² · {intFmt.format(municipality.densityHabKm2)} hab/km²
                </strong>
              </div>
            )}
            <div className="gm-fact-row">
              <span>Pobreza multidimensional</span>
              <strong className="tabular-nums">
                {totalPov > 0
                  ? `${oneDecFmt.format(totalPov)}% (CONEVAL 2020)`
                  : 'Consulta CONEVAL'}
              </strong>
            </div>
            {verStat && (
              <>
                <div className="gm-fact-row">
                  <span>Inversión ORFIS 2026 / hab.</span>
                  <strong className="tabular-nums">${intFmt.format(Math.round(verStat.perCapita))} MXN</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Posición en Veracruz ($/hab.)</span>
                  <strong className="tabular-nums">
                    {verRank
                      ? `Lugar #${verRank.rank} de ${verRank.total} en Veracruz`
                      : `Arriba del ${Math.round(verStat.percentile)}% de los municipios`}
                  </strong>
                </div>
              </>
            )}
          </div>
        </div>

        {muniZones.length > 0 && (
          <div className="gm-section">
            <h2 className="gm-section-title">Zonas trazadas en el mapa</h2>
            <ul className="gm-place-list">
              {muniZones.map((zone) => (
                <li key={zone.id}>
                  <button
                    type="button"
                    className={`gm-place-item ${selectedZone?.id === zone.id ? 'is-selected' : ''}`}
                    onClick={() => onSelectZone(zone)}
                  >
                    <Icon
                      name={THEME_ICON_NAMES[zone.theme] || 'account_balance'}
                      size={18}
                      filled
                      className="gm-zone-icon"
                      style={{ color: THEME_META[zone.theme].color }}
                    />
                    <span className="gm-place-item-body">
                      <span className="gm-place-item-name">{zone.name}</span>
                      <span className="gm-place-item-sub">{zone.keyFigure}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="gm-section">
          <h2 className="gm-section-title">Teléfonos de emergencia</h2>
          <ul className="gm-place-list">
            {EMERGENCY_CONTACTS.filter(
              (c) => c.municipalityIds === 'all' || c.municipalityIds.includes(municipality.id)
            ).map((contact) => (
              <li key={contact.id}>
                <a href={`tel:${contact.phone}`} className="gm-place-item gm-external-row">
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

      <div role="tabpanel" aria-labelledby="gm-tab-informe" hidden={municipalTab !== 'informe'}>
        {municipality.reportSections.map((sec) => (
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

        <OrfisSection
          municipality={municipality}
          selectedOrfisObra={selectedOrfisObra}
          orfisEjercicios={orfisEjercicios}
          orfisEjercicioId={orfisEjercicioId}
          orfisResumen={orfisResumen}
          orfisCountsByMuni={orfisCountsByMuni}
          orfisLastUpdated={orfisLastUpdated}
          orfisPgiTechos={orfisPgiTechos}
          orfisObraPhotos={orfisObraPhotos}
          orfisPhotosLoading={orfisPhotosLoading}
          orfisLoading={orfisLoading}
          orfisError={orfisError}
          orfisPortalUrl={orfisPortalUrl}
          orfisHistoryRows={orfisHistoryRows}
          orfisHistoryLoading={orfisHistoryLoading}
          onChangeOrfisEjercicio={onChangeOrfisEjercicio}
          onLoadOrfisHistory={onLoadOrfisHistory}
          onSelectMunicipality={onSelectMunicipality}
          onSelectOrfisObra={onSelectOrfisObra}
          onOpenLightbox={onOpenLightbox}
        />

        <div className="gm-section">
          <h2 className="gm-section-title">Rezagos y retos documentados</h2>
          <p className="gm-copy">{municipality.documentedChallenges}</p>
          <SourceLinks ids={['coneval_orfis', 'orfis_simver']} />
        </div>
      </div>

      <div role="tabpanel" aria-labelledby="gm-tab-datos" hidden={municipalTab !== 'datos'}>
        <div className="gm-section">
          <h2 className="gm-section-title">Cédula oficial INEGI / CONEVAL / ORFIS</h2>
          <div className="gm-facts">
            <div className="gm-fact-row">
              <span>Clave municipal INEGI</span>
              <strong className="tabular-nums">{municipality.inegiCode}</strong>
            </div>
            <div className="gm-fact-row">
              <span>Población total (2020)</span>
              <strong className="tabular-nums">{intFmt.format(municipality.population2020)} hab.</strong>
            </div>
            {municipality.altitudeM > 0 && (
              <div className="gm-fact-row">
                <span>Altitud media</span>
                <strong className="tabular-nums">{intFmt.format(municipality.altitudeM)} m s.n.m.</strong>
              </div>
            )}
            <div className="gm-fact-row">
              <span>Escolaridad promedio</span>
              <strong>{municipality.avgSchoolingYears}</strong>
            </div>
            {totalPov > 0 && (
              <>
                <div className="gm-fact-row">
                  <span>Pobreza moderada</span>
                  <strong className="tabular-nums">{oneDecFmt.format(modPov)}%</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Pobreza extrema</span>
                  <strong className="tabular-nums">{oneDecFmt.format(extPov)}%</strong>
                </div>
              </>
            )}
            {povStat && (
              <>
                <div className="gm-fact-row">
                  <span>Rezago educativo</span>
                  <strong className="tabular-nums">{oneDecFmt.format(povStat.rezagoEdu)}%</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Sin acceso a salud</span>
                  <strong className="tabular-nums">{oneDecFmt.format(povStat.sinSalud)}%</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Sin seguridad social</span>
                  <strong className="tabular-nums">{oneDecFmt.format(povStat.sinSegSoc)}%</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Carencia en servicios básicos</span>
                  <strong className="tabular-nums">{oneDecFmt.format(povStat.serviciosBas)}%</strong>
                </div>
                <div className="gm-fact-row">
                  <span>Carencia alimentaria</span>
                  <strong className="tabular-nums">{oneDecFmt.format(povStat.alimentacion)}%</strong>
                </div>
              </>
            )}
            {municipality.budget2026Mxn > 0 && (
              <div className="gm-fact-row">
                <span>Presupuesto / Ingresos 2026</span>
                <strong className="tabular-nums">${decFmt.format(municipality.budget2026Mxn)} M MXN</strong>
              </div>
            )}
          </div>
          <p className="gm-note">{municipality.budget2026Note}.</p>
          <SourceLinks ids={['inegi_censo', 'coneval_orfis', 'sefiplan_congreso']} />
        </div>
      </div>

      <div role="tabpanel" aria-labelledby="gm-tab-fuentes" hidden={municipalTab !== 'fuentes'}>
        <div className="gm-section">
          <p className="gm-note" style={{ marginTop: 0 }}>
            Fuentes oficiales y documentales verificables para {municipality.officialName}:
          </p>
          <ul className="gm-biblio-list">
            {municipality.sourceIds
              .map((id) => SOURCES_CATALOG[id])
              .filter(Boolean)
              .map((src) => (
                <li key={src.id} className="gm-biblio-item">
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="gm-biblio-link">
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
  );
}
