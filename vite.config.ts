import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    // 한글 웹폰트 조각을 CSS 안에 base64로 넣지 않도록 (CSS 용량 절감)
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2500,
  },
})
