#!/usr/bin/env python3
"""Pruebas unitarias para el motor matemático de analítica cívica (stdlib unittest)."""

from __future__ import annotations

import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from analytics_math import (
    build_uniform_histogram,
    compute_poverty_equity,
    compute_robust_zscore,
    compute_spearman,
    compute_weighted_lorenz_and_gini,
)


class AnalyticsMathTest(unittest.TestCase):
    def test_weighted_lorenz_perfect_equality_across_different_populations(self) -> None:
        rows = [
            {"id": "pequeno", "pop": 100, "monto": 200_000.0, "perCapita": 2000.0},
            {"id": "mediano", "pop": 5000, "monto": 10_000_000.0, "perCapita": 2000.0},
            {"id": "grande", "pop": 100_000, "monto": 200_000_000.0, "perCapita": 2000.0},
        ]
        curve, gini = compute_weighted_lorenz_and_gini(rows, points=10)
        self.assertEqual(gini, 0.0)
        self.assertEqual(curve[0], {"popPct": 0.0, "valPct": 0.0})
        self.assertEqual(curve[-1], {"popPct": 100.0, "valPct": 100.0})
        for pt in curve:
            self.assertAlmostEqual(pt["valPct"], pt["popPct"], places=2)

    def test_weighted_lorenz_extreme_concentration_and_monotonicity(self) -> None:
        rows = [
            {"id": f"m{i}", "pop": 10_000, "monto": 0.0, "perCapita": 0.0}
            for i in range(19)
        ] + [{"id": "concentrador", "pop": 10_000, "monto": 1_000_000.0, "perCapita": 100.0}]
        curve, gini = compute_weighted_lorenz_and_gini(rows, points=20)
        self.assertGreater(gini, 0.9)
        self.assertEqual(curve[0], {"popPct": 0.0, "valPct": 0.0})
        self.assertEqual(curve[-1], {"popPct": 100.0, "valPct": 100.0})
        for i in range(len(curve) - 1):
            self.assertLessEqual(curve[i]["popPct"], curve[i + 1]["popPct"])
            self.assertLessEqual(curve[i]["valPct"], curve[i + 1]["valPct"])

    def test_spearman_monotonic_and_ties(self) -> None:
        self.assertEqual(compute_spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1.0)
        self.assertEqual(compute_spearman([1, 2, 3, 4], [40, 30, 20, 10]), -1.0)
        self.assertEqual(compute_spearman([5, 5, 5, 5], [1, 2, 3, 4]), 0.0)
        rho = compute_spearman([1, 2, 2, 4], [10, 20, 30, 40])
        self.assertGreater(rho, 0.9)

    def test_robust_zscore_stability_with_outlier(self) -> None:
        self.assertEqual(compute_robust_zscore(100.0, 100.0, 0.0), 0.0)
        z_hi = compute_robust_zscore(200.0, 100.0, 50.0)
        z_lo = compute_robust_zscore(50.0, 100.0, 50.0)
        self.assertAlmostEqual(z_hi, 1.35, places=2)
        self.assertAlmostEqual(z_lo, -0.67, places=2)

    def test_uniform_histogram_exact_sum(self) -> None:
        vals = [500, 1200, 2500, 3100, 4900, 5500, 9900, 0]
        hist = build_uniform_histogram(vals)
        self.assertEqual(sum(b["count"] for b in hist), 7)
        self.assertEqual(hist[0]["label"], "<$1k")

        no_low = build_uniform_histogram([1200, 2500, 6200])
        self.assertEqual(sum(b["count"] for b in no_low), 3)
        self.assertEqual(no_low[0]["label"], "$1k–2k")

    def test_poverty_equity_quartiles_and_priority_gaps(self) -> None:
        rows = [
            {"id": "m1", "name": "Bajo", "pop": 1000, "monto": 1_000_000.0, "faismun": 200_000.0, "perCapita": 1000.0},
            {"id": "m2", "name": "Medio1", "pop": 1000, "monto": 3_000_000.0, "faismun": 1_500_000.0, "perCapita": 3000.0},
            {"id": "m3", "name": "Medio2", "pop": 1000, "monto": 3_500_000.0, "faismun": 2_000_000.0, "perCapita": 3500.0},
            {"id": "m4", "name": "Alto", "pop": 1000, "monto": 5_000_000.0, "faismun": 4_000_000.0, "perCapita": 5000.0},
            {"id": "m5", "name": "Brecha", "pop": 1000, "monto": 1_500_000.0, "faismun": 800_000.0, "perCapita": 1500.0},
        ]
        pov = {
            "m1": {"pobreza": 25.0, "extrema": 3.0},
            "m2": {"pobreza": 50.0, "extrema": 10.0},
            "m3": {"pobreza": 65.0, "extrema": 18.0},
            "m4": {"pobreza": 90.0, "extrema": 40.0},
            "m5": {"pobreza": 75.0, "extrema": 20.0},
        }
        eq = compute_poverty_equity(rows, pov, p25_per_capita=2000.0)
        self.assertEqual(len(eq["quartiles"]), 4)
        self.assertEqual(sum(q["munis"] for q in eq["quartiles"]), 5)
        self.assertEqual([g["id"] for g in eq["priorityGaps"]], ["m5"])
        self.assertGreater(eq["faismunQ4ToQ1Ratio"], 1.0)


if __name__ == "__main__":
    unittest.main()
