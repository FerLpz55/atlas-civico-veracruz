#!/usr/bin/env python3
"""Audita la integridad de los datasets estáticos de un estado bajo frontend/public/data/states/{code}/."""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path


def check_finite(val: object) -> bool:
    return isinstance(val, (int, float)) and math.isfinite(float(val))


def main() -> int:
    parser = argparse.ArgumentParser(description="Valida los JSON de un estado")
    parser.add_argument("--state", required=True, help="Clave INEGI de entidad (ej. 30)")
    args = parser.parse_args()

    base = Path("frontend/public/data/states") / args.state
    required = [
        "munis.json",
        "topology.json",
        "stats-2026.json",
        "pobreza-2020.json",
        "obras-2026.json",
        "photos-2026.json",
        "zones-2026.json",
    ]
    errors: list[str] = []

    for name in required:
        if not (base / name).exists():
            errors.append(f"Falta archivo requerido: {base / name}")

    if errors:
        for err in errors:
            print(f"[ERROR] {err}")
        return 1

    munis = json.loads((base / "munis.json").read_text(encoding="utf-8"))
    topo = json.loads((base / "topology.json").read_text(encoding="utf-8"))
    stats = json.loads((base / "stats-2026.json").read_text(encoding="utf-8"))
    pobreza = json.loads((base / "pobreza-2020.json").read_text(encoding="utf-8"))
    obras = json.loads((base / "obras-2026.json").read_text(encoding="utf-8"))
    photos = json.loads((base / "photos-2026.json").read_text(encoding="utf-8"))
    zones_payload = json.loads((base / "zones-2026.json").read_text(encoding="utf-8"))

    muni_ids = {m["id"] for m in munis}
    topo_geoms = topo.get("objects", {}).get("municipalities", {}).get("geometries", [])
    topo_ids = {g.get("properties", {}).get("id") for g in topo_geoms}

    if muni_ids != topo_ids:
        errors.append(
            f"Desfase munis vs topology: faltan {len(muni_ids - topo_ids)}, sobran {len(topo_ids - muni_ids)}"
        )

    if "2026" not in str(stats.get("source", "")):
        errors.append("stats-2026.json no declara fuente del ejercicio 2026")

    if str(obras.get("ejercicio", "")) != "2026":
        errors.append(f"obras-2026.json declara ejercicio '{obras.get('ejercicio')}' en lugar de '2026'")

    stats_by_muni = stats.get("byMunicipality", {})
    if set(stats_by_muni.keys()) != muni_ids:
        errors.append(f"Desfase stats-2026: {len(stats_by_muni)} vs {len(muni_ids)} municipios")

    pov_by_muni = pobreza.get("byMunicipality", {})
    if set(pov_by_muni.keys()) != muni_ids:
        errors.append(f"Desfase pobreza-2020: {len(pov_by_muni)} vs {len(muni_ids)} municipios")

    sum_monto = 0.0
    sum_fisicas = 0
    for mid, row in stats_by_muni.items():
        if not check_finite(row.get("monto")) or row["monto"] < 0:
            errors.append(f"Monto inválido en {mid}")
        if not check_finite(row.get("perCapita")) or row["perCapita"] < 0:
            errors.append(f"Per cápita inválido en {mid}")
        sum_monto += float(row.get("monto", 0))
        sum_fisicas += int(row.get("fisicas", 0))

    summary_monto = float(stats.get("summary", {}).get("totalMonto", 0))
    if abs(sum_monto - summary_monto) > 1.0:
        errors.append(f"Suma monto ({sum_monto}) != summary ({summary_monto})")

    summary_fisicas = int(stats.get("summary", {}).get("totalObrasFisicas", 0))
    if sum_fisicas != summary_fisicas:
        errors.append(f"Suma obras físicas ({sum_fisicas}) != summary ({summary_fisicas})")

    summary = stats.get("summary", {})
    gini_w = summary.get("giniWeightedPerCapita", -1)
    if not check_finite(gini_w) or not (0 <= float(gini_w) <= 1):
        errors.append(f"giniWeightedPerCapita inválido: {gini_w}")
    top10_pop = summary.get("top10PopSharePct", -1)
    if not check_finite(top10_pop) or not (0 <= float(top10_pop) <= 100):
        errors.append(f"top10PopSharePct inválido: {top10_pop}")

    lorenz = stats.get("lorenz", [])
    if not isinstance(lorenz, list) or len(lorenz) < 2:
        errors.append("lorenz debe contener al menos 2 puntos")
    else:
        if lorenz[0].get("popPct") != 0 or lorenz[0].get("valPct") != 0:
            errors.append("lorenz debe iniciar en (0, 0)")
        if lorenz[-1].get("popPct") != 100 or lorenz[-1].get("valPct") != 100:
            errors.append("lorenz debe terminar en (100, 100)")
        for i in range(len(lorenz) - 1):
            if lorenz[i]["popPct"] > lorenz[i + 1]["popPct"] or lorenz[i]["valPct"] > lorenz[i + 1]["valPct"]:
                errors.append(f"lorenz no monótona en índice {i}")
                break

    hist = stats.get("histogram", [])
    hist_sum = sum(int(b.get("count", 0)) for b in hist) if isinstance(hist, list) else -1
    if hist_sum != int(summary.get("reportingMunicipalities", 0)):
        errors.append(f"Suma histogram ({hist_sum}) != reportingMunicipalities")

    peq = stats.get("povertyEquity", {})
    for corr_key in ("spearmanTotalPerCapita", "spearmanFaismunTotal", "spearmanFaismunExtreme"):
        val = peq.get(corr_key, 99)
        if not check_finite(val) or not (-1 <= float(val) <= 1):
            errors.append(f"povertyEquity.{corr_key} inválido: {val}")
    quartiles = peq.get("quartiles", [])
    if len(quartiles) != 4 or sum(int(q.get("munis", 0)) for q in quartiles) != len(munis):
        errors.append("povertyEquity.quartiles debe tener 4 grupos que sumen todos los municipios")
    for gap in peq.get("priorityGaps", []):
        if gap.get("id") not in muni_ids:
            errors.append(f"priorityGaps referencia municipio desconocido: {gap.get('id')}")

    for mid, row in pov_by_muni.items():
        p_tot = row.get("pobreza", -1)
        p_mod = row.get("moderada", -1)
        p_ext = row.get("extrema", -1)
        if not (0 <= p_tot <= 100) or abs((p_mod + p_ext) - p_tot) > 0.35:
            errors.append(f"Pobreza inconsistente en {mid}: tot={p_tot}, mod={p_mod}, ext={p_ext}")

    pts = obras.get("points", [])
    bad_pts = sum(1 for p in pts if len(p) < 4 or p[3] not in muni_ids)
    if bad_pts > 0:
        errors.append(f"{bad_pts} puntos en obras-2026 con municipio desconocido")

    if not isinstance(photos, dict) or len(photos) == 0:
        errors.append("photos-2026.json debe ser un objeto no vacío")
    else:
        bad_photos = sum(
            1
            for entries in photos.values()
            if not isinstance(entries, list)
            or any(
                not isinstance(item, dict)
                or not str(item.get("url", "")).startswith("https://sim.orfis.gob.mx/")
                for item in entries
            )
        )
        if bad_photos > 0:
            errors.append(f"{bad_photos} obras en photos-2026.json con URL inválida")

    # zones-2026.json: list of curated zones, metadata and geometry together (spec state-catalog).
    zone_themes = {"hidraulica", "vialidad", "patrimonio", "industria", "turismo"}
    zones_list = zones_payload.get("zones", []) if isinstance(zones_payload, dict) else []
    if not isinstance(zones_list, list) or len(zones_list) == 0:
        errors.append("zones-2026.json debe declarar una lista 'zones' no vacía")
        zones_list = []
    seen_zone_ids = set()
    for idx, zone in enumerate(zones_list):
        zid = zone.get("id") if isinstance(zone, dict) else None
        label = zid or f"#{idx}"
        if not isinstance(zone, dict) or not zid:
            errors.append(f"zona {label}: falta 'id'")
            continue
        if zid in seen_zone_ids:
            errors.append(f"zona {zid}: id duplicado")
        seen_zone_ids.add(zid)
        if zone.get("theme") not in zone_themes:
            errors.append(f"zona {zid}: theme '{zone.get('theme')}' no permitido")
        if zone.get("municipalityId") not in muni_ids:
            errors.append(f"zona {zid}: municipalityId '{zone.get('municipalityId')}' no existe en munis.json")
        source_ids = zone.get("sourceIds")
        if not isinstance(source_ids, list) or len(source_ids) == 0:
            errors.append(f"zona {zid}: sin sourceIds")
        elif any(str(sid).startswith("prensa_") for sid in source_ids):
            errors.append(f"zona {zid}: cita prensa como fuente")
        geom = zone.get("geometry")
        if (
            not isinstance(geom, dict)
            or geom.get("type") not in {"Polygon", "MultiPolygon"}
            or not isinstance(geom.get("coordinates"), list)
            or len(geom.get("coordinates", [])) == 0
        ):
            errors.append(f"zona {zid}: geometría inválida")

    print(
        f"Estado {args.state} (2026): {len(munis)} municipios, {len(pts)} obras GPS, "
        f"{len(photos)} obras con fotos, {len(zones_list)} zonas, monto=${sum_monto:,.2f} MXN"
    )
    if errors:
        for err in errors:
            print(f"[ERROR] {err}")
        return 1

    print("VALIDACIÓN OK: 0 errores.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
