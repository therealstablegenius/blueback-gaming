/**
 * vite.config.js
 * Configures mandatory Cross-Origin Isolation headers (COOP/COEP)
 * required for SharedArrayBuffer in AerospaceSpeechSuite.
 */
import { defineConfig } from 'vite';

const crossOriginIsolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp'
};

export default defineConfig({
  server: {
    port: 5173,
    headers: crossOriginIsolationHeaders
  },
  preview: {
    port: 4173,
    headers: crossOriginIsolationHeaders
  },
  worker: {
    format: 'es'
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0 // Keep .bin dictionary & worker assets external for streaming
  }
});
