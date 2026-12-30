#!/usr/bin/env python3
"""
Veracruz ORFIS 2026 Data Science Pipeline (stdlib-only, zero dependencies).

Pulls live official public-works records for all 212 Veracruz municipalities from
ORFIS SIMVERP (https://sistemas.orfis.gob.mx/SIMVERP/api/) or recomputes metrics
deterministically with --recompute, joins CONEVAL 2020 poverty + INEGI 2020 population,
and computes reproducible civic analytics.

Output: frontend/public/data/states/30/stats-2026.json
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import json
import pathlib
import statistics
import sys
import time
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from analytics_math import (
    build_uniform_histogram,
    compute_gini,
    compute_poverty_equity,
    compute_robust_zscore,
    compute_weighted_lorenz_and_gini,
    percentile_value,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent
STATE_DIR = ROOT / "frontend" / "public" / "data" / "states" / "30"
MUNIS_PATH = STATE_DIR / "munis.json"
POVERTY_PATH = STATE_DIR / "pobreza-2020.json"
OUT_PATH = STATE_DIR / "stats-2026.json"
ORFIS_BASE = "https://sistemas.orfis.gob.mx/SIMVERP/api/"
EJERCICIO_2026_ID = 14


def fetch_muni_obras(muni: dict, max_attempts: int = 3) -> dict:
    orfis_id = muni.get("orfisId", 0)
    if not orfis_id:
        raise RuntimeError(f"Municipio sin orfisId válido: {muni.get('id')}")

    url = f"{ORFIS_BASE}Obras/ObtenerObras?m={orfis_id}&e={EJERCICIO_2026_ID}"
    req = urllib.request.Request(
        url, headers={"Accept": "application/json", "User-Agent": "Mozilla/5.0"}
    )
    data = None
    last_exc: Exception | None = None
    for attempt in range(1, max_attempts + 1):
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            break
        except Exception as exc:
            last_exc = exc
            if attempt < max_attempts:
                time.sleep(2 ** (attempt - 1))

    if data is None or not isinstance(data, list):
        raise RuntimeError(
            f"Fallo al consultar ORFIS para {muni['name']} (m={orfis_id}): {last_exc}"
        )

    activas = [o for o in data if o.get("Activo")]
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


def compute_payload(
    rows: list[dict],
    poverty_by_muni: dict[str, dict],
    generated_at: str,
) -> dict:
    rows = [dict(r) for r in rows]
    rows.sort(key=lambda r: r["id"])

    active_pc = sorted(r["perCapita"] for r in rows if r["monto"] > 0 and r["pop"] > 0)
    mean_pc = statistics.mean(active_pc) if active_pc else 0.0
    median_pc = statistics.median(active_pc) if active_pc else 0.0
    stdev_pc = statistics.pstdev(active_pc) if len(active_pc) > 1 else 0.0
    mad_pc = statistics.median(sorted(abs(x - median_pc) for x in active_pc)) if active_pc else 0.0
    p25_pc = percentile_value(active_pc, 0.25)
    p75_pc = percentile_value(active_pc, 0.75)

    for r in rows:
        pop = float(r.get("pop") or 0)
        r["faismunPerCapita"] = round(float(r.get("faismun", 0.0)) / pop, 2) if pop > 0 else 0.0
        if r["monto"] > 0 and stdev_pc > 0:
            r["zScore"] = round((r["perCapita"] - mean_pc) / stdev_pc, 2)
        else:
            r["zScore"] = 0.0
        r["robustZScore"] = (
            compute_robust_zscore(float(r["perCapita"]), median_pc, mad_pc)
            if r["monto"] > 0
            else 0.0
        )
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
    top10_pop_share = round(sum(r["pop"] for r in by_monto_desc[:10]) / total_pop * 100.0, 1) if total_pop else 0.0
    top20_pop_share = round(sum(r["pop"] for r in by_monto_desc[:20]) / total_pop * 100.0, 1) if total_pop else 0.0

    lorenz_curve, gini_weighted = compute_weighted_lorenz_and_gini(rows, points=20)
    histogram = build_uniform_histogram([float(r["perCapita"]) for r in rows])
    poverty_equity = compute_poverty_equity(rows, poverty_by_muni, p25_pc)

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

    return {
        "generatedAt": generated_at,
        "source": "ORFIS SIMVERP (e=14, 2026) + INEGI Censo 2020 + CONEVAL 2020",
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
            "madPerCapita": round(mad_pc, 2),
            "giniMonto": compute_gini(montos),
            "giniPerCapita": compute_gini([r["perCapita"] for r in rows if r["perCapita"] > 0]),
            "giniWeightedPerCapita": gini_weighted,
            "top10SharePct": top10_share,
            "top20SharePct": top20_share,
            "top10PopSharePct": top10_pop_share,
            "top20PopSharePct": top20_pop_share,
        },
        "lorenz": lorenz_curve,
        "histogram": histogram,
        "povertyEquity": poverty_equity,
        "regions": regions,
        "byMunicipality": {r["id"]: r for r in rows},
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Pipeline estadístico ORFIS 2026 + CONEVAL 2020")
    parser.add_argument(
        "--recompute",
        action="store_true",
        help="Recalcula métricas analíticas desde el corte local de stats-2026.json sin red",
    )
    args = parser.parse_args()

    poverty_raw = json.loads(POVERTY_PATH.read_text(encoding="utf-8"))
    poverty_by_muni = poverty_raw.get("byMunicipality", {})

    if args.recompute:
        current = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        rows = list(current["byMunicipality"].values())
        generated_at = str(current.get("generatedAt") or dt.datetime.now(dt.timezone.utc).isoformat())
        print(f"Recomputing analytics locally for {len(rows)} Veracruz municipalities...")
    else:
        munis = json.loads(MUNIS_PATH.read_text(encoding="utf-8"))
        print(f"Fetching live ORFIS 2026 data for {len(munis)} Veracruz municipalities...")
        rows = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            futures = [pool.submit(fetch_muni_obras, m) for m in munis]
            for idx, fut in enumerate(concurrent.futures.as_completed(futures), 1):
                rows.append(fut.result())
                if idx % 50 == 0 or idx == len(munis):
                    print(f"  progress: {idx}/{len(munis)}")
        generated_at = dt.datetime.now(dt.timezone.utc).isoformat()

    payload = compute_payload(rows, poverty_by_muni, generated_at)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = round(OUT_PATH.stat().st_size / 1024, 1)
    print(f"DONE! Wrote {OUT_PATH} ({size_kb} KB)")
    print("Statewide summary:", json.dumps(payload["summary"], indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
