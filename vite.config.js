import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'

// Match the backend protocol: if a cert exists in certs/, the server runs HTTPS.
const useHttps = fs.existsSync('./certs/key.pem') && fs.existsSync('./certs/cert.pem')
const target = `${useHttps ? 'https' : 'http'}://localhost:4317`

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': { target, secure: false },
      '/img': { target, secure: false },
      '/site.js': { target, secure: false },
      '/theme.css': { target, secure: false },
    },
  },
})
