// تشغيل: npm i jsdom && node tests/ui-smoke.js  — اختبار دخان للواجهة (مش بديل عن اختبار متصفح حقيقي)
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/<script src="https[^>]*><\/script>/,'');
const js=html.match(/<script>([\s\S]*?)<\/script>/g).pop().replace(/<\/?script>/g,'');
async function page(owner){const errs=[];const dom=new JSDOM(html,{url:'https://x.github.io/address-checker/',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.addEventListener('error',e=>errs.push(e.message));w.eval(fs.readFileSync(path.join(root,'areas.js'),'utf8'));
 if(owner)w.sessionStorage.setItem('own','1');
 w.fetch=u=>Promise.resolve({ok:true,json:async()=>String(u).includes('learned.json')?{zones:[{n:'Nasr City',a:['مدينة نصر'],g:'Cairo'}],overrides:{'القاهره مدينه نصر شارع عباس العقاد عماره 5':{gov:'الجيزة',area:'الهرم',street:'x',building:'1',floor:'',apt:'',landmark:'',sugg:'مسرّب'}}}:[]});
 w.alert=()=>{};w.confirm=()=>true;w.eval(js);await new Promise(r=>setTimeout(r,60));return {w,d:w.document,errs}}
(async()=>{let bad=0;const ok=(n,c)=>{console.log(c?'✔':'✖',n);if(!c)bad++};
 for(const owner of [false,true]){const {w,d,errs}=await page(owner);
  d.getElementById('in').value='القاهرة - مدينة نصر - شارع عباس العقاد - عمارة 5 ||| Nasr City ||| Cairo';d.getElementById('go').click();
  ok((owner?'مالك':'عام')+': تقييم يشتغل ويطلع 🟢',d.getElementById('tb').textContent.includes('🟢'));
  d.querySelector('[data-r]').click();ok((owner?'مالك':'عام')+': التقرير بيفتح',d.getElementById('rep_body').textContent.includes('المراجعة النهائية'));
  ok((owner?'مالك':'عام')+': زر التصحيح '+(owner?'ظاهر':'مخفي'),!!d.querySelector('[data-e]')===owner);
  ok((owner?'مالك':'عام')+': أدوات التعلّم '+(owner?'ظاهرة':'مخفية'),d.body.classList.contains('own')===owner);
  ok((owner?'مالك':'عام')+': مفيش أخطاء JS',errs.length===0);
  if(!owner){ok('عام: تصحيحات العناوين لو وصلت من learned.json المنشور بتتجاهل',!d.getElementById('tb').textContent.includes('مُصحَّح')&&!d.getElementById('tb').textContent.includes('مسرّب'))}}
 process.exit(bad?1:0)})();
