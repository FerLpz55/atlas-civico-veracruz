export interface StateConfig {
  code: string;
  slug: string;
  name: string;
  providerId: 'orfis' | 'aseh' | 'shcp';
  center: [number, number];
  initialZoom: number;
  minZoom: number;
  maxZoom: number;
  maxBounds: [[number, number], [number, number]];
  municipalitiesCount: number;
  defaultYear: string;
}

export interface FiscalYearOption {
  id: number | string;
  label: string;
}

export interface WorkItem {
  id: number;
  programaId: number;
  programa: string;
  numero: string;
  descripcion: string;
  localidadId: number;
  claveLocalidad: string;
  municipioId: number;
  localidad: string;
  lat: number;
  lng: number;
  fondo: string;
  latLocalidad: number;
  lngLocalidad: number;
  esObra: boolean;
  activo: boolean;
  montoTotal: number;
  nombreMunicipio: string;
}

export interface WorkPhoto {
  url: string;
  caption: string;
  month: string;
}

export interface ProgramTecho {
  id: number;
  fondo: string;
  techoFinanciero: number;
  montoAprobado: number;
  montoDisponible: number;
  clave: string;
}

export interface WorkSummary {
  ejercicio: string;
  ejercicioId: number | string;
  registros: number;
  obrasFisicas: number;
  acciones: number;
  geolocalizadas: number;
  montoTotal: number;
  porFondo: Array<{ fondo: string; count: number; monto: number }>;
  porPrograma: Array<{ programa: string; count: number; monto: number }>;
  obras: WorkItem[];
}

export interface StateAuditProvider {
  readonly id: string;
  readonly sourceLabel: string;
  readonly supportsPhotos: boolean;
  readonly supportsHistory: boolean;
  getFiscalYears(): FiscalYearOption[];
  getExternalEntityId(municipalitySlug: string): number | string | null;
  getMunicipalityWorks(externalId: number | string, yearId: number | string): Promise<WorkSummary>;
  getProgramTechos?(externalId: number | string, yearId: number | string): Promise<ProgramTecho[]>;
  getWorkPhotos?(workId: number | string): Promise<WorkPhoto[]>;
  getWorkUrl(workId: number | string): string;
  getPortalUrl(): string;
}
