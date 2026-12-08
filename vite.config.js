import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  build: {
    // Мектептегі интерактивті тақталарда көбіне ескі Android WebView (Chrome 70–90), ал оқушылардың
    // телефондарында ескі iOS Safari болады. Vite-тің әдепкі мақсаты (Chrome 111+, Safari 16.4+) кодта
    // класс өрістерін, `?.`/`??` т.б. жаңа синтаксисті қалдырады: ескі браузер бүкіл файлды оқи алмай,
    // бет ақ болып қалады. ES2019 синтаксисі Chrome 73+ / Safari 13+ браузерлерінде жұмыс істейді;
    // одан жаңа функцияларды index.html-дегі шағын скрипт толтырады (GeoHis 3D Globus тәжірибесі).
    target: ['es2019', 'chrome73', 'safari13', 'firefox68', 'edge79'],
    cssTarget: ['chrome73', 'safari13', 'firefox68', 'edge79'],
    chunkSizeWarningLimit: 5000,
  },
})
