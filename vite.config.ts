import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: ['babel-plugin-react-compiler'],
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    // The browser talks only to this origin. Vite forwards /api to the backend
    // from `docker compose up`, so the session cookie is same-origin and the
    // API needs no CORS.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    outDir: 'build',
  },
});
