import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isOfflinePreview = process.env.VITE_OFFLINE_PREVIEW === 'true';

export default defineConfig({
  base: isOfflinePreview ? './' : '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        xfwd: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        xfwd: true,
      },
      '/sitemap.xml': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
  build: {
    cssCodeSplit: !isOfflinePreview,
    assetsInlineLimit: isOfflinePreview ? Number.MAX_SAFE_INTEGER : undefined,
    chunkSizeWarningLimit: isOfflinePreview ? 2048 : undefined,
    rollupOptions: {
      output: isOfflinePreview
        ? {
            format: 'iife',
            inlineDynamicImports: true,
            name: 'VphOfflinePreview',
          }
        : {
            manualChunks: {
              'vendor-react': ['react', 'react-dom', 'react-router-dom'],
              'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
              'vendor-i18n': ['i18next', 'react-i18next'],
              'vendor-monitoring': ['@sentry/react'],
            },
          },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
