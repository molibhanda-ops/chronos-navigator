import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Chronos Navigator — 통합 기록 관리',
        short_name: 'Chronos',
        description: '일상, 업무일지, 아이디어, 할 일을 한 곳에',
        lang: 'ko',
        display: 'standalone',
        background_color: '#070a16',
        theme_color: '#070a16',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      },
      workbox: {
        // 오프라인 시 앱 껍데기는 캐시로 열리고, 데이터는 온라인 복귀 시 동기화
        globPatterns: ['**/*.{js,css,html,svg,png}']
      }
    })
  ],
  server: { port: 5173 }
});
