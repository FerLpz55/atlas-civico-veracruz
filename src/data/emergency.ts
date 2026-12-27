import type { EmergencyContact } from './types';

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
    detail: 'Auxilio vial, grúa y reportes en autopistas federales',
    municipalityIds: 'all',
  },
  {
    id: 'em-cruz-roja-orizaba',
    label: 'Cruz Roja Orizaba',
    phone: '2727250550',
    detail: '272 725 0550 · Atención prehospitalaria regional',
    municipalityIds: [
      'ciudad-mendoza',
      'nogales',
      'huiloapan',
      'rio-blanco',
      'orizaba',
      'ixtaczoquitlan',
    ],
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
