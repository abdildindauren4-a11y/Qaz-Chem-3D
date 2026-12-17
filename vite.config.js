import live from './api/live.js'
function rooms(server){server.middlewares.use('/api/live',live)}
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

function workbook() {
  const parts = [0, 1, 2].map(i => readFileSync(new URL('./study/workbook.gz.' + i, import.meta.url)))
  const source = gunzipSync(Buffer.concat(parts))
  if (createHash('sha1').update(source).digest('hex') !== '715a8698e7b9d555ab4bf5cc11d76f1545085db0') {
    throw new Error('Unexpected QazChem workbook checksum')
  }
  return source
}

const studyPlugin = {
  name: 'qazchem-study',
  generateBundle() {
    this.emitFile({type: 'asset', fileName: 'research.html', source: workbook()})
  },
  configureServer(server) {
    server.middlewares.use('/research.html', (_req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(workbook())
    })
  }
}

export default defineConfig({
  plugins: [{name:'classroom',configureServer:rooms,configurePreviewServer:rooms},react(), studyPlugin],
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
