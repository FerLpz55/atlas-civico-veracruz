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

export interface OrfisEjercicio {
  Id: number;
  Ds: string;
}

export interface OrfisEnte {
  Id: number;
  Ds: string;
  Lat: number;
  Lng: number;
  Z: number;
  NumeroSIMVER: number;
  Agem: string;
}

export interface OrfisObra {
  Id: number;
  ProgramaId: number;
  Programa: string;
  Numero: string;
  Descripcion: string;
  LocalidadId: number;
  ClaveLocalidad: string;
  MunicipioId: number;
  Localidad: string;
  Lat: number;
  Lng: number;
  Fondo: string;
  LatLocalidad: number;
  LngLocalidad: number;
  EsObra: boolean;
  Activo: boolean;
  MontoTotal: number;
  NombreMunicipio: string;
}

export interface OrfisObraPhoto {
  url: string;
  caption: string;
  month: string;
}

export type OrfisPhoto = OrfisObraPhoto;

export interface OrfisObraDetail {
  photos: OrfisObraPhoto[];
}

export interface OrfisPgiTecho {
  id: number;
  fondo: string;
  techoFinanciero: number;
  montoAprobado: number;
  montoDisponible: number;
  clave: string;
}

export interface OrfisPrograma {
  ProgramaId: number;
  Descripcion: string;
  Total: number;
}

export interface OrfisResumen {
  ejercicio: OrfisEjercicio;
  obras: OrfisObra[];
  registros: number;
  obrasFisicas: number;
  conGps: number;
  montoTotal: number;
  porFondo: Array<{ fondo: string; monto: number; n: number }>;
  porPrograma: Array<{ programa: string; monto: number; n: number }>;
}

/** Coordenada de la obra: GPS exacto si existe; si no, centro de la localidad. */
export function obraLngLat(o: {
  Lat: number;
  Lng: number;
  LatLocalidad: number;
  LngLocalidad: number;
}): [number, number] | null {
  if (o.Lat && o.Lng) return [o.Lng, o.Lat];
  if (o.LatLocalidad && o.LngLocalidad) return [o.LngLocalidad, o.LatLocalidad];
  return null;
}

export interface StateAuditProvider {
  readonly id: string;
  readonly sourceLabel: string;
  readonly supportsPhotos: boolean;
  readonly supportsHistory: boolean;
  getFiscalYears(): FiscalYearOption[];
  getExternalEntityId(municipalitySlug: string): number | string | null;
  getMunicipalitySlugByExternalId(externalId: number | string): string | null;
  getMunicipalityWorks(externalId: number | string, yearId: number | string): Promise<WorkSummary>;
  getMunicipalitySummary(externalId: number | string, yearId: number | string): Promise<OrfisResumen>;
  getProgramTechos?(externalId: number | string, yearId: number | string): Promise<ProgramTecho[]>;
  getWorkPhotos?(workId: number | string): Promise<WorkPhoto[]>;
  getStatewideSnapshotUrl(): string;
  getWorkUrl(workId: number | string): string;
  getPortalUrl(): string;
}
