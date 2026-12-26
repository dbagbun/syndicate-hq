// Keeps Syndicate HQ playable with no connection. The game itself is fetched fresh
// whenever the network answers, so updates arrive as soon as they're published;
// the saved copy is only used offline or when the network is too slow.
const CACHE='shq-v1';   // other sites share this origin's cache storage: only touch shq- caches
const SHELL=['./','./index.html','./syndicate-hq.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
const FONT_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];
const SLOW_MS=4000;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith('shq-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

async function freshFirst(e){
  const req=e.request,cache=await caches.open(CACHE);
  const saved=()=>cache.match(req,{ignoreSearch:true});
  const net=fetch(req.url,{cache:'no-cache'}).then(async res=>{
    if(res.ok&&!res.redirected)await cache.put(req.url.split('?')[0],res.clone());
    return res;
  });
  e.waitUntil(net.catch(()=>{}));
  const slow=new Promise(done=>setTimeout(done,SLOW_MS)).then(saved);
  try{
    const res=await Promise.race([net,slow.then(hit=>hit||net)]);
    return res.status>=500?((await saved())||res):res;   // the host is down: use the saved copy
  }
  catch(err){const hit=await saved();if(hit)return hit;throw err;}
}
async function savedFirst(req){
  const cache=await caches.open(CACHE),hit=await cache.match(req);
  if(hit)return hit;
  const res=await fetch(req);
  if(res.ok||res.type==='opaque')await cache.put(req,res.clone());
  return res;
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(FONT_HOSTS.includes(url.hostname)){e.respondWith(savedFirst(req));return;}
  if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL('./',self.location).pathname))return;
  e.respondWith(freshFirst(e));
});
