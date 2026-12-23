import { defineConfig } from 'vite';

export default defineConfig({
  build: { outDir: 'dist/petclinic/browser' },
  server: { proxy: { '/api': 'http://localhost:8080' } },
});
