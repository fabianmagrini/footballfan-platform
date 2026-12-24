import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
export default defineConfig({
  ssr: { external: ['@footballfan/observability'] },
  resolve: { tsconfigPaths: true },
  plugins: [tailwindcss(), tanstackStart(), react()],
  server: { port: 3000, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3001' } }
});
