import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/react-codinger/',
  server: {
    proxy: {
      '/codinger': {
        target: 'http://localhost',
        changeOrigin: true,
        secure: false
      }
    }
  }
})

