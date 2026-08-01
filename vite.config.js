import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'src/frontend',
  plugins: [react()],
  server: {
    port: 5173,
    // El cliente llama siempre a rutas relativas /api/v1/…: en desarrollo las reenvía este proxy y en producción las sirve el propio Express.
    //
    // El patrón se ancla a `/api/v1` a propósito. Con un `'/api'` genérico, el proxy se traga también los módulos de `src/frontend/api/`, que Vite sirve bajo esa misma ruta, y el bundle no llega a cargar.
    proxy: {
      '^/api/v1': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['../../tests/components/**/*.test.jsx'],
    setupFiles: ['../../tests/components/setup.js'],
  },
});
