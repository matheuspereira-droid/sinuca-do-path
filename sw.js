// Sinuca - service worker (cache para funcionar sem internet nos modos offline)
const V='sinuca-v8',CORE=['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'style.css', 'game.js', 'ball8-face.jpg', 'cue-00.png', 'cue-01.png', 'cue-02.png', 'cue-03.png', 'cue-04.png', 'cue-05.png', 'cue-06.png', 'cue-07.png', 'cue-08.png', 'cue-09.png', 'cue-10.png', 'cue-11.png', 'cue-12.png', 'cue-13.png', 'cue-14.png', 'cue-15.png', 'cue-16.png', 'cue-17.png', 'cue-18.png', 'cue-19.png', 'cue-20.png', 'cue-21.png', 'cue-22.png', 'cue-23.png', 'cue-24.png', 'cue-25.png', 'cue-26.png', 'cue-27.png', 'cue-28.png', 'cue-29.png', 'cue-30.png', 'cue-31.png', 'cue-32.png', 'cue-33.png', 'cue-34.png', 'cue-35.png', 'cue-36.png', 'cue-37.png', 'logo.png', 'sprite-ball.png', 'sprite-bars.png', 'sprite-gear.png', 'sprite-gear2.png', 'sprite-globe.png', 'sprite-globe2.png', 'sprite-palette.png', 'sprite-people.png', 'sprite-robot.png'];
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
