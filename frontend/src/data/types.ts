import type { MultiPolygon, Polygon } from 'geojson';

export type ZoneTheme = 'hidraulica' | 'vialidad' | 'patrimonio' | 'industria' | 'turismo';

export interface SourceCitation {
  id: string;
  shortName: string;
  institution: string;
  documentTitle: string;
  year: string;
  url: string;
}

export interface MappedZone {
  id: string;
  name: string;
  municipalityId: string;
  municipalityName: string;
  theme: ZoneTheme;
  status2026: string;
  keyFigure: string;
  summary: string;
  sourceIds: string[];
  geometry: Polygon | MultiPolygon;
}

export interface EmergencyContact {
  id: string;
  label: string;
  phone: string;
  detail: string;
  municipalityIds: string[] | 'all';
}

export interface MunicipalityRecord {
  id: string;
  inegiCode: string;
  name: string;
  officialName: string;
  wikiTitle: string;
  tier?: 'core' | 'extended';
  subregion?: string;
  lng: number;
  lat: number;
  population2020: number;
  executiveOverview: string;
  sourceIds: string[];
}

export const THEME_META: Record<ZoneTheme, { label: string; color: string }> = {
  hidraulica: { label: 'Obra hidráulica', color: '#1E5F74' },
  vialidad: { label: 'Vialidad y transporte', color: '#B4532A' },
  patrimonio: { label: 'Patrimonio urbano', color: '#5D4B7A' },
  industria: { label: 'Zona industrial', color: '#9E6224' },
  turismo: { label: 'Reserva y turismo', color: '#2E5E4E' },
};

/** Immutable state catalog, loaded once from /data/states/{code}/ and shared through React. */
export interface StateCatalog {
  municipalities: readonly MunicipalityRecord[];
  byId: ReadonlyMap<string, MunicipalityRecord>;
  zones: readonly MappedZone[];
  zonesById: ReadonlyMap<string, MappedZone>;
  telefericoLine: ReadonlyArray<[number, number]>;
  totalPopulation: number;
}
