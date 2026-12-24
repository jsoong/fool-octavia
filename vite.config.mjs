import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import offline from './tools/offline.mjs';

export default defineConfig({
  base: './', // works on GitHub Pages and from any folder
  plugins: [offline()],
  build: {
    chunkSizeWarningLimit: 1200, // Three.js is one big file
    rollupOptions: { input: ['index.html', 'screen.html'].filter((f) => existsSync(f)) },
  },
  test: { include: ['tests/unit/**/*.test.mjs'] },
});
