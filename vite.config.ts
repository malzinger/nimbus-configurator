import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

/**
 * Production builds are served from GitHub Pages under the repository path.
 * Set BASE_PATH=/ when deploying to a custom domain or another host.
 */
const productionBase = process.env.BASE_PATH ?? '/nimbus-configurator/'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? productionBase : '/',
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
}))
