"""Funciones estadísticas puras para la analítica cívica de Veracruz (stdlib únicamente)."""

from __future__ import annotations

import math
import statistics


def percentile_value(sorted_vals: list[float], p: float) -> float:
    """Interpolación lineal R-7 sobre una lista ordenada."""
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * p
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] * (c - k) + sorted_vals[c] * (k - f)


def compute_gini(values: list[float]) -> float:
    """Coeficiente de Gini estándar para valores no negativos."""
    vals = sorted(max(0.0, v) for v in values)
    n = len(vals)
    total = sum(vals)
    if n == 0 or total == 0:
        return 0.0
    weighted_sum = sum((i + 1) * v for i, v in enumerate(vals))
    return round((2.0 * weighted_sum) / (n * total) - (n + 1.0) / n, 4)


def compute_weighted_lorenz_and_gini(
    rows: list[dict], points: int = 20
) -> tuple[list[dict], float]:
    """Curva de Lorenz y Gini ponderados por población (ordenado por $/hab.)."""
    valid = [
        r for r in rows if float(r.get("pop", 0)) > 0 and float(r.get("monto", 0)) >= 0
    ]
    valid.sort(key=lambda r: float(r.get("perCapita", 0.0)))
    total_pop = sum(float(r["pop"]) for r in valid)
    total_monto = sum(float(r["monto"]) for r in valid)
    if not valid or total_pop <= 0 or total_monto <= 0:
        return [], 0.0

    xs = [0.0]
    ys = [0.0]
    cum_pop = 0.0
    cum_monto = 0.0
    area = 0.0
    prev_x = 0.0
    prev_y = 0.0

    for r in valid:
        cum_pop += float(r["pop"])
        cum_monto += float(r["monto"])
        x = cum_pop / total_pop
        y = cum_monto / total_monto
        area += (x - prev_x) * (y + prev_y) / 2.0
        xs.append(x)
        ys.append(y)
        prev_x, prev_y = x, y

    gini = round(max(0.0, min(1.0, 1.0 - 2.0 * area)), 4)

    curve = [{"popPct": 0.0, "valPct": 0.0}]
    seg = 0
    for step in range(1, points + 1):
        target_x = step / points
        while seg + 1 < len(xs) - 1 and xs[seg + 1] < target_x:
            seg += 1
        x0, x1 = xs[seg], xs[seg + 1]
        y0, y1 = ys[seg], ys[seg + 1]
        if x1 > x0:
            t = max(0.0, min(1.0, (target_x - x0) / (x1 - x0)))
            y_interp = y0 + t * (y1 - y0)
        else:
            y_interp = y1
        curve.append(
            {
                "popPct": round(target_x * 100.0, 1),
                "valPct": round(y_interp * 100.0, 2),
            }
        )

    curve[-1] = {"popPct": 100.0, "valPct": 100.0}
    return curve, gini


def compute_robust_zscore(value: float, median: float, mad: float) -> float:
    """Z-score robusto usando mediana y MAD (resistente a valores atípicos)."""
    if mad <= 0:
        return 0.0
    return round(0.6745 * (value - median) / mad, 2)


def _average_ranks(xs: list[float]) -> list[float]:
    indexed = sorted(enumerate(xs), key=lambda t: t[1])
    out = [0.0] * len(xs)
    i = 0
    while i < len(indexed):
        j = i
        while j + 1 < len(indexed) and indexed[j + 1][1] == indexed[i][1]:
            j += 1
        avg_rank = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            out[indexed[k][0]] = avg_rank
        i = j + 1
    return out


def compute_spearman(xs: list[float], ys: list[float]) -> float:
    """Correlación de rangos de Spearman con manejo de empates."""
    if len(xs) != len(ys) or len(xs) < 2:
        return 0.0
    rx = _average_ranks(xs)
    ry = _average_ranks(ys)
    mx = statistics.mean(rx)
    my = statistics.mean(ry)
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    den_x = sum((a - mx) ** 2 for a in rx)
    den_y = sum((b - my) ** 2 for b in ry)
    den = math.sqrt(den_x * den_y)
    return round(num / den, 4) if den > 0 else 0.0


def build_uniform_histogram(per_capita_values: list[float]) -> list[dict]:
    """Histograma de inversión por habitante con intervalos uniformes de $1,000 MXN."""
    active = [v for v in per_capita_values if v > 0]
    bins = [
        (0, 1000, "<$1k"),
        (1000, 2000, "$1k–2k"),
        (2000, 3000, "$2k–3k"),
        (3000, 4000, "$3k–4k"),
        (4000, 5000, "$4k–5k"),
        (5000, 6000, "$5k–6k"),
        (6000, 1e12, ">$6k"),
    ]
    out = []
    for lo, hi, lbl in bins:
        cnt = sum(1 for v in active if lo <= v < hi)
        if lo == 0 and cnt == 0:
            continue
        out.append({"label": lbl, "count": cnt})
    return out


def compute_poverty_equity(
    rows: list[dict],
    poverty_by_muni: dict[str, dict],
    p25_per_capita: float,
    min_poverty_gap_pct: float = 70.0,
) -> dict:
    """Cruza inversión ORFIS con pobreza CONEVAL (Spearman, cuartiles y brechas)."""
    joined = [
        (r, poverty_by_muni[r["id"]])
        for r in rows
        if float(r.get("pop", 0)) > 0 and r["id"] in poverty_by_muni
    ]
    if not joined:
        return {
            "spearmanTotalPerCapita": 0.0,
            "spearmanFaismunTotal": 0.0,
            "spearmanFaismunExtreme": 0.0,
            "faismunQ4ToQ1Ratio": 0.0,
            "gapThresholds": {
                "minPovertyPct": min_poverty_gap_pct,
                "maxPerCapita": round(p25_per_capita, 2),
            },
            "quartiles": [],
            "priorityGaps": [],
        }

    p_tot = [float(p["pobreza"]) for _, p in joined]
    p_ext = [float(p["extrema"]) for _, p in joined]
    pc_tot = [float(r["perCapita"]) for r, _ in joined]
    pc_fais = [float(r.get("faismun", 0.0)) / float(r["pop"]) for r, _ in joined]

    joined_sorted = sorted(joined, key=lambda item: float(item[1]["pobreza"]))
    n = len(joined_sorted)
    labels = ["Menor pobreza", "Media-baja", "Media-alta", "Mayor pobreza"]
    quartiles = []
    for q in range(4):
        start = (q * n) // 4
        end = ((q + 1) * n) // 4
        chunk = joined_sorted[start:end]
        q_pop = sum(float(r["pop"]) for r, _ in chunk)
        q_monto = sum(float(r["monto"]) for r, _ in chunk)
        q_fais = sum(float(r.get("faismun", 0.0)) for r, _ in chunk)
        quartiles.append(
            {
                "label": labels[q],
                "minPovertyPct": round(float(chunk[0][1]["pobreza"]), 1),
                "maxPovertyPct": round(float(chunk[-1][1]["pobreza"]), 1),
                "munis": len(chunk),
                "pop": int(q_pop),
                "totalPerCapita": round(q_monto / q_pop, 2) if q_pop > 0 else 0.0,
                "faismunPerCapita": round(q_fais / q_pop, 2) if q_pop > 0 else 0.0,
            }
        )

    q1_fais = quartiles[0]["faismunPerCapita"]
    q4_fais = quartiles[3]["faismunPerCapita"]
    ratio = round(q4_fais / q1_fais, 2) if q1_fais > 0 else 0.0

    gaps = []
    for r, p in joined:
        pov_pct = float(p["pobreza"])
        pc = float(r["perCapita"])
        if pov_pct >= min_poverty_gap_pct and pc < p25_per_capita:
            gaps.append(
                {
                    "id": r["id"],
                    "name": r["name"],
                    "pop": int(r["pop"]),
                    "pobreza": round(pov_pct, 1),
                    "extrema": round(float(p["extrema"]), 1),
                    "perCapita": round(pc, 2),
                    "faismunPerCapita": round(float(r.get("faismun", 0.0)) / float(r["pop"]), 2),
                }
            )
    gaps.sort(key=lambda g: (-g["pobreza"], g["perCapita"]))

    return {
        "spearmanTotalPerCapita": compute_spearman(p_tot, pc_tot),
        "spearmanFaismunTotal": compute_spearman(p_tot, pc_fais),
        "spearmanFaismunExtreme": compute_spearman(p_ext, pc_fais),
        "faismunQ4ToQ1Ratio": ratio,
        "gapThresholds": {
            "minPovertyPct": min_poverty_gap_pct,
            "maxPerCapita": round(p25_per_capita, 2),
        },
        "quartiles": quartiles,
        "priorityGaps": gaps,
    }
