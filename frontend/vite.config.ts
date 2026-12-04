import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { VITE_API_UPSTREAM, VITE_PREVIEW_HOST } = loadEnv(mode, '.', 'VITE_');
  return {
    plugins: [react()],
    preview: { allowedHosts: VITE_PREVIEW_HOST ? [VITE_PREVIEW_HOST] : [] },
    server: {
      proxy: {
        '/api': { target: VITE_API_UPSTREAM || 'http://127.0.0.1:8000', changeOrigin: true },
      },
    },
  };
});
