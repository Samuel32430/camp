import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    open: false
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@dgreenheck/ez-tree')) return 'ez-tree';
          if (id.includes('node_modules/n8ao')) return 'n8ao';
          if (id.includes('node_modules/three')) return 'three-core';
        }
      }
    }
  }
});
