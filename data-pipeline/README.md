# Data Pipeline — Atlas Cívico Veracruz (2026)

Scripts de extracción, transformación y validación de datasets oficiales para los **212 municipios de Veracruz**.

## Requisitos

- **Python `>= 3.10`** — solo biblioteca estándar (sin paquetes externos; ver `requirements.txt`).
- **Node.js `>= 20`** — para generación de TopoJSON y validación de arquitectura.

## Scripts disponibles

Ejecuta estos comandos desde la raíz del repositorio:

| Comando raíz | Script | Entrada / Salida |
| :--- | :--- | :--- |
| `npm run validate:data` | `validate_state.py --state 30` | Audita `frontend/public/data/states/30/` (212 municipios, ejercicio `2026`, `4,605` obras GPS, `646` obras con fotos e invariantes estadísticos). |
| `npm run test:analytics` | `test_analytics.py` | Pruebas unitarias en `unittest` para `analytics_math.py` (Lorenz/Gini ponderados, Spearman, Z-score robusto, histograma y brechas). |
| `npm run check:arch` | `check_architecture.mjs` | Verifica fronteras modulares en `frontend/src/`, prohibición de `lucide-react` y límites de líneas. |
| `npm run pipeline:stats` | `build_veracruz_stats.py` | Consulta ORFIS SIMVERP (`e=14, 2026`) con reintentos, cruza con CONEVAL 2020 y actualiza `frontend/public/data/states/30/stats-2026.json`. |
| `npm run pipeline:stats:recompute` | `build_veracruz_stats.py --recompute` | Recalcula de forma determinista las métricas y cruces desde el corte local de `stats-2026.json` y `pobreza-2020.json`. |
| `npm run pipeline:topo` | `build_veracruz_topo.mjs` | Regenera `frontend/public/data/states/30/topology.json` y `munis.json`. |
| `npm run sync:photos` | `fetch_orfis_photos.mjs` | Reindexa evidencia fotográfica SIMVERP hacia `frontend/public/data/states/30/photos-2026.json`. |

## Regla de veracidad

- Nunca edites manualmente cifras ni polígonos para rellenar huecos.
- Cualquier modificación en `frontend/public/data/states/` debe pasar `npm run validate:data` con **0 errores**.
