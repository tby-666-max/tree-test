// Cache the self-contained page only. Uploaded photos stay in IndexedDB.
const cacheName='tree-lite-v4';
const home=new URL('./',self.location.href).href;
self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([caches.delete('tree-lite-v1'),caches.delete('tree-lite-v2'),caches.delete('tree-lite-v3'),self.clients.claim()]));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(url.href===home+'christmas.webp'){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName).catch(()=>null);
      const saved=await cache?.match(request);
      if(saved)return saved;
      const response=await fetch(request);
      if(response.ok && cache)await cache.put(request,response.clone()).catch(()=>{});
      return response;
    })());
    return;
  }
  if(request.mode!=='navigate'||![home,home+'index.html'].includes(url.origin+url.pathname))return;
  const cache=caches.open(cacheName);
  const cached=cache.then(store=>store.match(home)).catch(()=>null);
  let save;
  const network=fetch(request).then(response=>{
    if(response.ok && !response.redirected){
      const copy=response.clone();
      save=cache.then(store=>store.put(home,copy)).catch(()=>{});
    }
    return response;
  });
  event.waitUntil(network.then(()=>save,()=>{}));
  event.respondWith((async()=>{
    const prior=await cached;
    if(!prior)return network;
    if(request.cache==='reload'||url.search){
      const deadline=new Promise(resolve=>setTimeout(()=>resolve(prior),1400));
      return Promise.race([network.catch(()=>prior),deadline]);
    }
    return prior;
  })());
});
