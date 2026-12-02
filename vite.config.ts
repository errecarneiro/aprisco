import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // O Aprisco não é mais instalável pelo navegador (o app é o Android assinado).
    // Este service worker só existe para se desinstalar de quem instalou a versão antiga.
    VitePWA({
      selfDestroying: true,
      registerType: 'autoUpdate',
      manifest: false,
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { host: true, port: 5173 },
})
