export const CSP_ALLOWED_HOSTS: {
  orfisPhotos: string[];
  wikiPhotos: string[];
  rainTiles: string[];
};

export const CSP_DIRECTIVES: Record<string, string[]>;

export function buildCspString(options?: { includeFrameAncestors?: boolean }): string;

export const SECURITY_HTTP_HEADERS: Record<string, string>;
