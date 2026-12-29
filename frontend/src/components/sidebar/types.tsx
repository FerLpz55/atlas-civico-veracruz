import { Icon } from '../Icon';
import { SOURCES_CATALOG } from '../../data/regionRewind2026';

export type RegionalTab = 'resumen' | 'cifras' | 'municipios' | 'vialidad' | 'fuentes';
export type MunicipalTab = 'resumen' | 'informe' | 'datos' | 'fuentes';

export const intFmt = new Intl.NumberFormat('es-MX');
export const decFmt = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const oneDecFmt = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const THEME_ICON_NAMES: Record<string, string> = {
  hidraulica: 'water_drop',
  vialidad: 'route',
  patrimonio: 'account_balance',
  industria: 'factory',
  turismo: 'park',
};

export const REGIONAL_TABS: Array<{ id: RegionalTab; label: string }> = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'cifras', label: 'Cifras' },
  { id: 'municipios', label: 'Municipios' },
  { id: 'vialidad', label: 'Vialidad' },
  { id: 'fuentes', label: 'Fuentes' },
];

export const MUNICIPAL_TABS: Array<{ id: MunicipalTab; label: string }> = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'informe', label: 'Obras' },
  { id: 'datos', label: 'Cifras' },
  { id: 'fuentes', label: 'Fuentes' },
];

export function SourceLinks({ ids }: { ids: string[] }) {
  const sources = ids.map((id) => SOURCES_CATALOG[id]).filter(Boolean);
  if (sources.length === 0) return null;
  return (
    <div className="gm-sources-inline">
      {sources.map((src) => (
        <a
          key={src.id}
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="gm-source-link"
          title={`${src.institution} — ${src.documentTitle}`}
        >
          <span>{src.shortName}</span>
          <Icon name="open_in_new" size={13} />
        </a>
      ))}
    </div>
  );
}
