import { build } from "vite";
import { gzipSync } from "node:zlib";
import fs from "node:fs";
const base = "QazChem-Studio";
fs.mkdirSync(base, { recursive: true });
const files = {};
for (let dir of ["studio", "q3", "illustrations/apparatus"])
  for (let f of fs.readdirSync("public/" + dir)) {
    const k = "/" + dir + "/" + f;
    files[k] = gzipSync(fs.readFileSync("public" + k), { level: 9 }).toString(
      "base64",
    );
  }
fs.writeFileSync(base + "/assets.js", "window.bundle=" + JSON.stringify(files));
const res = await build({
  configFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "qaz",
      transform(code, id) {
        if (
          id.endsWith("/src/q3/carbon/apparatus.js") ||
          id.endsWith("/src/q3/stage.js") ||
          id.endsWith("/src/q3/instruments.js")
        )
          return code.replace(
            /"\/q3\/[^"]+"/g,
            (a) => "window.studioFiles[" + a + "]",
          );
        if (id.endsWith("apparatusCatalog.js"))
          return code.replace(
            "thumb: `/illustrations/apparatus/${item.id}.webp`",
            "thumb: window.studioFiles[`/illustrations/apparatus/${item.id}.webp`]",
          );
        if (id.endsWith("ApparatusExperimentsPanel.jsx"))
          return code.replace(
            "src={`/illustrations/apparatus/${a.glb}.webp`}",
            "src={window.studioFiles[`/illustrations/apparatus/${a.glb}.webp`]}",
          );
      },
    },
  ],
  build: {
    write: false,
    lib: { entry: "src/studio/offline.jsx", name: "Studio", formats: ["iife"] },
    minify: true,
  },
});
const out = [res].flat()[0].output;
fs.writeFileSync(base + "/app.js", out.find((o) => o.type === "chunk").code);
fs.writeFileSync(
  base + "/style.css",
  out.find((o) => o.type === "asset").source +
    ' a[href^="#live"],a[href^="#lab/free"],a[href^="#q3/"]{display:none!important}',
);
fs.writeFileSync(
  base + "/index.html",
  `<!doctype html><html lang="kk" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QazChem</title><link rel="icon" href="data:,"><link rel="stylesheet" href="./style.css"><body style="font-family:system-ui"><div id="root">QazChem · 3D…</div><script src="./assets.js"></script><script>
(async()=>{let urls=window.studioFiles={};for(const [path,b64] of Object.entries(window.bundle)){
const stream=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))
let url=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:path.endsWith('.webp')?'image/webp':'application/octet-stream'}))
urls[path]=url;if(path.startsWith('/studio/'))urls[path.replace('/studio/','/models/apparatus/')]=url
}delete window.bundle;let js=document.createElement('script');js.src='./app.js';document.body.append(js)})().catch(()=>document.querySelector('#root').textContent='Архивті толық шығарып, жаңартылған Chrome немесе Edge браузерінде ашыңыз.')
</script></body></html>`,
);
import {createHash} from 'node:crypto'
const index=base+'/index.html'
fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace('<title>', '<link rel="apple-touch-icon" href="./icon-192.png"><meta name="theme-color" content="#006a5d"><title>').replace('(async()=>{let urls=',`if(location.protocol!=='file:'){let m=document.createElement('link');m.rel='manifest';m.href='./manifest.webmanifest';document.head.append(m);if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})}
(async()=>{let urls=`))
for(const name of ['icon-192.png','icon-512.png','manifest.webmanifest'])fs.copyFileSync('scripts/studio-shell/'+name,base+'/'+name)
const h=createHash('sha256')
for(const f of fs.readdirSync(base))if(f!=='sw.js')h.update(fs.readFileSync(base+'/'+f))
fs.writeFileSync(base+'/sw.js',fs.readFileSync('scripts/studio-shell/sw.js','utf8').replace('@VERSION@',h.digest('hex').slice(0,12)))
