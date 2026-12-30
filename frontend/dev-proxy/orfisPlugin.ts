import type { Plugin } from 'vite';

interface OrfisPhoto {
  url: string;
  caption: string;
  month: string;
}

const MAX_UPSTREAM_BYTES = 2_097_152; // 2 MB cap

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function parseOrfisDetailHtml(html: string): { photos: OrfisPhoto[] } {
  const photos: OrfisPhoto[] = [];
  const itemRegex =
    /<div class="item[^"]*">\s*<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>[\s\S]*?<p class="small">([^<]*)<\/p>/gi;

  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(html)) !== null) {
    const url = match[1]?.trim();
    if (url && url.startsWith('https://sim.orfis.gob.mx/')) {
      photos.push({
        url,
        caption: decodeHtmlEntities(match[2] || ''),
        month: decodeHtmlEntities(match[3] || ''),
      });
    }
  }

  return { photos };
}

function registerOrfisMiddleware(middlewares: {
  use: (
    path: string,
    handler: (
      req: { url?: string },
      res: {
        statusCode: number;
        setHeader: (k: string, v: string) => void;
        end: (b: string) => void;
      }
    ) => void
  ) => void;
}) {
  middlewares.use('/api/orfis-obra', async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const parsed = new URL(req.url || '/', 'http://127.0.0.1');
      const id = parsed.searchParams.get('id');
      if (!id || !/^\d{1,10}$/.test(id)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Missing or invalid obra id' }));
        return;
      }

      const upstream = await fetch(
        `https://sistemas.orfis.gob.mx/SIMVERP/Obra/Detalles/${id}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: `ORFIS HTTP ${upstream.status}`, photos: [] }));
        return;
      }

      const contentType = upstream.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Unexpected upstream content-type', photos: [] }));
        return;
      }

      const html = await upstream.text();
      if (Buffer.byteLength(html, 'utf8') > MAX_UPSTREAM_BYTES) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Upstream response too large', photos: [] }));
        return;
      }

      const data = parseOrfisDetailHtml(html);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(JSON.stringify(data));
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Upstream error',
          photos: [],
        })
      );
    }
  });
}

export function orfisPlugin(): Plugin {
  return {
    name: 'orfis-simver-proxy',
    configureServer(server) {
      registerOrfisMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      registerOrfisMiddleware(server.middlewares);
    },
  };
}
