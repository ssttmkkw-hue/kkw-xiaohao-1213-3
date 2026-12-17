'use strict';
// Offline support. Code is fetched network-first so updates show up at once;
// artwork is served from the cache and refreshed in the background.
const CACHE='mian-v5';
const FILES=['./','index.html','style.css','art.js','rig.js','cat.js','app.js','voice.js','chat.js','screen.js','manifest.webmanifest',
  'assets/mian.webp','assets/smile.webp','assets/icons.webp','assets/room.webp','assets/kitty.webp','assets/purr.webp',
  'assets/nap.webp','assets/bed.webp','assets/catch.webp','assets/toys.webp','assets/icon-192.png','assets/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return;
  const refresh=()=>fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r});
  if(/\.(webp|png|mp3|ogg|wav)$/.test(url.pathname)){
    e.respondWith(caches.match(e.request).then(hit=>{const fresh=refresh().catch(()=>hit);return hit||fresh}));
  }else{
    e.respondWith(refresh().catch(()=>caches.match(e.request,{ignoreSearch:true})));
  }
});
