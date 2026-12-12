import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Production and development both serve assets from this repository's public_final directory.
// Vite copies publicDir into dist during production builds, so no second cutscene copy is needed.
export default defineConfig(() => ({
  plugins: [vue()],
  base: process.env.VITE_BASE_PATH || '/',
  publicDir: 'public_final',
  server: {
    host: '0.0.0.0',
  },
}))
