const F=['./','index.html','app.js','tech.js','jszip.min.js','config.js','exceljs.min.js','map.png','logo.png','manifest.json'];
oninstall=e=>e.waitUntil(caches.open('v12').then(c=>c.addAll(F)));
onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!='v12').map(x=>caches.delete(x)))));
onfetch=e=>{if(e.request.method=='GET'&&e.request.url.startsWith(location.origin))e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))};
