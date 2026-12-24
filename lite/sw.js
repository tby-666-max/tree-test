// Only cache the public light edition. Private uploads stay in IndexedDB.
const cacheName='tree-lite-v1';
const home=new URL('./',self.location.href).href;
const cover=new URL('christmas.webp',home).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.add(home);
    await cache.add(cover).catch(()=>{});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const page=request.mode==='navigate' && [home,home+'index.html'].includes(url.origin+url.pathname);
  if(!page && url.href!==cover)return;
  const key=page?home:cover;
  const cache=caches.open(cacheName);
  const cached=cache.then(store=>store.match(key)).catch(()=>null);
  const refresh=(async()=>{
    const response=await fetch(request);
    if(response.ok && !response.redirected){
      const copy=response.clone();
      await cache.then(store=>store.put(key,copy)).catch(()=>{});
    }
    return response;
  })();
  event.waitUntil(refresh.then(()=>{},()=>{}));
  event.respondWith((async()=>{
    const prior=await cached;
    if(!prior)return refresh;
    if(request.cache==='reload')return refresh.catch(()=>prior);
    return prior;
  })());
});
