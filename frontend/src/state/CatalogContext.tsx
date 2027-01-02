import { createContext, useContext, type ReactNode } from 'react';
import type { StateCatalog } from '../data/veracruzCatalog';

const CatalogContext = createContext<StateCatalog | null>(null);

export function CatalogProvider({
  catalog,
  children,
}: {
  catalog: StateCatalog;
  children: ReactNode;
}) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

/** The app renders only after the catalog loads, so a missing provider is a wiring bug. */
export function useCatalog(): StateCatalog {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('useCatalog() requiere <CatalogProvider>.');
  return catalog;
}
