import type { MultiPolygon, Polygon } from 'geojson';
import { EXACT_ZONE_GEOMETRIES, REGIONAL_UNION_RING, TELEFERICO_LINE } from './municipalGeometries';
import veracruzMunis from './veracruzMunis.json';

export { REGIONAL_UNION_RING, TELEFERICO_LINE };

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

export type EventCategory = 'feria' | 'festival' | 'civico' | 'navidad' | 'patronal';

export interface SocialEvent2026 {
  id: string;
  municipalityId: string;
  municipalityName: string;
  month: number;
  dateLabel: string;
  title: string;
  category: EventCategory;
  featured?: boolean;
  summary: string;
  venue: string;
  sourceLabel: string;
  coords: [number, number];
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

export const SOURCES_CATALOG: Record<string, SourceCitation> = {
  inegi_censo: {
    id: 'inegi_censo',
    shortName: 'INEGI',
    institution: 'Instituto Nacional de Estadística y Geografía (INEGI)',
    documentTitle: 'Censo de Población y Vivienda · Panorama Sociodemográfico de Veracruz',
    year: '2020 / Marco 2026',
    url: 'https://www.inegi.org.mx/app/areasgeograficas/?ag=30',
  },
  inegi_economicos: {
    id: 'inegi_economicos',
    shortName: 'DENUE / INEGI',
    institution: 'INEGI',
    documentTitle: 'Censos Económicos y Directorio Estadístico Nacional de Unidades Económicas',
    year: '2024–2026',
    url: 'https://www.inegi.org.mx/sistemas/denue/',
  },
  datamexico: {
    id: 'datamexico',
    shortName: 'Data México',
    institution: 'Secretaría de Economía',
    documentTitle: 'Perfiles Municipales y Zona Metropolitana de Orizaba',
    year: '2025–2026',
    url: 'https://www.economia.gob.mx/datamexico/es/profile/geo/orizaba',
  },
  coneval_orfis: {
    id: 'coneval_orfis',
    shortName: 'CONEVAL / ORFIS',
    institution: 'CONEVAL · Órgano de Fiscalización Superior del Estado de Veracruz',
    documentTitle: 'Medición de Pobreza Multidimensional a Nivel Municipal',
    year: '2020–2026',
    url: 'https://www.coneval.org.mx/Medicion/Paginas/Pobreza-municipio-2010-2020.aspx',
  },
  sefiplan_congreso: {
    id: 'sefiplan_congreso',
    shortName: 'Congreso de Veracruz',
    institution: 'H. Congreso del Estado de Veracruz · SEFIPLAN',
    documentTitle: 'Leyes de Ingresos Municipales y Distribución Ramo 33 (FISMDF / FORTAMUNDF) 2026',
    year: '2026',
    url: 'https://www.legisver.gob.mx/',
  },
  gob_veracruz_siop: {
    id: 'gob_veracruz_siop',
    shortName: 'SIOP Veracruz',
    institution: 'Secretaría de Infraestructura y Obras Públicas de Veracruz',
    documentTitle: 'Licitaciones y Proyectos Ejecutivos de Infraestructura Vial Altas Montañas',
    year: '2026',
    url: 'https://www.veracruz.gob.mx/infraestructura/',
  },
  sectur_pueblos: {
    id: 'sectur_pueblos',
    shortName: 'SECTUR',
    institution: 'Secretaría de Turismo',
    documentTitle: 'Evaluación Nacional de Pueblos Mágicos y Ocupación Hotelera Altas Montañas',
    year: '2026',
    url: 'https://www.gob.mx/sectur',
  },
  ayto_orizaba: {
    id: 'ayto_orizaba',
    shortName: 'Ayto. Orizaba',
    institution: 'H. Ayuntamiento de Orizaba',
    documentTitle: 'Informes de Gestión Municipal y Ley de Ingresos 2026',
    year: '2026',
    url: 'https://www.orizaba.gob.mx/',
  },
  ayto_ixtac: {
    id: 'ayto_ixtac',
    shortName: 'Ayto. Ixtaczoquitlán',
    institution: 'H. Ayuntamiento de Ixtaczoquitlán',
    documentTitle: 'Primer Informe de Gobierno Municipal (18 de diciembre de 2026)',
    year: '2026',
    url: 'https://www.ixtaczoquitlan.gob.mx/',
  },
  ayto_mendoza: {
    id: 'ayto_mendoza',
    shortName: 'Ayto. C. Z. Mendoza',
    institution: 'H. Ayuntamiento de Camerino Z. Mendoza',
    documentTitle: 'Ley de Ingresos Núm. 305 y Programa General de Inversión FORTAMUN 2026',
    year: '2026',
    url: 'https://mendoza.gob.mx/',
  },
  ayto_nogales_transp: {
    id: 'ayto_nogales_transp',
    shortName: 'Transparencia Nogales',
    institution: 'H. Ayuntamiento de Nogales, Veracruz · Portal de Transparencia',
    documentTitle: 'Estados financieros trimestrales, LDF y obligaciones de transparencia',
    year: '2026',
    url: 'https://transparencia.nogales.gob.mx/',
  },
  orfis_simver: {
    id: 'orfis_simver',
    shortName: 'ORFIS SIMVERP',
    institution: 'Órgano de Fiscalización Superior del Estado de Veracruz (ORFIS)',
    documentTitle: 'Consulta Ciudadana SIMVERP / COMVER — Obras y acciones municipales 2026',
    year: '2026',
    url: 'https://sistemas.orfis.gob.mx/SIMVERP/Home/Municipios',
  },
  pnt_nacional: {
    id: 'pnt_nacional',
    shortName: 'PNT',
    institution: 'Plataforma Nacional de Transparencia',
    documentTitle: 'Solicitudes de acceso a la información y obligaciones públicas',
    year: 'Vigente',
    url: 'https://www.plataformadetransparencia.org.mx/',
  },
  prensa_oem: {
    id: 'prensa_oem',
    shortName: 'El Sol de Orizaba',
    institution: 'Organización Editorial Mexicana · El Sol de Orizaba',
    documentTitle: 'Cobertura documental de informes municipales, obras hídricas y turismo 2026',
    year: '2026',
    url: 'https://oem.com.mx/elsoldeorizaba/',
  },
  prensa_alcalor: {
    id: 'prensa_alcalor',
    shortName: 'Al Calor Político',
    institution: 'Al Calor Político',
    documentTitle: 'Seguimiento a licitaciones viales 150D, movilidad ferroviaria e informes 2026',
    year: '2026',
    url: 'https://www.alcalorpolitico.com/',
  },
  inegi_atus: {
    id: 'inegi_atus',
    shortName: 'INEGI ATUS',
    institution: 'INEGI · Estadística ATUS',
    documentTitle: 'Accidentes de Tránsito Terrestre en Zonas Urbanas y Suburbanas (Datos abiertos)',
    year: 'Anual oficial',
    url: 'https://www.inegi.org.mx/programas/accidentes/',
  },
  imt_sict: {
    id: 'imt_sict',
    shortName: 'IMT / SICT',
    institution: 'Instituto Mexicano del Transporte · SICT',
    documentTitle: 'Anuario Estadístico de Colisiones en Carreteras Federales (MEX-150D)',
    year: '2023–2025',
    url: 'https://www.imt.mx/',
  },
  capufe_gn: {
    id: 'capufe_gn',
    shortName: 'CAPUFE / GN',
    institution: 'Caminos y Puentes Federales · Guardia Nacional Carreteras',
    documentTitle: 'Avisos oficiales de incidentes y cierres en tiempo real (línea 074)',
    year: 'En vivo',
    url: 'https://x.com/CAPUFE',
  },
};

export const REGION_BOUNDS = {
  center: [-96.45, 19.6] as [number, number],
  initialZoom: 6.9,
  initialPitch: 24,
  initialBearing: 0,
  minZoom: 6.0,
  maxZoom: 17.8,
  maxBounds: [
    [-99.6, 16.5],
    [-92.7, 22.9],
  ] as [[number, number], [number, number]],
};

export const CORRIDOR_SUMMARY = {
  name: 'Atlas Cívico Veracruz',
  subtitle: '2015–2026 · 212 municipios · Datos abiertos ORFIS e INEGI',
  corridorPop: 8062579,
  metroPop: 8062579,
  metroCount: 212,
  corridorAreaKm2: 71820.0,
  vacbRegionalMxnMillions: 49000,
  overview:
    'Explorador cartográfico y de ciencia de datos cívicos para los 212 municipios de Veracruz. Integra límites oficiales INEGI, fiscalización en vivo del ORFIS (SIMVERP, 2015–2026), métricas de concentración (Gini y curva de Lorenz), inversión por habitante y clima/radar en tiempo real.',
};

export const THEME_META: Record<ZoneTheme, { label: string; color: string }> = {
  hidraulica: { label: 'Obra hidráulica', color: '#1E5F74' },
  vialidad: { label: 'Vialidad y transporte', color: '#B4532A' },
  patrimonio: { label: 'Patrimonio urbano', color: '#5D4B7A' },
  industria: { label: 'Zona industrial', color: '#9E6224' },
  turismo: { label: 'Reserva y turismo', color: '#2E5E4E' },
};

export const MUNICIPALITIES: MunicipalityRecord[] = [
  {
    id: 'ciudad-mendoza',
    inegiCode: '30030',
    name: 'Ciudad Mendoza',
    officialName: 'Camerino Z. Mendoza',
    wikiTitle: 'Ciudad_Mendoza',
    lng: -97.1812,
    lat: 18.8041,
    population2020: 42246,
    urbanHeadquartersPop: 39207,
    areaKm2: 21.5,
    densityHabKm2: 1965,
    altitudeM: 1340,
    budget2026Mxn: 207.16,
    budget2026Note: 'Ley de Ingresos Núm. 305 ($207.16M estimados; $192.18M base de egresos)',
    povertyPct: 63.2,
    extremePovertyPct: 21.9,
    moderatePovertyPct: 41.3,
    avgSchoolingYears: '9.6 años',
    economicProfile: 'Comercio minorista, servicios educativos y vínculo con comunidades serranas',
    executiveOverview:
      'Acceso occidental al valle a 1,340 m s.n.m. Concentra el 92.8% de su población en la cabecera urbana y mantiene localidades de montaña como Necoxtla y La Cuesta, donde se focaliza la mayor obra hidráulica proyectada en 2026.',
    reportSections: [
      {
        heading: 'Presupuesto 2026',
        body: 'La Ley de Ingresos para el ejercicio fiscal 2026 (Ley Núm. 305) estimó $207,155,350.20 MXN, con una asignación operativa base de $192.18 millones destinada a servicios públicos, seguridad y obra municipal.',
        figures: [
          { label: 'Ley de Ingresos 2026', value: '$207.16 M MXN' },
          { label: 'Asignación presupuestal base', value: '$192.18 M MXN' },
        ],
        sourceIds: ['ayto_mendoza', 'sefiplan_congreso'],
      },
      {
        heading: 'Agua potable y Programa General de Inversión',
        body: 'El proyecto hídrico prioritario contempla más de $36 millones MXN para introducir y rehabilitar líneas de agua potable en Necoxtla y La Cuesta, beneficiando a más de 15,000 habitantes tras dos décadas de suministro por tandeo. Con fondos FORTAMUN se iniciaron pavimentaciones en concreto hidráulico, banquetas y drenaje sanitario en cabecera, Tetzmola y La Cuesta.',
        figures: [
          { label: 'Inversión hídrica proyectada', value: '>$36.0 M MXN' },
          { label: 'Población beneficiaria', value: '+15,000 hab.' },
        ],
        sourceIds: ['prensa_oem', 'ayto_mendoza'],
      },
      {
        heading: 'Planeación municipal y cultura',
        body: 'Se efectuaron los Foros de Consulta Ciudadana para el Plan Municipal de Desarrollo 2026–2029 y en agosto se celebraron las actividades cívicas y culturales de las Fiestas Santarrosinas.',
        sourceIds: ['prensa_alcalor', 'ayto_mendoza'],
      },
    ],
    documentedChallenges:
      'Reportes vecinales en 2026 documentaron deterioro de asfalto antiguo y registros sin tapa en colonias como Reforma y Unión y Progreso, junto a un 21.85% de pobreza extrema concentrado en localidades altas (CONEVAL/ORFIS).',
    sourceIds: ['inegi_censo', 'coneval_orfis', 'ayto_mendoza', 'prensa_oem', 'prensa_alcalor'],
  },
  {
    id: 'nogales',
    inegiCode: '30115',
    name: 'Nogales',
    officialName: 'Nogales',
    wikiTitle: 'Nogales_(Veracruz)',
    lng: -97.1625,
    lat: 18.8225,
    population2020: 37314,
    urbanHeadquartersPop: 21261,
    areaKm2: 64.4,
    densityHabKm2: 579,
    altitudeM: 1290,
    budget2026Mxn: 160.21,
    budget2026Note: 'Presupuesto municipal aprobado para el ejercicio 2026 ($160.21M MXN)',
    povertyPct: 68.3,
    extremePovertyPct: 15.2,
    moderatePovertyPct: 53.1,
    avgSchoolingYears: '9.3 años',
    economicProfile: 'Comercio local, turismo recreativo en la Laguna y corredor carretero federal',
    executiveOverview:
      'Articulado alrededor del manantial de la Laguna de Nogales y la carretera federal 150. En el registro oficial ORFIS (SIMVERP) 2026 presenta 47 obras físicas y 23 acciones operativas (70 registros activos) por $76.34 M MXN.',
    reportSections: [
      {
        heading: 'Presupuesto 2026 y registro oficial ORFIS',
        body: 'Con un presupuesto aprobado de $160,211,000 MXN para 2026, el registro oficial del ORFIS (SIMVERP) contabiliza 47 obras físicas (43 FAISMUN, 3 FORTAMUNDF y 1 de ingresos propios) y 23 acciones operativas en FORTAMUNDF. En su Primer Informe municipal se presentaron 50 obras (44 FAISMUN, 5 FORTAMUN y 1 de otro fondo) con techo FAISMUN de $36 M MXN; la diferencia de 3 obras corresponde a registros aún no reflejados en SIMVERP.',
        figures: [
          { label: 'Presupuesto aprobado 2026', value: '$160.21 M MXN' },
          { label: 'Obras físicas en ORFIS 2026', value: '47 obras (70 reg.)' },
          { label: 'FAISMUN en ORFIS 2026', value: '$36.85 M MXN' },
        ],
        sourceIds: ['sefiplan_congreso', 'coneval_orfis'],
      },
      {
        heading: 'Bulevar central y carretera a Ojo Zarco',
        body: 'Sobre el eje vial principal y la salida hacia Ojo Zarco se ejecutan tramos de rehabilitación y pavimentación hidráulica en coordinación estatal como ruta alterna de la autopista 150D.',
        figures: [
          { label: 'Enlace carretero estatal', value: 'Tramo Ojo Zarco' },
        ],
        sourceIds: ['gob_veracruz_siop', 'sefiplan_congreso'],
      },
      {
        heading: 'Actividad económica en la Laguna de Nogales',
        body: 'En primavera (27 de marzo al 5 de abril) operó el festival gratuito Pato Fest con expositores locales y del 28 de noviembre a enero la temporada invernal La Laguna Iluminada.',
        sourceIds: ['inegi_censo', 'coneval_orfis'],
      },
    ],
    documentedChallenges:
      'Presenta la proporción más alta de pobreza multidimensional del corredor (68.3%, con 53.1% moderada según CONEVAL 2020) y requiere continuidad presupuestal para ampliar la rehabilitación de su eje vial principal.',
    sourceIds: [
      'orfis_simver',
      'ayto_nogales_transp',
      'sefiplan_congreso',
      'gob_veracruz_siop',
      'inegi_censo',
      'coneval_orfis',
      'pnt_nacional',
    ],
  },
  {
    id: 'huiloapan',
    inegiCode: '30074',
    name: 'Huiloapan',
    officialName: 'Huiloapan de Cuauhtémoc',
    wikiTitle: 'Huiloapan_de_Cuauhtémoc',
    lng: -97.1435,
    lat: 18.8145,
    population2020: 7293,
    urbanHeadquartersPop: 4270,
    areaKm2: 18.7,
    densityHabKm2: 390,
    altitudeM: 1279,
    budget2026Mxn: 40.0,
    budget2026Note: 'Techo anual aproximado ~$40M MXN; con gestión de ampliación federal',
    povertyPct: 55.0,
    extremePovertyPct: 9.5,
    moderatePovertyPct: 45.5,
    avgSchoolingYears: '9.1 años',
    economicProfile: 'Servicios locales, actividad periurbana y movilidad laboral metropolitana',
    executiveOverview:
      'Demarcación de 7,293 habitantes ubicada en la margen sur del río Blanco junto a la autopista 150D. Durante 2026 enfocó su gestión institucional en proyectos hidráulicos y pavimentación ante organismos federales.',
    reportSections: [
      {
        heading: 'Gestión presupuestal e infraestructura',
        body: 'Con una asignación anual cercana a $40 millones MXN, al cierre de 2026 documentó mesas técnicas con Banobras y SEDATU para gestionar ampliaciones destinadas a redes de agua, pavimentación y accesos vinculados a la autopista 150D.',
        figures: [
          { label: 'Referencia presupuestal', value: '~$40.0 M MXN' },
          { label: 'Lista Nominal (INE)', value: '5,476 ciudadanos' },
        ],
        sourceIds: ['prensa_alcalor', 'sefiplan_congreso'],
      },
      {
        heading: 'Saneamiento metropolitano y patrimonio',
        body: 'Participa en las mesas intermunicipales de protección civil y saneamiento de la cuenca del río Blanco, además de conservar su patrimonio histórico de 1524 y las jornadas culturales de Todos Santos y Xantolo.',
        sourceIds: ['inegi_censo', 'prensa_oem'],
      },
    ],
    documentedChallenges:
      'Baja recaudación propia por su escala poblacional, alta dependencia de fondos federales para infraestructura mayor y 55.04% de pobreza multidimensional (CONEVAL).',
    sourceIds: ['inegi_censo', 'coneval_orfis', 'prensa_alcalor'],
  },
  {
    id: 'rio-blanco',
    inegiCode: '30138',
    name: 'Río Blanco',
    officialName: 'Río Blanco',
    wikiTitle: 'Río_Blanco_(Veracruz)',
    lng: -97.1395,
    lat: 18.8385,
    population2020: 41795,
    urbanHeadquartersPop: 41785,
    areaKm2: 15.2,
    densityHabKm2: 2750,
    altitudeM: 1240,
    budget2026Mxn: 155.83,
    budget2026Note: 'Partida presupuestal aprobada para 2026 ($155.83M MXN)',
    povertyPct: 43.7,
    extremePovertyPct: 6.8,
    moderatePovertyPct: 36.9,
    avgSchoolingYears: '10.1 años',
    economicProfile: 'Comercio urbano, equipamiento hospitalario regional y empleo metropolitano',
    executiveOverview:
      'Municipio con 99.9% de urbanización y 2,750 hab/km² en el centro del valle. En 2026 concentró sus recursos FISMDF en agua y saneamiento e impulsó la reapertura cultural de la Ex-Fábrica Textil de 1892.',
    reportSections: [
      {
        heading: 'Presupuesto 2026 y fondo FISMDF',
        body: 'Ejerció una partida aprobada de $155,826,000 MXN. Los reportes hacendarios y del ORFIS registran la aplicación prioritaria del fondo FISMDF en agua potable, drenaje y urbanización, junto a la operación de policía municipal de proximidad.',
        figures: [
          { label: 'Presupuesto aprobado 2026', value: '$155.83 M MXN' },
          { label: 'Densidad urbana', value: '2,750 hab/km²' },
        ],
        sourceIds: ['sefiplan_congreso', 'coneval_orfis', 'prensa_alcalor'],
      },
      {
        heading: 'Recinto histórico Ex-Fábrica Textil (1892)',
        body: 'La antigua planta textil —referente histórico de 1907— abrió espacios en 2026 para ferias comerciales comunitarias y actos cívicos dentro del plan de rescate arquitectónico orientado a crear un corredor cultural y museo industrial.',
        sourceIds: ['prensa_oem'],
      },
    ],
    documentedChallenges:
      'Continúa sin construirse el paso a desnivel sobre la vía férrea de Ferrosur en la Colonia Modelo, donde las maniobras del tren bloquean la movilidad urbana y el paso de ambulancias; persiste además presión hídrica en fraccionamientos periféricos.',
    sourceIds: ['inegi_censo', 'coneval_orfis', 'sefiplan_congreso', 'prensa_oem', 'prensa_alcalor'],
  },
  {
    id: 'orizaba',
    inegiCode: '30118',
    name: 'Orizaba',
    officialName: 'Orizaba',
    wikiTitle: 'Orizaba',
    lng: -97.1015,
    lat: 18.8515,
    population2020: 123182,
    urbanHeadquartersPop: 120500,
    areaKm2: 27.9,
    densityHabKm2: 4415,
    altitudeM: 1235,
    budget2026Mxn: 1176.5,
    budget2026Note: 'Ingresos totales $1,176.50M ($475.9M propios + $700.5M federales)',
    povertyPct: 32.2,
    extremePovertyPct: 3.4,
    moderatePovertyPct: 28.8,
    avgSchoolingYears: '10.9 años',
    economicProfile: '+11,500 unidades económicas (DENUE): comercio, servicios, turismo e industria',
    executiveOverview:
      'Núcleo demográfico y comercial de la metrópoli (4,415 hab/km²). Genera el 40.4% de su presupuesto mediante ingresos propios y lideró en 2026 los indicadores estatales de turismo de interior y equipamiento cultural.',
    reportSections: [
      {
        heading: 'Finanzas municipales y actividad económica',
        body: 'Administró en 2026 un presupuesto estimado en $1,176,497,118.74 MXN, integrado por $475.9 millones de recaudación fiscal propia y operación de espacios municipales, más $700.5 millones federales ($694.85M en asignación base). Concentra más de 11,500 unidades económicas activas en el DENUE.',
        figures: [
          { label: 'Presupuesto total 2026', value: '$1,176.50 M MXN' },
          { label: 'Recaudación e ingresos propios', value: '$475.90 M (40.4%)' },
          { label: 'Unidades económicas (DENUE)', value: '+11,500 registros' },
        ],
        sourceIds: ['sefiplan_congreso', 'ayto_orizaba', 'inegi_economicos'],
      },
      {
        heading: 'Desempeño turístico oficial 2026',
        body: 'Obtuvo la calificación máxima nacional de 5 Rehiletes en el Tianguis Nacional de Pueblos Mágicos y el Premio Veracruz a la Calidad Turística en septiembre de 2026. Superó el 90% de ocupación hotelera en periodos vacacionales y rebasó los 138,000 visitantes en verano.',
        figures: [
          { label: 'Visitantes verano 2026', value: '>138,000 turistas' },
          { label: 'Ocupación hotelera en picos', value: '>90%' },
          { label: 'Evaluación nacional SECTUR', value: '5 / 5 Rehiletes' },
        ],
        sourceIds: ['sectur_pueblos', 'prensa_oem', 'ayto_orizaba'],
      },
      {
        heading: 'Equipamiento cultural y urbano',
        body: 'En 2026 se renovó el Museo Interactivo del Palacio de Hierro, se inauguró el Salón de la Industria de Orizaba, se amplió el parque vehicular de servicios y seguridad, y se realizó la 3ª edición del Festival del Pambazo en Plaza Bicentenario (31 jul – 2 ago).',
        sourceIds: ['prensa_oem', 'ayto_orizaba'],
      },
    ],
    documentedChallenges:
      'Saturación vial en horas pico y agotamiento de reserva territorial dentro de sus 27.9 km², con un 32.2% de población en pobreza multidimensional (3.4% extrema, CONEVAL).',
    sourceIds: [
      'inegi_censo',
      'inegi_economicos',
      'datamexico',
      'coneval_orfis',
      'sefiplan_congreso',
      'sectur_pueblos',
      'prensa_oem',
    ],
  },
  {
    id: 'ixtaczoquitlan',
    inegiCode: '30085',
    name: 'Ixtaczoquitlán',
    officialName: 'Ixtaczoquitlán',
    wikiTitle: 'Ixtaczoquitlán',
    lng: -97.0622,
    lat: 18.8536,
    population2020: 74004,
    urbanHeadquartersPop: 30131,
    areaKm2: 137.3,
    densityHabKm2: 539,
    altitudeM: 1142,
    budget2026Mxn: 430.74,
    budget2026Note: 'Presupuesto municipal aprobado para 2026 ($430.74M MXN)',
    povertyPct: 52.8,
    extremePovertyPct: 14.2,
    moderatePovertyPct: 38.6,
    avgSchoolingYears: '9.4 años',
    economicProfile: 'Industria papelera, alimentaria, cementera, química y logística sobre la 150D',
    executiveOverview:
      'Segundo municipio más poblado y el de mayor extensión (137.3 km²) y planta fabril del corredor. Su Primer Informe (18 de diciembre de 2026) documentó pozos profundos, líneas de conducción de agua y obras de conectividad vial.',
    reportSections: [
      {
        heading: 'Presupuesto 2026 y Nuevo Acceso Industrial 150D',
        body: 'Con $430,738,000 MXN aprobados para 2026, alberga los principales complejos manufactureros del valle. Durante 2026 la SIOP estatal licitó el proyecto ejecutivo del Nuevo Acceso a la Zona Industrial para conectar Potrerillo, Valle Alegre, Vista Hermosa y Sumidero mediante carriles directos a la autopista 150D.',
        figures: [
          { label: 'Presupuesto aprobado 2026', value: '$430.74 M MXN' },
          { label: 'Proyecto vial estatal', value: 'Nuevo Acceso 150D' },
        ],
        sourceIds: ['sefiplan_congreso', 'gob_veracruz_siop', 'prensa_alcalor'],
      },
      {
        heading: 'Infraestructura hídrica (Primer Informe, 18 dic 2026)',
        body: 'Para resolver desabasto y contingencias hídricas en Cuautlapan y Campo Chico, se habilitó una línea de conducción de 1,400 metros desde el manantial El Ameyal con bombeo hacia La Cuesta y Barrientos, se concluyeron dos pozos profundos en Rincón Maravillas y Cuesta del Mexicano, y se instaló bombeo en El Fresnal para Nexca.',
        figures: [
          { label: 'Conducción El Ameyal', value: '1,400 metros' },
          { label: 'Pozos profundos concluidos', value: '2 pozos nuevos' },
        ],
        sourceIds: ['ayto_ixtac', 'prensa_oem'],
      },
      {
        heading: 'Vialidades, puentes y espacios públicos',
        body: 'Inició la rehabilitación del bulevar Fernando Gutiérrez Barrios, pavimentación hidráulica y cunetas en el camino al Valle de Tuxpango, entrega del puente Las Promesas en Campo Grande y aprobación del Parque Central de Tuxpanguillo.',
        sourceIds: ['ayto_ixtac', 'prensa_oem'],
      },
    ],
    documentedChallenges:
      'Congestión cotidiana de transporte pesado en accesos fabriles, dispersión rural con 52.8% de pobreza total (14.2% extrema) y atención a contingencias de calidad de agua en Cuautlapan y Campo Chico.',
    sourceIds: [
      'inegi_censo',
      'datamexico',
      'coneval_orfis',
      'sefiplan_congreso',
      'gob_veracruz_siop',
      'ayto_ixtac',
      'prensa_alcalor',
    ],
  },
];

// Append the remaining 206 official Veracruz municipalities with verified INEGI 2020 population
// and official ORFIS SIMVERP coordinates — strictly factual, zero invented narrative.
const CORE_IDS = new Set(MUNICIPALITIES.map((m) => m.id));
interface VeracruzMuniRow {
  id: string;
  inegiCode: string;
  orfisId: number;
  name: string;
  officialName: string;
  tier: 'core' | 'extended';
  region: string;
  lat: number;
  lng: number;
  population2020: number;
  housing2020: number;
}
for (const row of veracruzMunis as VeracruzMuniRow[]) {
  if (CORE_IDS.has(row.id)) continue;
  MUNICIPALITIES.push({
    id: row.id,
    inegiCode: row.inegiCode,
    name: row.name,
    officialName: row.officialName,
    wikiTitle: row.officialName.replace(/\s+/g, '_'),
    tier: 'extended',
    subregion: row.region,
    lng: row.lng,
    lat: row.lat,
    population2020: row.population2020,
    urbanHeadquartersPop: row.population2020,
    areaKm2: 0,
    densityHabKm2: 0,
    altitudeM: 0,
    budget2026Mxn: 0,
    budget2026Note: 'Consulta los montos de obra y acciones en la pestaña Obras (ORFIS SIMVERP 2015–2026).',
    povertyPct: 0,
    extremePovertyPct: 0,
    moderatePovertyPct: 0,
    avgSchoolingYears: '—',
    economicProfile: `Región ${row.region} · Veracruz`,
    executiveOverview: `Municipio integrante de la región ${row.region} en Veracruz. Consulta las obras, acciones, montos y fondos oficiales de 2015 a 2026 en la pestaña Obras (fuente directa: ORFIS SIMVERP).`,
    reportSections: [],
    documentedChallenges:
      'Para consultar indicadores socioeconómicos adicionales, revisa las fuentes oficiales de INEGI, CONEVAL y ORFIS.',
    sourceIds: ['orfis_simver', 'inegi_censo', 'coneval_orfis', 'pnt_nacional'],
  });
}

export const MAPPED_ZONES_2026: MappedZone[] = [
  {
    id: 'necoxtla-la-cuesta',
    name: 'Zona alta Necoxtla – La Cuesta',
    municipalityId: 'ciudad-mendoza',
    municipalityName: 'Camerino Z. Mendoza',
    theme: 'hidraulica',
    status2026: 'Proyecto hídrico prioritario 2026',
    keyFigure: '>$36.0 M MXN · +15,000 hab.',
    summary:
      'Sector serrano al sur de Ciudad Mendoza proyectado para introducción y mejora de red de agua potable tras más de dos décadas de abasto por tandeo, además de obras FORTAMUN.',
    sourceIds: ['prensa_oem', 'ayto_mendoza'],
    geometry: EXACT_ZONE_GEOMETRIES['necoxtla-la-cuesta'],
  },
  {
    id: 'ojo-zarco-corredor',
    name: 'Tramo carretero Nogales – Ojo Zarco',
    municipalityId: 'nogales',
    municipalityName: 'Nogales',
    theme: 'vialidad',
    status2026: 'Pavimentación en concreto hidráulico',
    keyFigure: 'Vía alterna hacia Puebla / 150D',
    summary:
      'Trazo real de la Carretera Federal 150 hacia Ojo Zarco intervenido en coordinación estatal como ruta alterna ante cierres en las Cumbres de Maltrata.',
    sourceIds: ['prensa_oem', 'prensa_alcalor'],
    geometry: EXACT_ZONE_GEOMETRIES['ojo-zarco-corredor'],
  },
  {
    id: 'laguna-nogales',
    name: 'Laguna de Nogales',
    municipalityId: 'nogales',
    municipalityName: 'Nogales',
    theme: 'turismo',
    status2026: 'Actividad comercial estacional 2026',
    keyFigure: '+100 comerciantes (mar) · >1M LED (dic)',
    summary:
      'Espejos de agua reales del manantial donde operaron la muestra comercial de primavera (Pato Fest) y la iluminación decembrina.',
    sourceIds: ['prensa_oem', 'prensa_alcalor'],
    geometry: EXACT_ZONE_GEOMETRIES['laguna-nogales'],
  },
  {
    id: 'cabecera-huiloapan',
    name: 'Cabecera de Huiloapan de Cuauhtémoc',
    municipalityId: 'huiloapan',
    municipalityName: 'Huiloapan de Cuauhtémoc',
    theme: 'patrimonio',
    status2026: 'Gestión Banobras y SEDATU 2026',
    keyFigure: 'Techo ~$40M MXN · 5,476 electores',
    summary:
      'Asentamiento principal junto al río Blanco y la autopista 150D donde se concentran las gestiones federales de infraestructura hidráulica y pavimentación.',
    sourceIds: ['prensa_alcalor', 'inegi_censo'],
    geometry: EXACT_ZONE_GEOMETRIES['cabecera-huiloapan'],
  },
  {
    id: 'ex-fabrica-rio-blanco',
    name: 'Ex-Fábrica Textil de Río Blanco',
    municipalityId: 'rio-blanco',
    municipalityName: 'Río Blanco',
    theme: 'patrimonio',
    status2026: 'Reapropiación cultural y ferias 2026',
    keyFigure: 'Recinto industrial de 1892 (20.3 ha)',
    summary:
      'Polígono predial real de la histórica planta textil, habilitado en 2026 para actividades cívicas y ferias bajo el proyecto de corredor cultural y museo obrero.',
    sourceIds: ['prensa_oem'],
    geometry: EXACT_ZONE_GEOMETRIES['ex-fabrica-rio-blanco'],
  },
  {
    id: 'colonia-modelo-ferrosur',
    name: 'Cruce ferroviario Colonia Modelo',
    municipalityId: 'rio-blanco',
    municipalityName: 'Río Blanco',
    theme: 'vialidad',
    status2026: 'Paso a desnivel pendiente',
    keyFigure: 'Bloqueo recurrente en vía Ferrosur',
    summary:
      'Corredor ferroviario real donde las paradas de trenes de carga interrumpen la circulación urbana y de emergencias; principal rezago vial señalado en 2026.',
    sourceIds: ['prensa_oem', 'prensa_alcalor'],
    geometry: EXACT_ZONE_GEOMETRIES['colonia-modelo-ferrosur'],
  },
  {
    id: 'cerro-borrego',
    name: 'Cerro del Borrego y Teleférico',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    theme: 'turismo',
    status2026: 'Operación turística (>90% ocupación pico)',
    keyFigure: '134.5 ha · Línea de teleférico al centro',
    summary:
      'Polígono natural protegido del Cerro del Borrego y línea real del Teleférico de Orizaba, eje de los más de 138,000 visitantes recibidos en verano de 2026.',
    sourceIds: ['sectur_pueblos', 'prensa_oem'],
    geometry: EXACT_ZONE_GEOMETRIES['cerro-borrego'],
  },
  {
    id: 'centro-historico-orizaba',
    name: 'Centro Histórico y Palacio de Hierro',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    theme: 'patrimonio',
    status2026: 'Renovación museográfica 2026',
    keyFigure: '5 Rehiletes SECTUR · Salón de la Industria',
    summary:
      'Cuadrante central que abarca el Palacio de Hierro (Museo Interactivo renovado y nuevo Salón de la Industria) y la Plaza Bicentenario (sede del 3er Festival del Pambazo).',
    sourceIds: ['sectur_pueblos', 'prensa_oem', 'ayto_orizaba'],
    geometry: EXACT_ZONE_GEOMETRIES['centro-historico-orizaba'],
  },
  {
    id: 'parques-industriales-ixtac',
    name: 'Complejos Industriales de Ixtaczoquitlán',
    municipalityId: 'ixtaczoquitlan',
    municipalityName: 'Ixtaczoquitlán',
    theme: 'industria',
    status2026: 'Principal motor manufacturero de la ZMO',
    keyFigure: '208.5 ha de plantas registradas',
    summary:
      'Polígonos reales de las plantas papeleras, alimentarias, logísticas y de distribución asentadas en Escamela y el corredor fabril de Ixtaczoquitlán.',
    sourceIds: ['inegi_economicos', 'datamexico'],
    geometry: EXACT_ZONE_GEOMETRIES['parques-industriales-ixtac'],
  },
  {
    id: 'corredor-industrial-150d',
    name: 'Eje Autopista 150D · Nuevo Acceso Industrial',
    municipalityId: 'ixtaczoquitlan',
    municipalityName: 'Ixtaczoquitlán',
    theme: 'vialidad',
    status2026: 'Licitación estatal SIOP 2026',
    keyFigure: 'Enlace Potrerillo – Valle Alegre – Sumidero',
    summary:
      'Trazo real de la autopista 150D en el tramo fabril donde el gobierno estatal licitó en 2026 carriles de incorporación y nuevo acceso para transporte pesado.',
    sourceIds: ['gob_veracruz_siop', 'prensa_alcalor'],
    geometry: EXACT_ZONE_GEOMETRIES['corredor-industrial-150d'],
  },
  {
    id: 'cuautlapan-ameyal',
    name: 'Cuautlapan · Línea hídrica El Ameyal',
    municipalityId: 'ixtaczoquitlan',
    municipalityName: 'Ixtaczoquitlán',
    theme: 'hidraulica',
    status2026: 'Obra reportada en 1er Informe (dic 2026)',
    keyFigure: '1,400 m de conducción y bombeo',
    summary:
      'Polígono real de la localidad de Cuautlapan, atendida en 2026 mediante la nueva línea de conducción desde el manantial El Ameyal y obras complementarias en pozos.',
    sourceIds: ['ayto_ixtac', 'prensa_oem'],
    geometry: EXACT_ZONE_GEOMETRIES['cuautlapan-ameyal'],
  },
];

export const EVENT_CATEGORY_META: Record<EventCategory, { label: string; color: string }> = {
  civico: { label: 'Cívico', color: '#37474f' },
  festival: { label: 'Festival', color: '#00695c' },
  feria: { label: 'Feria y expo', color: '#b45309' },
  patronal: { label: 'Fiesta patronal', color: '#6a1b9a' },
  navidad: { label: 'Temporada decembrina', color: '#1565c0' },
};

export const SOCIAL_EVENTS_2026: SocialEvent2026[] = [
  {
    id: 'ev-rio-blanco-martires',
    municipalityId: 'rio-blanco',
    municipalityName: 'Río Blanco',
    month: 1,
    dateLabel: '7 ene 2026',
    title: 'Aniversario de la Huelga y Mártires de Río Blanco',
    category: 'civico',
    summary:
      'Ceremonia cívica solemne y guardia de honor en memoria de los obreros textiles de 1907.',
    venue: 'Plazoleta Cívica / Monumento a los Mártires',
    sourceLabel: 'Ayuntamiento de Río Blanco (redes oficiales)',
    coords: [-97.1455, 18.8336],
  },
  {
    id: 'ev-rio-blanco-feria-juguete',
    municipalityId: 'rio-blanco',
    municipalityName: 'Río Blanco',
    month: 1,
    dateLabel: 'Ene 2026',
    title: 'Feria del Juguete y eventos comunitarios',
    category: 'feria',
    summary:
      'Actividades culturales, comerciales y de reactivación ciudadana en el recinto histórico textil.',
    venue: 'Ex-Fábrica Textil de Río Blanco',
    sourceLabel: 'Ayuntamiento de Río Blanco / Prensa regional',
    coords: [-97.1462, 18.8342],
  },
  {
    id: 'ev-ixtac-xochitlalli',
    municipalityId: 'ixtaczoquitlan',
    municipalityName: 'Ixtaczoquitlán',
    month: 3,
    dateLabel: '6–8 mar 2026',
    title: 'Festival Xochitlalli 2026',
    category: 'festival',
    featured: true,
    summary:
      'Ritual tradicional de agradecimiento a la Madre Tierra con danzas, música y acceso con un kilo de ayuda.',
    venue: 'Cuesta del Mexicano / Grutas de Galicia',
    sourceLabel: 'Ayuntamiento de Ixtaczoquitlán (Facebook)',
    coords: [-97.0432, 18.8675],
  },
  {
    id: 'ev-nogales-pato-fest',
    municipalityId: 'nogales',
    municipalityName: 'Nogales',
    month: 3,
    dateLabel: '27 mar – 5 abr 2026',
    title: 'Pato Fest 2026',
    category: 'festival',
    featured: true,
    summary:
      'Festival gratuito con más de 100 expositores gastronómicos, actividades de conservación de fauna y conciertos con La Sonora Dinamita y Grupo Capaz.',
    venue: 'Laguna de Nogales',
    sourceLabel: 'Ayuntamiento de Nogales (Facebook) / Prensa regional',
    coords: [-97.1636, 18.8211],
  },
  {
    id: 'ev-orizaba-expori',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    month: 4,
    dateLabel: 'Mar–abr 2026',
    title: 'Feria Expori 2026',
    category: 'feria',
    summary:
      'Feria regional con exposición ganadera, comercial y artesanal, juegos mecánicos y cartelera de conciertos.',
    venue: 'Recinto Ferial Expori',
    sourceLabel: 'Feria Expori / Ayto. de Orizaba (redes oficiales)',
    coords: [-97.0955, 18.859],
  },
  {
    id: 'ev-orizaba-pambazo',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    month: 7,
    dateLabel: '31 jul – 2 ago 2026',
    title: '3er Festival del Pambazo 2026',
    category: 'festival',
    featured: true,
    summary:
      'Tercera edición gratuita con alrededor de 30 expositores gastronómicos de Veracruz, Puebla, Oaxaca y Jalisco.',
    venue: 'Plaza Bicentenario',
    sourceLabel: 'Ayuntamiento de Orizaba (Facebook)',
    coords: [-97.1058, 18.8492],
  },
  {
    id: 'ev-mendoza-santarrosinas',
    municipalityId: 'ciudad-mendoza',
    municipalityName: 'Camerino Z. Mendoza',
    month: 8,
    dateLabel: '23–30 ago 2026',
    title: 'Fiestas Santarrosinas 2026',
    category: 'patronal',
    featured: true,
    summary:
      'Ceremonia ancestral y desfile por Av. Miguel Hidalgo, concierto de la OSEV, Flor de Piña, Danza de los Tiliches, carrera Santa Rosa y cierre con Luis Ángel «El Flaco».',
    venue: 'Centro histórico y Estadio Esfuerzo Obrero',
    sourceLabel: 'Ayuntamiento de Camerino Z. Mendoza (Facebook)',
    coords: [-97.1812, 18.8041],
  },
  {
    id: 'ev-huiloapan-patrias',
    municipalityId: 'huiloapan',
    municipalityName: 'Huiloapan de Cuauhtémoc',
    month: 9,
    dateLabel: '15–16 sep 2026',
    title: 'Fiestas Patrias «Viva México 2026»',
    category: 'civico',
    summary:
      'Celebración gratuita con Grito de Independencia, rodeo y presentaciones de El Mexicano de Caballo Blanco, Grupo Pirata, Banda Imparable y Fregón Norteño.',
    venue: 'Explanada municipal de Huiloapan',
    sourceLabel: 'Ayuntamiento de Huiloapan (Facebook)',
    coords: [-97.1435, 18.8145],
  },
  {
    id: 'ev-orizaba-exppo',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    month: 10,
    dateLabel: '24–25 oct 2026',
    title: 'Festival EXPPO Orizaba 2026',
    category: 'feria',
    summary:
      'Edición de 15° aniversario dedicada al anime, cosplay y doblaje con invitados especiales como Magda Giner y Gerardo Vázquez.',
    venue: 'Orizaba Centro',
    sourceLabel: 'Cartelera cultural de Orizaba (redes oficiales)',
    coords: [-97.1015, 18.8515],
  },
  {
    id: 'ev-nogales-laguna-iluminada',
    municipalityId: 'nogales',
    municipalityName: 'Nogales',
    month: 11,
    dateLabel: '28 nov 2026 – 6 ene 2027',
    title: 'La Laguna Iluminada 2026',
    category: 'navidad',
    featured: true,
    summary:
      'Más de un millón de luces, figuras acuáticas, corredor gastronómico y cartelera artística gratuita (Michelle Denisse, Grupo Sadaña, Chelista Ismerai, Danzón Piel Canela y Coro Quechuligo).',
    venue: 'Laguna de Nogales',
    sourceLabel: 'Ayuntamiento de Nogales (Facebook)',
    coords: [-97.1636, 18.8211],
  },
  {
    id: 'ev-ixtac-expo-patronal',
    municipalityId: 'ixtaczoquitlan',
    municipalityName: 'Ixtaczoquitlán',
    month: 12,
    dateLabel: '5–13 dic 2026',
    title: 'Expo Ixtac Fiesta Patronal 2026',
    category: 'patronal',
    summary:
      '1er Encuentro Nacional de Artesanos, festival navideño y conciertos con Cuisillos, Chicapalá, Tex Tex, Banda La Nueva Edición, Banda Staccato y Los Viejos Cadetes.',
    venue: 'Unidad Deportiva Kimberly Scribe',
    sourceLabel: 'Ayuntamiento de Ixtaczoquitlán (Facebook)',
    coords: [-97.0622, 18.8536],
  },
  {
    id: 'ev-huiloapan-inmaculada',
    municipalityId: 'huiloapan',
    municipalityName: 'Huiloapan de Cuauhtémoc',
    month: 12,
    dateLabel: '8 dic 2026',
    title: 'Fiesta Patronal de la Inmaculada Concepción',
    category: 'patronal',
    summary:
      'Celebración tradicional del municipio con actividades religiosas, culturales y verbena popular.',
    venue: 'Parroquia y centro de Huiloapan',
    sourceLabel: 'Ayuntamiento de Huiloapan / Comunidad local',
    coords: [-97.1435, 18.8145],
  },
  {
    id: 'ev-orizaba-orizabazo',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    month: 12,
    dateLabel: '20 dic 2026',
    title: 'El Orizabazo (Día de Orizaba)',
    category: 'festival',
    summary:
      'Celebración oficial anual por el Día de Orizaba con acceso gratuito mediante boletos entregados en Palacio Municipal.',
    venue: 'Palacio Municipal / Sedes oficiales',
    sourceLabel: 'Ayuntamiento de Orizaba (Facebook)',
    coords: [-97.1012, 18.8495],
  },
  {
    id: 'ev-orizaba-navidad',
    municipalityId: 'orizaba',
    municipalityName: 'Orizaba',
    month: 12,
    dateLabel: 'Dic 2026',
    title: 'Navidad en Orizaba',
    category: 'navidad',
    summary:
      'Encendido navideño en Palacio Municipal, Palacio de Hierro, Poliforum Mier y Pesado, Casa de las Leyendas y pino en el Cerro del Borrego.',
    venue: 'Centro histórico y Cerro del Borrego',
    sourceLabel: 'Ayuntamiento de Orizaba (Facebook)',
    coords: [-97.1028, 18.8511],
  },
];

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'em-911',
    label: 'Emergencias 911',
    phone: '911',
    detail: 'Policía, ambulancia y bomberos (atención 24 h)',
    municipalityIds: 'all',
  },
  {
    id: 'em-capufe',
    label: 'CAPUFE 074',
    phone: '074',
    detail: 'Auxilio vial, grúa y reportes en la autopista 150D',
    municipalityIds: 'all',
  },
  {
    id: 'em-cruz-roja-orizaba',
    label: 'Cruz Roja Orizaba',
    phone: '2727250550',
    detail: '272 725 0550 · Atención prehospitalaria regional',
    municipalityIds: 'all',
  },
  {
    id: 'em-bomberos-orizaba',
    label: 'Bomberos de Orizaba',
    phone: '2727240885',
    detail: '272 724 0885 · Prol. Oriente 6, Col. Centro',
    municipalityIds: ['orizaba', 'ixtaczoquitlan'],
  },
  {
    id: 'em-pc-orizaba',
    label: 'Protección Civil Orizaba',
    phone: '2727240777',
    detail: '272 724 0777 · Atención municipal de contingencias',
    municipalityIds: ['orizaba'],
  },
  {
    id: 'em-pc-rio-blanco',
    label: 'Protección Civil Río Blanco',
    phone: '2727270722',
    detail: '272 727 0722 · Atención municipal de emergencias',
    municipalityIds: ['rio-blanco'],
  },
  {
    id: 'em-bomberos-altas',
    label: 'Bomberos Regionales Altas Montañas',
    phone: '2727220885',
    detail: '272 722 0885 · Cobertura en Río Blanco, Nogales y Huiloapan',
    municipalityIds: ['rio-blanco', 'nogales', 'huiloapan'],
  },
  {
    id: 'em-pc-mendoza',
    label: 'Protección Civil Ciudad Mendoza',
    phone: '2722179681',
    detail: '272 217 9681 · Ignacio Allende #107, Col. Prado',
    municipalityIds: ['ciudad-mendoza'],
  },
  {
    id: 'em-ayto-ixtac',
    label: 'Ayuntamiento Ixtaczoquitlán',
    phone: '2727210506',
    detail: '272 721 0506 · Av. Ruiz Galindo #211 (canaliza PC local)',
    municipalityIds: ['ixtaczoquitlan'],
  },
];
