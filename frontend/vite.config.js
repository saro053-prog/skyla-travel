import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5175,
    watch: {
      ignored: ['**/node_modules/**']
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true
      }
    }
  }
});
