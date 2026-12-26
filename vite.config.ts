import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { orfisPlugin } from './server/orfisPlugin';

export default defineConfig({
  plugins: [react(), orfisPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  esbuild: {
    legalComments: 'none',
  },
  build: {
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
