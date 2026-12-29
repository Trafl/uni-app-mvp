import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    // Cena de aba (F16.7) nunca vira texto dentro do pacote: baixa só quando a aba abre.
    assetsInlineLimit: (arquivo) => (arquivo.includes('/ui/cenas/') ? false : undefined),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      // F11.2 — SW próprio (src/sw.js): precache + fallback de navegação
      // + cache de runtime das respostas GET do Supabase (offline).
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      // As estrelas do céu (F16.7) são grandes demais para entrar no CSS.
      injectManifest: { globPatterns: ['**/*.{js,css,html}', 'assets/ceu-*.png'] },
      manifest: {
        name: 'UniPolaris',
        short_name: 'UniPolaris',
        description: 'Informações da campanha de RPG',
        lang: 'pt-BR',
        // F16.3: a cor de fundo do app (--noite-950).
        theme_color: '#0C0A1D',
        background_color: '#0C0A1D',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Arquivo próprio: a arte fica no círculo central de 80%, que nenhuma
          // máscara de sistema corta (design/pixel/gera_icone_app.py).
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
