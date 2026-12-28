import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// 127.0.0.1 y no localhost: en Windows se prueba antes IPv6 y cada pedido se demora.
const API_URL = 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/v1': API_URL, '/health': API_URL },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.spec.{ts,tsx}'],
    restoreMocks: true,
  },
})
