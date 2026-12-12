import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET = 'http://127.0.0.1:5001' } = loadEnv(mode, process.cwd(), 'API_')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': API_PROXY_TARGET,
        '/uploads': API_PROXY_TARGET,
      },
    },
  }
})
