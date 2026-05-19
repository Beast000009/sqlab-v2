import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app source lives in ./static (index.html + .jsx files). We keep that
// layout to minimize churn during the no-build → Vite migration.
export default defineConfig({
  root: 'static',
  plugins: [react()],
  server: {
    port: 5183,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
