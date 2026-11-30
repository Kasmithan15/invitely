import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Builds the stand-alone design showcase (src/showcase.jsx) into showcase-dist/
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'showcase-dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: 'src/showcase.jsx',
      output: {
        entryFileNames: 'app.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
