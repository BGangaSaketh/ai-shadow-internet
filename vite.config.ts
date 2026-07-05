import { defineConfig } from '@lovable.dev/vite-tanstack-config';

export default defineConfig({
  serverFnErrorLogger: false,
  ssrErrorLogger: false,
  vite: {
    server: {
      port: 8080,
      strictPort: false
    }
  }
});
