import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Versão das telas = commit publicado (Vercel ou GitHub). O app Android compara com a do site para se atualizar sozinho.
const versaoWeb = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'dev').slice(0, 12)

export default defineConfig({
  define: { 'import.meta.env.VITE_VERSAO_WEB': JSON.stringify(versaoWeb) },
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
  build: {
    // Bibliotecas em pedaços separados: quando só o código do app muda,
    // o celular reaproveita o resto que já está guardado e baixa só a parte nova.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/[\/]node_modules[\/](react|react-dom|scheduler|react-router|react-router-dom)[\/]/.test(id)) return 'react'
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('motion') || id.includes('framer')) return 'motion'
          if (id.includes('radix') || id.includes('@floating-ui')) return 'radix'
        },
      },
    },
  },
})
