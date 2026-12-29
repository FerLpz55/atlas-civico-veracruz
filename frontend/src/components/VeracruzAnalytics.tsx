import { useEffect, useState } from 'react';

export interface VeracruzMuniStat {
  id: string;
  name: string;
  inegiCode: string;
  orfisId: number;
  region: string;
  pop: number;
  fisicas: number;
  total: number;
  monto: number;
  faismun: number;
  fortamundf: number;
  otros: number;
  perCapita: number;
  obraRatio: number;
  zScore: number;
  percentile: number;
}

export interface VeracruzDataset {
  generatedAt: string;
  source: string;
  summary: {
    municipalities: number;
    reportingMunicipalities: number;
    totalPopulation: number;
    totalObrasFisicas: number;
    totalRegistros: number;
    totalMonto: number;
    avgPerCapitaState: number;
    meanPerCapita: number;
    medianPerCapita: number;
    p25PerCapita: number;
    p75PerCapita: number;
    stdevPerCapita: number;
    giniMonto: number;
    giniPerCapita: number;
    top10SharePct: number;
    top20SharePct: number;
  };
  lorenz: Array<{ popPct: number; valPct: number }>;
  histogram: Array<{ label: string; count: number }>;
  regions: Array<{
    region: string;
    munis: number;
    pop: number;
    fisicas: number;
    total: number;
    monto: number;
    perCapita: number;
  }>;
  byMunicipality: Record<string, VeracruzMuniStat>;
}

let cachedPromise: Promise<VeracruzDataset | null> | null = null;

export function useVeracruzStats() {
  const [data, setData] = useState<VeracruzDataset | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!cachedPromise) {
      cachedPromise = fetch('/data/states/30/stats-2026.json')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    cachedPromise.then((res) => {
      if (!cancelled && res) setData(res as VeracruzDataset);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}

const intFmt = new Intl.NumberFormat('es-MX');
const decFmt = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function VeracruzAnalytics({
  stats,
  onSelectMuniId,
}: {
  stats: VeracruzDataset;
  onSelectMuniId: (id: string) => void;
}) {
  const { summary, lorenz, histogram, regions, byMunicipality } = stats;
  const maxHist = Math.max(1, ...histogram.map((b) => b.count));

  const topByMonto = Object.values(byMunicipality)
    .sort((a, b) => b.monto - a.monto)
    .slice(0, 8);
  const maxMonto = Math.max(1, topByMonto[0]?.monto ?? 1);

  const topByPerCapita = Object.values(byMunicipality)
    .filter((m) => m.pop >= 3000 && m.monto > 0)
    .sort((a, b) => b.perCapita - a.perCapita)
    .slice(0, 8);
  const maxPc = Math.max(1, topByPerCapita[0]?.perCapita ?? 1);

  // Lorenz SVG geometry
  const lW = 320;
  const lH = 148;
  const lPad = 24;
  const lPath = lorenz
    .map((pt, i) => {
      const x = lPad + (pt.popPct / 100) * (lW - lPad * 2);
      const y = lH - lPad - (pt.valPct / 100) * (lH - lPad * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const lArea = `${lPath} L${lW - lPad},${lH - lPad} L${lPad},${lH - lPad} Z`;

  return (
    <div className="ver-analytics">
      <div className="gm-section">
        <h2 className="gm-section-title">Panorama estatal Veracruz (ORFIS 2026)</h2>
        <div className="gm-facts">
          <div className="gm-fact-row">
            <span>Municipios con reporte activo</span>
            <strong className="tabular-nums">
              {summary.reportingMunicipalities} / {summary.municipalities}
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Obras físicas registradas</span>
            <strong className="tabular-nums">{intFmt.format(summary.totalObrasFisicas)}</strong>
          </div>
          <div className="gm-fact-row">
            <span>Inversión total registrada</span>
            <strong className="tabular-nums">
              ${decFmt.format(summary.totalMonto / 1e9)} mil M MXN
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Promedio / Mediana por hab.</span>
            <strong className="tabular-nums">
              ${intFmt.format(Math.round(summary.avgPerCapitaState))} / $
              {intFmt.format(Math.round(summary.medianPerCapita))}
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Participación de los 10 mayores</span>
            <strong className="tabular-nums">{summary.top10SharePct}% del total</strong>
          </div>
          <div className="gm-fact-row">
            <span>Participación de los 20 mayores</span>
            <strong className="tabular-nums">{summary.top20SharePct}% del total</strong>
          </div>
        </div>
      </div>

      {/* Concentración del gasto público */}
      <div className="gm-section">
        <h2 className="gm-section-title">Concentración del gasto público</h2>
        <svg
          viewBox={`0 0 ${lW} ${lH}`}
          className="ver-chart-svg"
          role="img"
          aria-label={`Gráfica de concentración del gasto en los 212 municipios de Veracruz. Los 10 municipios con mayor presupuesto reúnen el ${summary.top10SharePct}% del total.`}
        >
          <line
            x1={lPad}
            y1={lH - lPad}
            x2={lW - lPad}
            y2={lPad}
            stroke="#c5ccd6"
            strokeDasharray="3 3"
          />
          <path d={lArea} fill="rgba(30, 58, 95, 0.14)" />
          <path d={lPath} fill="none" stroke="#1E3A5F" strokeWidth="2" />
          <text x={lPad} y={lH - 8} className="ver-svg-label">0%</text>
          <text x={lW / 2} y={lH - 8} textAnchor="middle" className="ver-svg-label">
            Municipios (de menor a mayor monto)
          </text>
          <text x={lW - lPad} y={lH - 8} textAnchor="end" className="ver-svg-label">100%</text>
          <text x={lPad + 4} y={lPad + 10} className="ver-svg-label">
            Línea de reparto igualitario (- - -)
          </text>
        </svg>
        <p className="gm-note">
          Mientras más se separa la línea curva de la diagonal, más se concentra el presupuesto en
          pocos municipios. Los 10 con mayor monto reúnen el{' '}
          <strong>{summary.top10SharePct}%</strong> del gasto estatal.
        </p>
      </div>

      {/* Distribución por habitante */}
      <div className="gm-section">
        <h2 className="gm-section-title">¿Cuánto se invierte por habitante?</h2>
        <div className="ver-hist">
          {histogram.map((bin) => (
            <div key={bin.label} className="ver-hist-col">
              <span className="ver-hist-count tabular-nums">{bin.count}</span>
              <div
                className="ver-hist-bar"
                style={{ height: `${Math.max(4, Math.round((bin.count / maxHist) * 64))}px` }}
                title={`${bin.label}: ${bin.count} municipios`}
              />
              <span className="ver-hist-lbl">{bin.label}</span>
            </div>
          ))}
        </div>
        <p className="gm-note">
          La mitad de los municipios invierte entre{' '}
          <strong className="tabular-nums">
            ${intFmt.format(Math.round(summary.p25PerCapita))} y $
            {intFmt.format(Math.round(summary.p75PerCapita))} MXN por habitante.
          </strong>
        </p>
      </div>

      {/* Top 8 by total investment */}
      <div className="gm-section">
        <h2 className="gm-section-title">Mayor inversión total (Top 8)</h2>
        <div className="ver-bars">
          {topByMonto.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ver-bar-row"
              onClick={() => onSelectMuniId(m.id)}
            >
              <span className="ver-bar-meta">
                <span className="ver-bar-name">{m.name}</span>
                <span className="tabular-nums">${decFmt.format(m.monto / 1e6)} M</span>
              </span>
              <span className="ver-bar-track">
                <span
                  className="ver-bar-fill"
                  style={{ width: `${Math.max(4, (m.monto / maxMonto) * 100)}%` }}
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Top 8 by per-capita investment */}
      <div className="gm-section">
        <h2 className="gm-section-title">Mayor inversión por habitante (Top 8)</h2>
        <div className="ver-bars">
          {topByPerCapita.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ver-bar-row"
              onClick={() => onSelectMuniId(m.id)}
            >
              <span className="ver-bar-meta">
                <span className="ver-bar-name">{m.name}</span>
                <span className="tabular-nums">${intFmt.format(Math.round(m.perCapita))}/hab.</span>
              </span>
              <span className="ver-bar-track">
                <span
                  className="ver-bar-fill is-spruce"
                  style={{ width: `${Math.max(4, (m.perCapita / maxPc) * 100)}%` }}
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Regional breakdown */}
      <div className="gm-section">
        <h2 className="gm-section-title">Inversión por región de Veracruz</h2>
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
            {regions.map((r) => (
              <tr key={r.region}>
                <td>{r.region}</td>
                <td className="num tabular-nums">{r.munis}</td>
                <td className="num tabular-nums">${intFmt.format(Math.round(r.perCapita))}</td>
                <td className="num tabular-nums">${decFmt.format(r.monto / 1e6)}M</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
