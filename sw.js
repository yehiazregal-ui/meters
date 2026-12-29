const F=['./','index.html','app.js','team.js','roles.js','report.js','exports.js','village.js','robot.js','jszip.min.js','ai.js','jszip.min.js','config.js','exceljs.min.js','map.png','logo.png','manifest.json'];
const V='v32';
oninstall=e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))};
onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim()));
// النت الأول (بمهلة 4 ثواني)، ولو مفيش نت من الكاش
onfetch=e=>{const q=e.request;if(q.method!='GET'||!q.url.startsWith(location.origin))return;
 const net=fetch(q.url,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(q,c))}return r});
 const old=()=>caches.match(q,{ignoreSearch:true});
 e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>old().then(r=>r||net)))};
