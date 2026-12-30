import type { VeracruzDataset } from '../state/useVeracruzStats';
import { intFmt, oneDecFmt } from './sidebar/types';

export function VeracruzAnalytics({
  stats,
  onSelectMuniId,
}: {
  stats: VeracruzDataset;
  onSelectMuniId: (id: string) => void;
}) {
  const { summary, lorenz, histogram, povertyEquity, regions, byMunicipality } = stats;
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
              ${oneDecFmt.format(summary.totalMonto / 1e9)} mil M MXN
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Promedio estatal / Mediana por hab.</span>
            <strong className="tabular-nums">
              ${intFmt.format(Math.round(summary.avgPerCapitaState))} / $
              {intFmt.format(Math.round(summary.medianPerCapita))}
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Los 10 de mayor presupuesto</span>
            <strong className="tabular-nums">
              {summary.top10SharePct}% del gasto
              {summary.top10PopSharePct !== undefined ? ` (${summary.top10PopSharePct}% de hab.)` : ''}
            </strong>
          </div>
          <div className="gm-fact-row">
            <span>Los 20 de mayor presupuesto</span>
            <strong className="tabular-nums">
              {summary.top20SharePct}% del gasto
              {summary.top20PopSharePct !== undefined ? ` (${summary.top20PopSharePct}% de hab.)` : ''}
            </strong>
          </div>
        </div>
        <p className="gm-note">
          Cifras por habitante calculadas con población oficial del Censo INEGI 2020.
        </p>
      </div>

      {/* Reparto del gasto frente a la población */}
      <div className="gm-section">
        <h2 className="gm-section-title">Reparto del gasto frente a la población</h2>
        <svg
          viewBox={`0 0 ${lW} ${lH}`}
          className="ver-chart-svg"
          role="img"
          aria-label={`Gráfica de reparto del presupuesto frente a la población en los ${summary.municipalities} municipios de Veracruz. Los 10 municipios con mayor monto reúnen el ${summary.top10SharePct}% del gasto y el ${summary.top10PopSharePct ?? 30.3}% de los habitantes.`}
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
            Población acumulada (menor a mayor $/hab.)
          </text>
          <text x={lW - lPad} y={lH - 8} textAnchor="end" className="ver-svg-label">100%</text>
          <text x={lPad + 4} y={lPad + 10} className="ver-svg-label">
            Reparto igualitario por habitante (- - -)
          </text>
        </svg>
        <p className="gm-note">
          Mientras más cerca está la curva de la diagonal, más parecido es el gasto por habitante
          entre municipios grandes y pequeños.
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

      {/* Cruce ORFIS 2026 vs CONEVAL 2020 */}
      {povertyEquity && povertyEquity.quartiles.length > 0 && (
        <div className="gm-section">
          <h2 className="gm-section-title">¿Llega más apoyo a los municipios con más pobreza?</h2>
          <table className="gm-table">
            <thead>
              <tr>
                <th scope="col">Nivel de pobreza</th>
                <th scope="col" className="num">Total /hab.</th>
                <th scope="col" className="num">Fondo social /hab.</th>
              </tr>
            </thead>
            <tbody>
              {povertyEquity.quartiles.map((q) => (
                <tr key={q.label}>
                  <td>
                    {q.label}{' '}
                    <span className="gm-note">
                      ({oneDecFmt.format(q.minPovertyPct)}–{oneDecFmt.format(q.maxPovertyPct)}%)
                    </span>
                  </td>
                  <td className="num tabular-nums">${intFmt.format(Math.round(q.totalPerCapita))}</td>
                  <td className="num tabular-nums">${intFmt.format(Math.round(q.faismunPerCapita))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="gm-note">
            Los municipios con mayor pobreza reciben en promedio{' '}
            <strong className="tabular-nums">{oneDecFmt.format(povertyEquity.faismunQ4ToQ1Ratio)}×</strong>{' '}
            más fondo social (FAISMUN) por habitante que el grupo menos pobre (cruce ORFIS 2026 y
            CONEVAL 2020).
          </p>

          {povertyEquity.priorityGaps.length > 0 && (
            <>
              <h3 className="gm-section-title" style={{ marginTop: '14px' }}>
                Alta pobreza y menor inversión por habitante
              </h3>
              <div className="ver-bars">
                {povertyEquity.priorityGaps.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="ver-bar-row"
                    onClick={() => onSelectMuniId(g.id)}
                  >
                    <span className="ver-bar-meta">
                      <span className="ver-bar-name">
                        {g.name} ({oneDecFmt.format(g.pobreza)}% pobreza)
                      </span>
                      <span className="tabular-nums">${intFmt.format(Math.round(g.perCapita))}/hab.</span>
                    </span>
                    <span className="ver-bar-track">
                      <span
                        className="ver-bar-fill is-alert"
                        style={{
                          width: `${Math.max(8, Math.min(100, (g.perCapita / summary.medianPerCapita) * 100))}%`,
                        }}
                      />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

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
                <span className="tabular-nums">${oneDecFmt.format(m.monto / 1e6)} M</span>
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
                <td className="num tabular-nums">${oneDecFmt.format(r.monto / 1e6)}M</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
