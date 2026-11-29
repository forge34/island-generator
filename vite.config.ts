import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // The R3F 3D scene is deliberately a separate, lazily loaded chunk.
    chunkSizeWarningLimit: 1000,
  },
});
