// Sinuca - service worker (cache para funcionar sem internet nos modos offline)
const V='sinuca-v5',CORE=['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'css/style.css', 'js/game.js', 'img/ball8-face.jpg', 'img/cue-00.png', 'img/cue-01.png', 'img/cue-02.png', 'img/cue-03.png', 'img/cue-04.png', 'img/cue-05.png', 'img/cue-06.png', 'img/cue-07.png', 'img/cue-08.png', 'img/cue-09.png', 'img/cue-10.png', 'img/cue-11.png', 'img/cue-12.png', 'img/cue-13.png', 'img/cue-14.png', 'img/cue-15.png', 'img/cue-16.png', 'img/cue-17.png', 'img/cue-18.png', 'img/cue-19.png', 'img/cue-20.png', 'img/cue-21.png', 'img/cue-22.png', 'img/cue-23.png', 'img/cue-24.png', 'img/cue-25.png', 'img/cue-26.png', 'img/cue-27.png', 'img/cue-28.png', 'img/cue-29.png', 'img/cue-30.png', 'img/cue-31.png', 'img/cue-32.png', 'img/cue-33.png', 'img/cue-34.png', 'img/cue-35.png', 'img/cue-36.png', 'img/cue-37.png', 'img/logo.png', 'img/sprite-ball.png', 'img/sprite-bars.png', 'img/sprite-gear.png', 'img/sprite-gear2.png', 'img/sprite-globe.png', 'img/sprite-globe2.png', 'img/sprite-palette.png', 'img/sprite-people.png', 'img/sprite-robot.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  // so cuida do proprio site e das fontes; o multiplayer (ntfy.sh) vai direto para a rede
  if(!(u.origin===location.origin||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'))return;
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>hit);
    e.waitUntil(net.catch(()=>0));
    return hit||net;
  }));
});
