// Cache the self-contained page only. Uploaded photos stay in IndexedDB.
const cacheName='tree-lite-v3';
const home=new URL('./',self.location.href).href;
self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([caches.delete('tree-lite-v1'),caches.delete('tree-lite-v2'),self.clients.claim()]));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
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
    if(request.cache==='reload'||url.search)return network.catch(()=>prior);
    return prior;
  })());
});
