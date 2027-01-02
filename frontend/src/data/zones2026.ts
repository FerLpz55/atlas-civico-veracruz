import type { MappedZone } from './types';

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
    sourceIds: ['ayto_mendoza'],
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
    sourceIds: ['inegi_censo'],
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
    sourceIds: ['sectur_pueblos'],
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
    sourceIds: ['sectur_pueblos', 'ayto_orizaba'],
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
    sourceIds: ['gob_veracruz_siop'],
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
    sourceIds: ['ayto_ixtac'],
  },
];
