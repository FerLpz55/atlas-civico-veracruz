import { useEffect, useState } from 'react';
import type { MunicipalityRecord } from '../data/veracruzCatalog';
import { ALLOWED_MEDIA_HOSTS, isAllowedHttpsUrl } from '../utils/security';

export interface MunicipalityWeather {
  temperatureC: number;
  rainProbPct: number;
  precipitationMm: number;
  windKmh: number;
  cloudCoverPct: number;
  visibilityKm: number;
  weatherCode: number;
  label: string;
  isFogRisk: boolean;
  isRainRisk: boolean;
}

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Despejado';
  if (code === 1 || code === 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Neblina';
  if (code >= 51 && code <= 57) return 'Llovizna';
  if (code >= 61 && code <= 67) return 'Lluvia';
  if (code >= 71 && code <= 77) return 'Agua nieve';
  if (code >= 80 && code <= 82) return 'Chubascos';
  if (code >= 95) return 'Tormenta eléctrica';
  return 'Variable';
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
    visibility?: number;
  };
  hourly?: {
    time?: string[];
    precipitation_probability?: number[];
  };
}

function parseEntry(item: OpenMeteoResponse): MunicipalityWeather | null {
  const cur = item.current;
  if (!cur || typeof cur.temperature_2m !== 'number') return null;
  const code = Number(cur.weather_code ?? 0);
  const precip = Number(cur.precipitation ?? 0);
  const visibilityM = Number(cur.visibility ?? 20000);
  const visibilityKm = Math.round((visibilityM / 1000) * 10) / 10;

  // Use the current hour's rain probability (index 0 of today's hourly slice closest to now)
  const probs = item.hourly?.precipitation_probability ?? [];
  const rainProbPct =
    probs.length > 0 ? Math.max(...probs.slice(0, 3).map((v) => Number(v ?? 0))) : 0;

  const isFogRisk = code === 45 || code === 48 || visibilityM < 4000;
  const isRainRisk = precip >= 0.2 || code >= 51 || rainProbPct >= 50;

  return {
    temperatureC: Math.round(cur.temperature_2m),
    rainProbPct: Math.round(rainProbPct),
    precipitationMm: Math.round(precip * 10) / 10,
    windKmh: Math.round(Number(cur.wind_speed_10m ?? 0)),
    cloudCoverPct: Math.round(Number(cur.cloud_cover ?? 0)),
    visibilityKm,
    weatherCode: code,
    label: describeWeatherCode(code),
    isFogRisk,
    isRainRisk,
  };
}

/** Open-Meteo accepts comma-separated coordinate lists, so one call can cover many places. */
function buildOpenMeteoUrl(latitude: string, longitude: string): string {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: 'temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,visibility',
    hourly: 'precipitation_probability',
    forecast_hours: '3',
    timezone: 'America/Mexico_City',
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export function useWeatherData(
  municipalities: readonly MunicipalityRecord[],
  showRainRadar: boolean,
  selectedMunicipality?: { id: string; lat: number; lng: number } | null
) {
  const [weatherByMuni, setWeatherByMuni] = useState<Record<string, MunicipalityWeather>>({});
  const [rainTileUrl, setRainTileUrl] = useState<string | null>(null);

  // Single batched Open-Meteo call for all 6 municipalities (free, no API key, CORS open)
  useEffect(() => {
    let cancelled = false;
    const targetMunis = municipalities.filter((m) => (m.tier ?? 'core') === 'core');
    const lats = targetMunis.map((m) => m.lat.toFixed(4)).join(',');
    const lngs = targetMunis.map((m) => m.lng.toFixed(4)).join(',');
    const url = buildOpenMeteoUrl(lats, lngs);

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((raw: unknown) => {
        if (cancelled || !raw) return;
        const list = Array.isArray(raw) ? (raw as OpenMeteoResponse[]) : [raw as OpenMeteoResponse];
        const next: Record<string, MunicipalityWeather> = {};
        targetMunis.forEach((m, idx) => {
          const entry = list[idx] ? parseEntry(list[idx]) : null;
          if (entry) next[m.id] = entry;
        });
        setWeatherByMuni(next);
      })
      .catch(() => {
        // Silent fail — weather is progressive enhancement
      });

    return () => {
      cancelled = true;
    };
  }, [municipalities]);

  // Fetch live Open-Meteo weather on demand for ANY of the 212 Veracruz municipalities
  useEffect(() => {
    if (!selectedMunicipality) return;
    if (weatherByMuni[selectedMunicipality.id]) return;
    let cancelled = false;
    const url = buildOpenMeteoUrl(
      selectedMunicipality.lat.toFixed(4),
      selectedMunicipality.lng.toFixed(4)
    );

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((raw: unknown) => {
        if (cancelled || !raw) return;
        const entry = parseEntry(raw as OpenMeteoResponse);
        if (entry) {
          setWeatherByMuni((prev) => ({ ...prev, [selectedMunicipality.id]: entry }));
        }
      })
      .catch(() => {
        // Silent fail
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMunicipality, weatherByMuni]);

  // Load RainViewer live precipitation radar tile URL when the user activates "Lluvia"
  useEffect(() => {
    if (!showRainRadar) return;
    let cancelled = false;
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { host?: string; radar?: { past?: Array<{ path?: string }> } } | null) => {
        if (cancelled || !data?.host) return;
        const past = data.radar?.past ?? [];
        const latest = past[past.length - 1];
        if (latest?.path) {
          const candidateUrl = `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
          if (isAllowedHttpsUrl(candidateUrl, ALLOWED_MEDIA_HOSTS.rainTiles)) {
            setRainTileUrl(candidateUrl);
          }
        }
      })
      .catch(() => {
        // Silent fail
      });
    return () => {
      cancelled = true;
    };
  }, [showRainRadar]);

  return { weatherByMuni, rainTileUrl };
}
