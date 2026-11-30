import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Builds the full app (admin panel, customer portal, invitations) as a static demo for GitHub Pages.
// API calls are answered in the browser by src/demo/mockApi.js; routes use #/path.
export default defineConfig({
  plugins: [react()],
  base: './',
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify('1') },
  build: { outDir: 'demo-dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
});
