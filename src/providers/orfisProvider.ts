import {
  ORFIS_EJERCICIOS_HISTORICOS,
  ORFIS_ENTE_IDS,
  ORFIS_OBRA_URL,
  ORFIS_PORTAL,
  orfis,
  resumir,
  type OrfisObra,
} from '../api/orfis';
import type {
  FiscalYearOption,
  ProgramTecho,
  StateAuditProvider,
  WorkItem,
  WorkPhoto,
  WorkSummary,
} from '../domain/types';

function toWorkItem(o: OrfisObra): WorkItem {
  return {
    id: o.Id,
    programaId: o.ProgramaId,
    programa: o.Programa,
    numero: o.Numero,
    descripcion: o.Descripcion,
    localidadId: o.LocalidadId,
    claveLocalidad: o.ClaveLocalidad,
    municipioId: o.MunicipioId,
    localidad: o.Localidad,
    lat: o.Lat,
    lng: o.Lng,
    fondo: o.Fondo,
    latLocalidad: o.LatLocalidad,
    lngLocalidad: o.LngLocalidad,
    esObra: o.EsObra,
    activo: o.Activo,
    montoTotal: o.MontoTotal,
    nombreMunicipio: o.NombreMunicipio,
  };
}

export const orfisProvider: StateAuditProvider = {
  id: 'orfis',
  sourceLabel: 'ORFIS SIMVERP (Veracruz)',
  supportsPhotos: true,
  supportsHistory: true,

  getFiscalYears(): FiscalYearOption[] {
    return ORFIS_EJERCICIOS_HISTORICOS.map((e) => ({ id: e.Id, label: e.Ds }));
  },

  getExternalEntityId(municipalitySlug: string): number | null {
    return ORFIS_ENTE_IDS[municipalitySlug] ?? null;
  },

  async getMunicipalityWorks(
    externalId: number | string,
    yearId: number | string
  ): Promise<WorkSummary> {
    const ejId = Number(yearId);
    const ejObj =
      ORFIS_EJERCICIOS_HISTORICOS.find((e) => e.Id === ejId) ??
      ORFIS_EJERCICIOS_HISTORICOS[0];
    const obras = await orfis.obras(Number(externalId), ejId);
    const summary = resumir(ejObj, obras);
    return {
      ejercicio: summary.ejercicio.Ds,
      ejercicioId: summary.ejercicio.Id,
      registros: summary.registros,
      obrasFisicas: summary.obrasFisicas,
      acciones: summary.registros - summary.obrasFisicas,
      geolocalizadas: summary.conGps,
      montoTotal: summary.montoTotal,
      porFondo: summary.porFondo.map((f) => ({
        fondo: f.fondo,
        count: f.n,
        monto: f.monto,
      })),
      porPrograma: summary.porPrograma.map((p) => ({
        programa: p.programa,
        count: p.n,
        monto: p.monto,
      })),
      obras: summary.obras.map(toWorkItem),
    };
  },

  async getProgramTechos(
    externalId: number | string,
    yearId: number | string
  ): Promise<ProgramTecho[]> {
    return orfis.pgiTechos(Number(externalId), Number(yearId));
  },

  async getWorkPhotos(workId: number | string): Promise<WorkPhoto[]> {
    const detail = await orfis.detalleObra(Number(workId));
    return detail.photos ?? [];
  },

  getWorkUrl(workId: number | string): string {
    return ORFIS_OBRA_URL(Number(workId));
  },

  getPortalUrl(): string {
    return ORFIS_PORTAL;
  },
};

export {
  ORFIS_EJERCICIOS_HISTORICOS,
  ORFIS_ENTE_IDS,
  ORFIS_OBRA_URL,
  ORFIS_PORTAL,
  orfis,
  resumir,
};
