import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  assetsInclude: ['**/*.glb'],
  build: {
    outDir: 'dist-standalone',
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
