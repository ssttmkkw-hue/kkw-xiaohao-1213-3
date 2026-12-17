// Portable local edition. Inline texture data to allow WebGL on file://.
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const images={};
for(const n of ['room','mian','smile','icons','kitty','purr','catch','nap','bed','toys'])images[n]='data:image/png;base64,'+readFileSync(new URL('assets/'+n+'.png',import.meta.url)).toString('base64');
const head='<script>const assets='+JSON.stringify(images)+'; for(const k in assets){const raw=assets[k].split(",")[1];let bytes;if(Uint8Array.fromBase64){bytes=Uint8Array.fromBase64(raw)}else{const str=atob(raw);bytes=new Uint8Array(str.length);for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)}assets[k]=URL.createObjectURL(new Blob([bytes],{type:"image/png"}))}</script>';
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>head+'<style>'+read('style.css').replace(/url\(["']assets\/(\w+).png["']\)/g,'var(--$1)')+'</style><script>for(let k in assets)document.documentElement.style.setProperty("--"+k,"url("+assets[k]+")")</script>');
html=html.replace('src="assets/mian.png"','id="still"').replace('</main>','</main><script>document.getElementById("still").src=assets.mian</script>');
html=html.replace(/<script src=["'](.*?.js)["']><\/script>/g,(_,f)=>'<script>'+read(f).replace(/'assets\/(\w+)\.png'/g,'assets.$1')+'</script>');
writeFileSync(new URL('绵绵.html',import.meta.url),html);
