import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Keep the heavy 3D runtime in its own long-lived chunks so app code
        // can change without invalidating the cached three.js bundle.
        // Only three's core build is grouped; the lazily imported USDZ exporter
        // stays in its own on-demand chunk. Vite normalises ids to forward slashes.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules\/three\/build\// },
            { name: 'r3f', test: /node_modules\/(@react-three|three-stdlib)\// },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
