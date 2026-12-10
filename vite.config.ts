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
    // API needs no CORS. API_PORT matches the variable of compose.yaml.
    proxy: {
      '/api': `http://localhost:${process.env.API_PORT ?? 8080}`,
    },
  },
  build: {
    outDir: 'build',
  },
});
