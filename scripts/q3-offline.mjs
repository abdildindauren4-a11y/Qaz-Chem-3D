import {build} from 'vite'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const name='virtual:offline.jsx'
const files={}
for(const f of readdirSync('public/q3'))files['/q3/'+f]='data:'+(f.endsWith('webp')?'image/webp':'application/octet-stream')+';base64,'+readFileSync('public/q3/'+f).toString('base64')
const res=await build({configFile:false,publicDir:false,plugins:[{
 name:'offline',
 resolveId(id){if(id===name)return process.cwd()+'/q3-offline.jsx'},
 load(id){if(id.endsWith('/q3-offline.jsx'))return `
 import React from 'react'
 import {createRoot} from 'react-dom/client'
 import Quarter from './src/q3/Quarter.jsx'
 const r=createRoot(document.getElementById('main'))
 function draw(){r.render(<Quarter id={location.hash.split('/')[1]}/>);scrollTo(0,0)}
 addEventListener('hashchange',draw);draw()`},
 transform(code,id){
 if(id.endsWith('/q3/Quarter.jsx'))return code.replace('"/q3/"+x.id+".webp"','window.files["/q3/"+x.id+".webp"]').replace('"/q3/" + l.id + ".webp"','window.files["/q3/" + l.id + ".webp"]').replace('href="#lab"','href="#q3"').replace('Барлық зертхана','QazChem 3D')
 if(id.endsWith('/q3/stage.js')||id.endsWith('/q3/instruments.js'))return code.replace(/"\/q3\/[^"]+"/g,a=>'window.files['+a+']')
 }
}],build:{cssCodeSplit:false,write:false,rollupOptions:{input:name,output:{format:'iife',codeSplitting:false}}}})
const assets=res.output,js=assets.find(o=>o.type==='chunk').code,css=readFileSync('src/q3/quarter.css','utf8')
writeFileSync('QazChem-Q3.html',`<!doctype html><html lang="kk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QazChem · III тоқсан</title><style>*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:0;line-height:1.5}${css}</style><div id="main"></div><script>window.files=${JSON.stringify(files)};${js.replace(/<\/script/gi,'<\\/script')}</script></html>`)
