import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { orfisPlugin } from './dev-proxy/orfisPlugin';
import { buildCspString, SECURITY_HTTP_HEADERS } from './security/cspPolicy.mjs';

function securityCspMetaPlugin(): Plugin {
  return {
    name: 'security-csp-meta',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: buildCspString({ includeFrameAncestors: false }),
          },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), orfisPlugin(), securityCspMetaPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  preview: {
    headers: SECURITY_HTTP_HEADERS,
  },
  esbuild: {
    legalComments: 'none',
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          maplibre: ['maplibre-gl'],
        },
      },
    },
  },
});
