import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps every asset path relative, so the built site works from any
// host, sub-folder, or simply by opening it from static hosting.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: 0, sourcemap: false },
})
