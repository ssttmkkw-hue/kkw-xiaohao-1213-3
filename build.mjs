// Portable local edition. Inline texture data to allow WebGL on file://.
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const images={};
for(const n of ['room','mian','smile','icons'])images[n]='data:image/png;base64,'+readFileSync(new URL('assets/'+n+'.png',import.meta.url)).toString('base64');
const head='<script>const assets='+JSON.stringify(images)+'; for(const k in assets){const bytes=Uint8Array.from(atob(assets[k].split(",")[1]),c=>c.charCodeAt(0));assets[k]=URL.createObjectURL(new Blob([bytes],{type:"image/png"}))}</script>';
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>head+'<style>'+read('style.css').replace(/url\(["']assets\/(\w+).png["']\)/g,'var(--$1)')+'</style><script>for(let k in assets)document.documentElement.style.setProperty("--"+k,"url("+assets[k]+")")</script>');
html=html.replace('src="assets/mian.png"','id="still"').replace('</main>','</main><script>document.getElementById("still").src=assets.mian</script>');
html=html.replace(/<script src=["'](.*?.js)["']><\/script>/g,(_,f)=>'<script>'+read(f).replace("'assets/smile.png'",'assets.smile')+'</script>');
writeFileSync(new URL('绵绵.html',import.meta.url),html);
