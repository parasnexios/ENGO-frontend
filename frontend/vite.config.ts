import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    proxy: {
      '/engo': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
