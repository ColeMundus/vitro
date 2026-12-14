import {build} from 'esbuild'
import fs from 'node:fs'
let bundle=await build({entryPoints:['app.js'],bundle:true,write:false,minify:true,loader:{'.jpg':'dataurl','.mp3':'base64','.glsl':'text'},legalComments:'inline'})
const read=f=>fs.readFileSync(f,'utf8')
const font=fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')
const html=read('index.html').replace('/*STYLE*/',()=>read('style.css').replace('FONTDATA',font)).replace('/*APP*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
const credits=['three','lucide','@fontsource-variable/manrope'].map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/Vitro.html',html+'<!--'+credits.replaceAll('--','—')+'-->')
fs.mkdirSync('dist/worker',{recursive:true})
fs.copyFileSync('dist/Vitro.html','dist/worker/index.html')
