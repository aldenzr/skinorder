import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// The live site is served from GitHub Pages at /skinorder/; local dev stays at /.
export default defineConfig(({ command }) => ({
  base: command === 'build' && process.env.PAGES ? '/skinorder/' : '/',
  plugins: [react()],
}))
