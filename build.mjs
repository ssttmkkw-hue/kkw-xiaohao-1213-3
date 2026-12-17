// Portable local edition: one HTML file that opens from file://.
// Textures are inlined and turned into blob URLs so WebGL can read them without a server.
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const images={};
for(const n of ['room','mian','smile','icons','kitty','purr','catch','nap','bed','toys'])
  images[n]=readFileSync(new URL('assets/'+n+'.webp',import.meta.url)).toString('base64');
const head='<script>window.PORTABLE=1;const assets='+JSON.stringify(images)+';for(const k in assets){const raw=assets[k];let bytes;if(Uint8Array.fromBase64){bytes=Uint8Array.fromBase64(raw)}else{const str=atob(raw);bytes=new Uint8Array(str.length);for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)}assets[k]=URL.createObjectURL(new Blob([bytes],{type:"image/webp"}))}</script>';
let html=read('index.html')
  // The manifest, touch icon and service worker need a web server; the portable file leaves them out.
  .replace(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n?/g,'')
  .replace(/<meta name="apple-mobile-web-app-[^>]*>\n?/g,'')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<link rel="icon" href="data:,">'+head+'<style>'+read('style.css').replace(/url\(["']assets\/(\w+)\.webp["']\)/g,'var(--$1)')+'</style><script>for(let k in assets)document.documentElement.style.setProperty("--"+k,"url("+assets[k]+")")</script>');
html=html.replace('src="assets/mian.webp"','id="still"').replace('</main>','</main><script>document.getElementById("still").src=assets.mian</script>');
html=html.replace(/<script src=["'](.*?\.js)["']><\/script>/g,(_,f)=>'<script>'+read(f).replace(/'assets\/(\w+)\.webp'/g,'assets.$1')+'</script>');
const left=html.match(/["'(]assets\/\w+\.(?:webp|png)/g);
if(left)throw Error('Unresolved asset paths: '+[...new Set(left)].join(', '));
writeFileSync(new URL('绵绵.html',import.meta.url),html);
console.log('绵绵.html',(Buffer.byteLength(html)/1048576).toFixed(1)+' MB');
