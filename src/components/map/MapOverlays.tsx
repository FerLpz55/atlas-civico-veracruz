import type { MutableRefObject, RefObject } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { Icon } from '../Icon';

export type MapLayerMode = 'choropleth' | 'poverty' | 'zones' | 'boundaries';

const LAYER_CHIPS: Array<{ id: MapLayerMode; label: string }> = [
  { id: 'choropleth', label: 'Inversión $/hab.' },
  { id: 'poverty', label: 'Pobreza' },
  { id: 'zones', label: 'Obras y puntos' },
  { id: 'boundaries', label: 'Solo límites' },
];

interface MapOverlaysProps {
  panelOpen: boolean;
  is3D: boolean;
  showContours: boolean;
  showRainRadar: boolean;
  layerMode: MapLayerMode;
  selectedMunicipalityId: string | null;
  mapRef: MutableRefObject<MapLibreMap | null>;
  coordsSpanRef: RefObject<HTMLSpanElement | null>;
  elevSpanRef: RefObject<HTMLSpanElement | null>;
  compassSvgRef: RefObject<SVGSVGElement | null>;
  onChangeLayerMode: (mode: MapLayerMode) => void;
  onToggleContours: () => void;
  onToggleRainRadar: () => void;
  onToggle3D: () => void;
  onOpenHelp: () => void;
  onResetRegion: () => void;
}

export function MapOverlays({
  panelOpen,
  is3D,
  showContours,
  showRainRadar,
  layerMode,
  selectedMunicipalityId,
  mapRef,
  coordsSpanRef,
  elevSpanRef,
  compassSvgRef,
  onChangeLayerMode,
  onToggleContours,
  onToggleRainRadar,
  onToggle3D,
  onOpenHelp,
  onResetRegion,
}: MapOverlaysProps) {
  return (
    <>
      <div className={`gm-chips-bar ${panelOpen ? 'is-shifted' : ''}`}>
        <div className="gm-segmented" role="radiogroup" aria-label="Capas cartográficas">
          {LAYER_CHIPS.map((chip) => {
            const active = layerMode === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`gm-seg-btn ${active ? 'is-active' : ''}`}
                onClick={() => onChangeLayerMode(chip.id)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="gm-chip-group" role="group" aria-label="Capas opcionales">
          <button
            type="button"
            className={`gm-chip gm-chip-topo ${showContours ? 'is-active' : ''}`}
            aria-pressed={showContours}
            onClick={onToggleContours}
            title="Mostrar u ocultar las líneas de altura de los cerros"
          >
            <Icon name="terrain" size={16} />
            <span>Alturas del terreno</span>
          </button>

          <button
            type="button"
            className={`gm-chip gm-chip-topo ${showRainRadar ? 'is-active' : ''}`}
            aria-pressed={showRainRadar}
            onClick={onToggleRainRadar}
            title="Mostrar u ocultar el radar de lluvia en vivo (RainViewer)"
          >
            <Icon name="rainy" size={16} />
            <span>Lluvia</span>
          </button>

          <button
            type="button"
            className="gm-chip gm-chip-help"
            onClick={onOpenHelp}
            title="Abrir guía rápida de cómo usar el mapa"
          >
            <Icon name="help" size={16} />
            <span>Ayuda</span>
          </button>
        </div>
      </div>

      {selectedMunicipalityId === 'nogales' && (
        <div className="map-emblem-wrap" aria-hidden="true">
          <img
            src="/escudo-nogales.svg"
            alt="Escudo de Nogales, Veracruz"
            className="map-emblem-img"
            draggable={false}
          />
        </div>
      )}

      {layerMode !== 'boundaries' && (
        <div className={`gm-legend ${panelOpen ? 'is-shifted' : ''}`}>
          {layerMode === 'zones' ? (
            <div className="gm-legend-row">
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#1E5F74', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Agua y drenaje</span>
              </span>
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#B4532A', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Vialidad y urbanización</span>
              </span>
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#5D4B7A', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Educación y equipamiento</span>
              </span>
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#9E6224', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Vivienda y electrificación</span>
              </span>
              <span className="gm-legend-item">
                <span className="gm-dot" style={{ background: '#2E5E4E', border: '1.5px solid #fff' }} aria-hidden="true" />
                <span>Campo y medio ambiente</span>
              </span>
            </div>
          ) : layerMode === 'poverty' ? (
            <div className="gm-choro-box">
              <span className="gm-choro-label">Pobreza municipal (CONEVAL 2020)</span>
              <div className="gm-choro-ramp">
                <span style={{ background: '#fef0d9' }} />
                <span style={{ background: '#fdcc8a' }} />
                <span style={{ background: '#fc8d59' }} />
                <span style={{ background: '#e34a33' }} />
                <span style={{ background: '#b30000' }} />
              </div>
              <span className="gm-choro-range">&lt;45% – &gt;80%</span>
            </div>
          ) : (
            <div className="gm-choro-box">
              <span className="gm-choro-label">Inversión ORFIS 2026 ($/hab.)</span>
              <div className="gm-choro-ramp">
                <span style={{ background: '#dce6f1' }} />
                <span style={{ background: '#9bb6d4' }} />
                <span style={{ background: '#5c84b1' }} />
                <span style={{ background: '#2e5783' }} />
                <span style={{ background: '#1E3A5F' }} />
              </div>
              <span className="gm-choro-range">&lt;$2k – &gt;$4.6k</span>
            </div>
          )}
        </div>
      )}

      <div className={`topo-telemetry-bar ${panelOpen ? 'is-shifted' : ''}`} aria-hidden="true">
        <span ref={coordsSpanRef} className="tabular-nums">
          19°36&apos;00&quot; N  96°27&apos;00&quot; O
        </span>
        <span className="telemetry-sep">·</span>
        <span ref={elevSpanRef} className="tabular-nums">
          — m s.n.m.
        </span>
      </div>

      <div className={`gm-camera-stack ${panelOpen ? 'is-panel-open' : ''}`} role="group" aria-label="Controles de cámara">
        <button
          type="button"
          className="gm-cam-card gm-mode-toggle"
          onClick={onToggle3D}
          aria-pressed={is3D}
          aria-label={is3D ? 'Vista 3D activa. Cambiar a vista plana 2D' : 'Vista plana 2D activa. Cambiar a vista 3D'}
          title={is3D ? 'Cambiar a vista plana 2D' : 'Activar relieve 3D'}
        >
          {is3D ? '3D' : '2D'}
        </button>

        <div className="gm-cam-card gm-cam-group">
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() => mapRef.current?.easeTo({ bearing: 0, pitch: is3D ? 42 : 0, duration: 420 })}
            aria-label="Orientar al norte"
            title="Brújula (clic para orientar al norte)"
          >
            <svg ref={compassSvgRef} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ transition: 'transform 60ms linear' }}>
              <polygon points="12,3 15.2,12 8.8,12" fill="#ea4335" />
              <polygon points="12,21 15.2,12 8.8,12" fill="#9aa0a6" />
              <circle cx="12" cy="12" r="1.6" fill="#202124" />
            </svg>
          </button>

          <button
            type="button"
            className="gm-cam-btn"
            onClick={onResetRegion}
            aria-label="Ver todo Veracruz"
            title="Encuadrar los 212 municipios de Veracruz"
          >
            <Icon name="my_location" size={18} />
          </button>
        </div>

        <div className="gm-cam-card gm-cam-group">
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() => mapRef.current?.zoomIn({ duration: 220 })}
            aria-label="Acercar"
            title="Acercar"
          >
            <Icon name="add" size={20} />
          </button>
          <button
            type="button"
            className="gm-cam-btn"
            onClick={() => mapRef.current?.zoomOut({ duration: 220 })}
            aria-label="Alejar"
            title="Alejar"
          >
            <Icon name="remove" size={20} />
          </button>
        </div>
      </div>
    </>
  );
}
