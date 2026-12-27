import type { StateAuditProvider, StateConfig } from '../domain/types';
import { orfisProvider } from './orfisProvider';

export const DEFAULT_STATE_CODE = '30';

export const STATE_CONFIGS: Record<string, StateConfig> = {
  '30': {
    code: '30',
    slug: 'veracruz',
    name: 'Veracruz',
    providerId: 'orfis',
    center: [-96.45, 19.6],
    initialZoom: 6.2,
    minZoom: 5.2,
    maxZoom: 17.8,
    maxBounds: [
      [-101.5, 15.8],
      [-91.5, 23.4],
    ],
    municipalitiesCount: 212,
    defaultYear: '2026',
  },
};

const PROVIDERS: Record<string, StateAuditProvider> = {
  orfis: orfisProvider,
};

export function getStateConfig(stateCode = DEFAULT_STATE_CODE): StateConfig {
  return STATE_CONFIGS[stateCode] ?? STATE_CONFIGS[DEFAULT_STATE_CODE];
}

export function getAuditProvider(stateCode = DEFAULT_STATE_CODE): StateAuditProvider {
  const cfg = getStateConfig(stateCode);
  return PROVIDERS[cfg.providerId] ?? orfisProvider;
}
