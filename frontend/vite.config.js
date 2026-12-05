import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Same-origin in dev: the browser only talks to Vite, so no CORS and the
    // SameSite=Strict refresh cookie works as it will in production.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
