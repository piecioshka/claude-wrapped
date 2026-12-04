import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    strictPort: true,
    // The proxy rewrites Host (changeOrigin), so in dev the no-CORS guarantee
    // of the API must be enforced by Vite itself.
    cors: false,
    allowedHosts: ['127.0.0.1', 'localhost'],
    proxy: {
      '^/api/': {
        target: `http://127.0.0.1:${process.env.PORT ?? '3011'}`,
        changeOrigin: true,
      },
    },
  },
});
