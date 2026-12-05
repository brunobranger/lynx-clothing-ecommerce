import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// El back ya habilita CORS, así que el proxy es opcional.
// Para usarlo: dejá VITE_API_URL vacío y las llamadas irán a /api y /images (mismo origen).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
      '/images': 'http://localhost:8080',
    },
  },
})
