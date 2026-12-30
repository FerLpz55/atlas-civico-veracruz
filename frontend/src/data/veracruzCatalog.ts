import type { MunicipalityRecord } from './types';

export * from './types';
export { SOURCES_CATALOG } from './sources';
export { EMERGENCY_CONTACTS } from './emergency';
export { MAPPED_ZONES_2026 } from './zones2026';

export const REGION_BOUNDS = {
  center: [-96.45, 19.6] as [number, number],
  initialZoom: 6.2,
  initialPitch: 0,
  initialBearing: 0,
  minZoom: 5.2,
  maxZoom: 17.8,
  maxBounds: [
    [-101.5, 15.8],
    [-91.5, 23.4],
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
    'Mapa interactivo de consulta pública para los 212 municipios de Veracruz. Reúne límites oficiales del INEGI, obras y presupuestos del ORFIS (2015–2026), inversión por habitante y radar de lluvia en vivo.',
};

export const CORE_MUNICIPALITIES: MunicipalityRecord[] = [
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

export interface VeracruzMuniRow {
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

const CORE_IDS = new Set(CORE_MUNICIPALITIES.map((m) => m.id));

export function buildMunicipalitiesCatalog(rows: VeracruzMuniRow[]): MunicipalityRecord[] {
  const list: MunicipalityRecord[] = [...CORE_MUNICIPALITIES];
  for (const row of rows) {
    if (CORE_IDS.has(row.id)) continue;
    list.push({
      id: row.id,
      inegiCode: row.inegiCode,
      name: row.name,
      officialName: row.officialName,
      wikiTitle: row.name.replace(/\s+/g, '_'),
      tier: 'extended',
      subregion: row.region,
      lng: row.lng,
      lat: row.lat,
      population2020: row.population2020,
      urbanHeadquartersPop: 0,
      areaKm2: 0,
      densityHabKm2: 0,
      altitudeM: 0,
      budget2026Mxn: 0,
      budget2026Note: 'Consulta los registros oficiales de obra y presupuesto en ORFIS (SIMVERP)',
      povertyPct: 0,
      extremePovertyPct: 0,
      moderatePovertyPct: 0,
      avgSchoolingYears: 'Consulta INEGI',
      economicProfile: `Región ${row.region} · Veracruz`,
      executiveOverview: `Municipio de la región ${row.region} en Veracruz con ${row.population2020.toLocaleString('es-MX')} habitantes (Censo INEGI 2020). Consulta sus obras, fondos e histórico 2015–2026 en vivo desde el ORFIS (SIMVERP).`,
      reportSections: [],
      documentedChallenges:
        'Consulta los indicadores oficiales de carencias y rezago social para este municipio en CONEVAL y ORFIS.',
      sourceIds: ['orfis_simver', 'inegi_censo', 'coneval_orfis'],
    });
  }
  return list;
}

/** Catálogo activo de municipios (se completa con los 212 al resolver loadVeracruzCatalog). */
export const MUNICIPALITIES: MunicipalityRecord[] = [...CORE_MUNICIPALITIES];

const orfisIdBySlug = new Map<string, number>();
const slugByOrfisId = new Map<number, string>();
let catalogPromise: Promise<MunicipalityRecord[]> | null = null;

export function getOrfisEntityId(slug: string): number | null {
  return orfisIdBySlug.get(slug) ?? null;
}

export function getMunicipalitySlugByOrfisId(orfisId: number): string | null {
  return slugByOrfisId.get(orfisId) ?? null;
}

/** Descarga /data/states/{code}/munis.json una sola vez y puebla catálogo + índice ORFIS. */
export function loadVeracruzCatalog(stateCode = '30'): Promise<MunicipalityRecord[]> {
  if (catalogPromise) return catalogPromise;
  catalogPromise = fetch(`/data/states/${stateCode}/munis.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`Error ${res.status} al cargar munis.json (${stateCode})`);
      return res.json() as Promise<VeracruzMuniRow[]>;
    })
    .then((rows) => {
      orfisIdBySlug.clear();
      slugByOrfisId.clear();
      for (const row of rows) {
        if (row.orfisId > 0) {
          orfisIdBySlug.set(row.id, row.orfisId);
          slugByOrfisId.set(row.orfisId, row.id);
        }
      }
      const full = buildMunicipalitiesCatalog(rows);
      MUNICIPALITIES.splice(0, MUNICIPALITIES.length, ...full);
      return MUNICIPALITIES;
    })
    .catch((err) => {
      catalogPromise = null;
      throw err;
    });
  return catalogPromise;
}
