#!/usr/bin/env python3
"""
Veracruz ORFIS 2026 Data Science Pipeline (stdlib-only, zero dependencies).

Pulls live official public-works records for all 212 Veracruz municipalities from
ORFIS SIMVERP (https://sistemas.orfis.gob.mx/SIMVERP/api/), joins them with
INEGI 2020 population (frontend/public/data/states/30/munis.json), and computes reproducible
civic analytics:
  - Per-capita investment ($/hab.), Z-score, and statewide percentile
  - Physical works vs. operational actions ratio
  - Fund breakdown (FAISMUN, FORTAMUNDF, Propios / Otros)
  - Statewide inequality metrics: Gini coefficient, Lorenz curve, Pareto Top 10/20
  - Per-capita investment histogram & regional summaries

Output: frontend/public/data/states/30/stats-2026.json
"""

from __future__ import annotations

import concurrent.futures
import datetime as dt
import json
import math
import pathlib
import statistics
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUNIS_PATH = ROOT / "frontend" / "public" / "data" / "states" / "30" / "munis.json"
OUT_PATH = ROOT / "frontend" / "public" / "data" / "states" / "30" / "stats-2026.json"
ORFIS_BASE = "https://sistemas.orfis.gob.mx/SIMVERP/api/"
EJERCICIO_2026_ID = 14


def fetch_muni_obras(muni: dict) -> dict:
    orfis_id = muni.get("orfisId", 0)
    if not orfis_id:
        return {
            "id": muni["id"],
            "name": muni["name"],
            "inegiCode": muni["inegiCode"],
            "orfisId": 0,
            "region": muni["region"],
            "pop": muni["population2020"],
            "fisicas": 0,
            "total": 0,
            "monto": 0.0,
            "faismun": 0.0,
            "fortamundf": 0.0,
            "otros": 0.0,
            "perCapita": 0.0,
            "obraRatio": 0.0,
        }

    url = f"{ORFIS_BASE}Obras/ObtenerObras?m={orfis_id}&e={EJERCICIO_2026_ID}"
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        print(f"  [warn] {muni['name']} (m={orfis_id}): {exc}")
        data = []

    activas = [o for o in (data if isinstance(data, list) else []) if o.get("Activo")]
    fisicas = sum(1 for o in activas if o.get("EsObra"))
    total = len(activas)
    monto = 0.0
    faismun = 0.0
    fortamundf = 0.0
    otros = 0.0

    for o in activas:
        m_val = float(o.get("MontoTotal") or 0.0)
        monto += m_val
        fondo = str(o.get("Fondo") or "").upper()
        if "FAIS" in fondo:
            faismun += m_val
        elif "FORTA" in fondo:
            fortamundf += m_val
        else:
            otros += m_val

    pop = int(muni.get("population2020") or 0)
    per_capita = round(monto / pop, 2) if pop > 0 else 0.0
    obra_ratio = round((fisicas / total) * 100.0, 1) if total > 0 else 0.0

    return {
        "id": muni["id"],
        "name": muni["name"],
        "inegiCode": muni["inegiCode"],
        "orfisId": orfis_id,
        "region": muni["region"],
        "pop": pop,
        "fisicas": fisicas,
        "total": total,
        "monto": round(monto, 2),
        "faismun": round(faismun, 2),
        "fortamundf": round(fortamundf, 2),
        "otros": round(otros, 2),
        "perCapita": per_capita,
        "obraRatio": obra_ratio,
    }


def compute_gini(values: list[float]) -> float:
    vals = sorted(max(0.0, v) for v in values)
    n = len(vals)
    total = sum(vals)
    if n == 0 or total == 0:
        return 0.0
    weighted_sum = sum((i + 1) * v for i, v in enumerate(vals))
    return round((2.0 * weighted_sum) / (n * total) - (n + 1.0) / n, 4)


def compute_lorenz(values: list[float], points: int = 20) -> list[dict]:
    vals = sorted(max(0.0, v) for v in values)
    n = len(vals)
    total = sum(vals)
    if n == 0 or total == 0:
        return []
    out = [{"popPct": 0.0, "valPct": 0.0}]
    cum = 0.0
    cum_vals = []
    for v in vals:
        cum += v
        cum_vals.append(cum / total)
    for step in range(1, points + 1):
        frac = step / points
        idx = min(n - 1, int(math.ceil(frac * n)) - 1)
        out.append({"popPct": round(frac * 100.0, 1), "valPct": round(cum_vals[idx] * 100.0, 2)})
    return out


def percentile_value(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * p
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] * (c - k) + sorted_vals[c] * (k - f)


def main() -> None:
    munis = json.loads(MUNIS_PATH.read_text(encoding="utf-8"))
    print(f"Fetching live ORFIS 2026 data for {len(munis)} Veracruz municipalities...")

    rows: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(fetch_muni_obras, m) for m in munis]
        for idx, fut in enumerate(concurrent.futures.as_completed(futures), 1):
            rows.append(fut.result())
            if idx % 50 == 0 or idx == len(munis):
                print(f"  progress: {idx}/{len(munis)}")

    rows.sort(key=lambda r: r["id"])

    # Compute descriptive stats & Z-scores on per-capita investment
    active_pc = sorted(r["perCapita"] for r in rows if r["monto"] > 0 and r["pop"] > 0)
    mean_pc = statistics.mean(active_pc) if active_pc else 0.0
    median_pc = statistics.median(active_pc) if active_pc else 0.0
    stdev_pc = statistics.pstdev(active_pc) if len(active_pc) > 1 else 0.0
    p25_pc = percentile_value(active_pc, 0.25)
    p75_pc = percentile_value(active_pc, 0.75)

    for r in rows:
        if r["monto"] > 0 and stdev_pc > 0:
            r["zScore"] = round((r["perCapita"] - mean_pc) / stdev_pc, 2)
        else:
            r["zScore"] = 0.0
        # Statewide percentile rank on per-capita
        if active_pc and r["perCapita"] > 0:
            below = sum(1 for v in active_pc if v <= r["perCapita"])
            r["percentile"] = round((below / len(active_pc)) * 100.0, 1)
        else:
            r["percentile"] = 0.0

    montos = [r["monto"] for r in rows]
    total_monto = sum(montos)
    total_pop = sum(r["pop"] for r in rows)
    total_fisicas = sum(r["fisicas"] for r in rows)
    total_reg = sum(r["total"] for r in rows)
    reporting = sum(1 for r in rows if r["total"] > 0)

    by_monto_desc = sorted(rows, key=lambda r: r["monto"], reverse=True)
    top10_share = round(sum(r["monto"] for r in by_monto_desc[:10]) / total_monto * 100.0, 1) if total_monto else 0.0
    top20_share = round(sum(r["monto"] for r in by_monto_desc[:20]) / total_monto * 100.0, 1) if total_monto else 0.0

    # Histogram bins for per-capita investment ($/hab.)
    bins = [
        (0, 1500, "<$1.5k"),
        (1500, 2500, "$1.5k–2.5k"),
        (2500, 3500, "$2.5k–3.5k"),
        (3500, 4500, "$3.5k–4.5k"),
        (4500, 6000, "$4.5k–6k"),
        (6000, 8000, "$6k–8k"),
        (8000, 1e12, ">$8k"),
    ]
    histogram = []
    for lo, hi, lbl in bins:
        cnt = sum(1 for r in rows if r["perCapita"] > 0 and lo <= r["perCapita"] < hi)
        histogram.append({"label": lbl, "count": cnt})

    # Regional summaries
    reg_map: dict[str, dict] = {}
    for r in rows:
        reg = r["region"]
        entry = reg_map.setdefault(
            reg, {"region": reg, "munis": 0, "pop": 0, "fisicas": 0, "total": 0, "monto": 0.0}
        )
        entry["munis"] += 1
        entry["pop"] += r["pop"]
        entry["fisicas"] += r["fisicas"]
        entry["total"] += r["total"]
        entry["monto"] += r["monto"]

    regions = []
    for entry in reg_map.values():
        entry["monto"] = round(entry["monto"], 2)
        entry["perCapita"] = round(entry["monto"] / entry["pop"], 2) if entry["pop"] > 0 else 0.0
        regions.append(entry)
    regions.sort(key=lambda x: x["monto"], reverse=True)

    payload = {
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": "ORFIS SIMVERP (e=14, 2026) + INEGI Censo 2020",
        "summary": {
            "municipalities": len(rows),
            "reportingMunicipalities": reporting,
            "totalPopulation": total_pop,
            "totalObrasFisicas": total_fisicas,
            "totalRegistros": total_reg,
            "totalMonto": round(total_monto, 2),
            "avgPerCapitaState": round(total_monto / total_pop, 2) if total_pop else 0.0,
            "meanPerCapita": round(mean_pc, 2),
            "medianPerCapita": round(median_pc, 2),
            "p25PerCapita": round(p25_pc, 2),
            "p75PerCapita": round(p75_pc, 2),
            "stdevPerCapita": round(stdev_pc, 2),
            "giniMonto": compute_gini(montos),
            "giniPerCapita": compute_gini([r["perCapita"] for r in rows if r["perCapita"] > 0]),
            "top10SharePct": top10_share,
            "top20SharePct": top20_share,
        },
        "lorenz": compute_lorenz(montos, 20),
        "histogram": histogram,
        "regions": regions,
        "byMunicipality": {r["id"]: r for r in rows},
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = round(OUT_PATH.stat().st_size / 1024, 1)
    print(f"\nDONE! Wrote {OUT_PATH} ({size_kb} KB)")
    print("Statewide summary:", json.dumps(payload["summary"], indent=2))


if __name__ == "__main__":
    main()
