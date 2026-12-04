const C='addr-v10',F=['./','index.html','areas.js','manifest.json','icon.svg'];
const XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
// بنخزّن ملفات التطبيق نفسها + مكتبة Excel فقط. أي طلب لجهة تانية (Google / OpenStreetMap / GitHub API) يعدّي مباشرة من غير تخزين.
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET')return;
 if(!(u.origin===location.origin||r.url===XLSX_URL))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok||(r.url===XLSX_URL&&res.type==='opaque')){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)))});
