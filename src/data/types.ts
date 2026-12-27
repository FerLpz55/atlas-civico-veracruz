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

export interface ReportSection {
  heading: string;
  body: string;
  figures?: Array<{ label: string; value: string }>;
  sourceIds: string[];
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
  urbanHeadquartersPop: number;
  areaKm2: number;
  densityHabKm2: number;
  altitudeM: number;
  budget2026Mxn: number;
  budget2026Note: string;
  povertyPct: number;
  extremePovertyPct: number;
  moderatePovertyPct: number;
  avgSchoolingYears: string;
  economicProfile: string;
  executiveOverview: string;
  reportSections: ReportSection[];
  documentedChallenges: string;
  sourceIds: string[];
}

export const THEME_META: Record<ZoneTheme, { label: string; color: string }> = {
  hidraulica: { label: 'Obra hidráulica', color: '#1E5F74' },
  vialidad: { label: 'Vialidad y transporte', color: '#B4532A' },
  patrimonio: { label: 'Patrimonio urbano', color: '#5D4B7A' },
  industria: { label: 'Zona industrial', color: '#9E6224' },
  turismo: { label: 'Reserva y turismo', color: '#2E5E4E' },
};
