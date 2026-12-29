import type { Plugin } from 'vite';

interface OrfisPhoto {
  url: string;
  caption: string;
  month: string;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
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
    try {
      const parsed = new URL(req.url || '/', 'http://127.0.0.1');
      const id = parsed.searchParams.get('id');
      if (!id || !/^\d+$/.test(id)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Missing or invalid obra id' }));
        return;
      }

      const upstream = await fetch(
        `https://sistemas.orfis.gob.mx/SIMVERP/Obra/Detalles/${id}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: `ORFIS HTTP ${upstream.status}`, photos: [] }));
        return;
      }

      const html = await upstream.text();
      const data = parseOrfisDetailHtml(html);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(JSON.stringify(data));
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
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
