// تشغيل: node tests/run.js        (اختياري: node tests/run.js --bench)
// ملاحظة: المنطق لسه جوه index.html، فالاختبار بيستخرجه منه (فصله لوحدات = المرحلة 2).
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
global.window={};eval(fs.readFileSync(path.join(root,'areas.js'),'utf8'));
global.document={activeElement:null};global.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const src="const $=()=>({innerHTML:'',textContent:'',value:''});"+html.match(/const norm=[\s\S]*?(?=const LBL)/)[0];
const E=new Function('window','localStorage',src+';return {parse,evalRow,build,L,clean,publicL,csvq,safeUrl,mergeL,canonGov}')(window,localStorage);
E.build();
let pass=0,fail=0,known=0;
const run=(a,z='',g='',prof='flex')=>E.evalRow(E.parse(a),false,prof,z,g);
function t(name,fn,knownGap){let ok=false,err='';try{ok=!!fn()}catch(e){err=e.message}
 if(ok){pass++;console.log('✔ PASS ',name)}else if(knownGap){known++;console.log('◐ GAP  ',name,'— فجوة معروفة:',knownGap)}else{fail++;console.log('✖ FAIL ',name,err)}}
console.log('== أمثلة المواصفات (synthetic) ==');
t('م1: استخراج القاهرة/مدينة نصر/الشارع/عمارة 8/الدور، وعدم اختراع شقة',()=>{const r=run('القاهرة، مدينة نصر، 15 شارع الطيران، عمارة 8، الدور الثالث');return r.gov==='القاهرة'&&r.area==='مدينة نصر'&&/الطيران/.test(r.street)&&r.building==='8'&&r.floor&&!r.apt&&/١٥/.test(r.corr)&&r.status==='ok'});
t('م2: «شارع فيصل، السويس» — السويس مش الجيزة + نواقص مطلوبة',()=>{const r=run('شارع فيصل، السويس');return r.gov==='السويس'&&/فيصل/.test(r.street)&&r.status==='incomplete'});
t('م3: «الجمالية، بجوار مسجد النور» — بدون اختيار محافظة، ومحافظة ناقصة',()=>{const r=run('الجمالية، بجوار مسجد النور');return !r.gov&&r.areaGovs.length>1&&r.miss.includes('المحافظة')});
t('م4: «الجيزة، مدينة نصر…» — تعارض ومحافظة خاطئة، من غير استبدال صامت',()=>{const r=run('الجيزة، مدينة نصر، شارع الطيران، عمارة 10');return r.govWrong&&r.status==='mismatch'&&r.gov==='الجيزة'&&r.color==='red'});
t('م5: عنوان ريفي (مركز + قرية + علامة) مش مرفوض لغياب رقم البناية',()=>{const r=run('محافظة المنيا، مركز مغاغة، قرية الشيخ فضل، بجوار الوحدة الصحية، البيت أمام المدخل الرئيسي');return r.gov==='المنيا'&&r.color!=='red'&&!r.miss.includes('رقم البناية أو علامة مميزة')});
t('م6: عنوان إنجليزي/مختلط (New Cairo, Fifth Settlement)',()=>{const r=run('New Cairo, Fifth Settlement, Building 15, شارع التسعين');return r.gov==='القاهرة'&&/التجمع الخامس/.test(r.area)},'مفيش دعم للإنجليزي/Arabizi');
t('م7: «مدينتي B7 عمارة 12 شقة 4» — مش مرفوض بسبب غياب اسم شارع',()=>{const r=run('مدينتي B7 عمارة 12 شقة 4','','القاهرة');return r.building==='12'&&r.apt==='4'&&!r.miss.includes('اسم الشارع')},'كود المجموعة B7 مش متعرّف عليه');
t('م8: «القاهرة المعادي» — الجغرافيا صح لكن مش جاهز',()=>{const r=run('القاهرة المعادي');return r.gov==='القاهرة'&&r.area==='المعادي'&&r.status==='incomplete'&&r.color!=='green'});
t('م9: «شارع القاهرة، سيدي بشر، الإسكندرية» — القاهرة اسم شارع مش محافظة',()=>{const r=run('شارع القاهرة، سيدي بشر، الإسكندرية');return r.gov==='الاسكندرية'&&r.area==='سيدي بشر'&&/القاهر/.test(r.street)&&!r.govWrong});
t('م11: Zone نفس المحافظة لكن مش نفس منطقة العنوان — مش مقبولة',()=>{E.L.zones=[{n:'Nasr City',a:['مدينة نصر'],g:'Cairo'},{n:'Maadi',a:['المعادي'],g:'Cairo'}];E.build();const r=run('القاهرة - مدينة نصر - شارع عباس العقاد - عمارة 5','Maadi','Cairo');E.L.zones=[];E.build();return r.zone.match==='bad'&&r.color==='red'});
t('م12: تصحيح فيه رقم تليفون وعنوان كامل ما يتنشرش',()=>{E.L.overrides['عنوان خاص 01001234567']={gov:'القاهرة',area:'',street:'',building:'',floor:'',apt:'',landmark:'',sugg:'01001234567'};const j=JSON.stringify(E.publicL());delete E.L.overrides['عنوان خاص 01001234567'];return !j.includes('01001234567')&&!j.includes('overrides')});
console.log('\n== أنماط من شحنات سليمة (متجردة من أي بيانات عملاء) ==');
t('اسم الكمبوند لوحده مش كفاية (من غير رقم مبنى/وحدة)',()=>run('الشروق، كمبوند ستيلا','','القاهرة').color!=='green');
t('العبور تحت Cairo مقبولة تشغيليًا (شركة الشحن)',()=>!run('العبور، الحى التاسع، ش السيد بدير، ع21','','Cairo').govWrong);
t('أسماء Province بالإنجليزي: El Kalioubia / Behira / Menya / Kafr Alsheikh',()=>['El Kalioubia','Behira','Menya','Kafr Alsheikh','Bani Suif','Assuit'].every(x=>E.canonGov(x)));
t('«الغربية» جوه اسم منطقة ما تعارضش محافظة القاهرة المختارة',()=>!run('المرج الغربية، شارع العدل، أمام ملعب ميلانو','','Cairo').govWrong);
t('«قناة السويس» اسم شارع مش محافظة (Alexandria مختارة)',()=>!run('محرم بك - تقاطع شارع قناة السويس مع شارع أمير البحر - برج الرياض','','Alexandria').govWrong);
t('محافظة مختارة غلط لازم تتمسك (Giza مع عنوان في الإسكندرية)',()=>run('سموحة، شارع النصر، عمارة 5','','Giza').govWrong);
t('عمارة بالاختصار ع21 + رقم شارع',()=>run('رأس البر - شارع 21 - عشة 2','','Damietta').building==='2');
console.log('\n== الـ Zone: مطابقة صوتية / عائلة / أسماء ضعيفة (synthetic) ==');
const withZones=(Z,fn)=>{E.L.zones=Z;E.build();try{return fn()}finally{E.L.zones=[];E.build()}};
t('مطابقة صوتية: Zezinia ↔ زيزينيا (من غير قايمة Zones)',()=>{const r=run('الاسكندريه زيزينيا شارع النصر عمارة 5','Zezinia','Alexandria');return r.zt&&r.zone.match==='ok'});
t('مطابقة صوتية: Zone غلط ما تتوافقش (Saft ElLaban مع عنوان المنيل)',()=>!run('القاهرة المنيل شارع الاخشيد عمارة 12','Saft ElLaban','Cairo').zt);
t('Zone غلط مع قايمة: «Maadi» لعنوان مدينة نصر',()=>withZones([{n:'Nasr City',a:['مدينة نصر'],g:'Cairo'},{n:'Maadi',a:['المعادي'],g:'Cairo'}],()=>run('القاهرة - مدينة نصر - شارع عباس العقاد - عمارة 5','Maadi','Cairo').zbad));
t('Zone من محافظة تانية: تتمسك',()=>withZones([{n:'Smouha',a:['سموحة'],g:'Alexandria'}],()=>run('القاهرة - مدينة نصر - شارع عباس العقاد - عمارة 5','Smouha','Cairo').zbad));
t('اسم ضعيف (منطقة كبيرة) ما يعملش إنذار كاذب',()=>withZones([{n:'Mashaal',a:[],wa:['الهرم'],g:'Giza'},{n:'Faisal',a:['فيصل'],g:'Giza'}],()=>!run('الجيزة - الهرم - شارع النورس - عمارة 11','Faisal','Giza').zbad));
t('نفس العائلة (District 14 (ElSheikh Zayed) مع ElSheikh Zayed) مقبولة',()=>withZones([{n:'ElSheikh Zayed',a:['الشيخ زايد'],g:'Giza'},{n:'District 14 (ElSheikh Zayed)',a:['الحي الرابع عشر'],g:'Giza'}],()=>!run('الجيزة - الشيخ زايد - شارع 9 - عمارة 3','District 14 (ElSheikh Zayed)','Giza').zbad));
t('نفس اسم الـ Zone في محافظتين: بيختار اللي تبع محافظة العنوان',()=>withZones([{n:'El Sheikh Zayed',a:['الشيخ زايد'],g:'Giza'},{n:'El Sheikh Zayed',a:['حي الشيخ زايد'],g:'Ismailia'}],()=>!run('الاسماعيلية حي الشيخ زايد شارع النصر عمارة 4','El Sheikh Zayed','Ismailia').zbad));
t('عنوان إنجليزي: Madinaty Group 13 building 12',()=>{const r=run('Madinaty Madinaty, Group 13 building 12','Madinaty - B1','Cairo');return r.building==='12'&&r.area==='مدينتي'&&r.color==='green'});
t('«حدائق أكتوبر» ما تتحوّلش لـ «أكتوبر» (الأطول يكسب)',()=>run('الجيزة حدائق اكتوبر شارع النصر عمارة 4','','Giza').area==='حدائق اكتوبر');
console.log('\n== اختبارات الأمان ==');
t('استيراد JSON فيه __proto__ ما يلوّثش',()=>{const o=E.clean(JSON.parse('{"areas":{"__proto__":["x"],"القاهرة":["س"]},"aliases":{"constructor":"y"}}'));return !('x' in {})&&!o.areas.hasOwnProperty('__proto__')&&!o.aliases.hasOwnProperty('constructor')&&o.areas['القاهرة'][0]==='س'});
t('استيراد: أنواع غلط/قيم ضخمة بتتنضّف',()=>{const o=E.clean({areas:{a:'notarray'},zones:[{n:5},{n:'x'.repeat(500),a:'bad'}],floors:'z',gkey:'<script>'});return Object.keys(o.areas).length===0&&o.zones.length===1&&o.zones[0].n.length===100&&o.floors.length===0&&o.gkey===''});
t('التعلّم المنشور (base) ما يقبلش تصحيحات عناوين',()=>{const o=E.clean({overrides:{k:{gov:'x'}}},true);return Object.keys(o.overrides).length===0});
t('CSV: تحييد الصيغ (=,+,-,@)',()=>['=HYPERLINK("x")','+cmd','-1+1','@SUM(A1)'].every(v=>E.csvq(v).startsWith('"\'')));
t('CSV: نص عادي ما يتغيرش',()=>E.csvq('القاهرة')==='"القاهرة"');
t('روابط: javascript: و"onmouseover مرفوضة',()=>E.safeUrl('javascript:alert(1)')==='#'&&E.safeUrl('https://a.com/" onmouseover="x')==='#'&&E.safeUrl('https://www.openstreetmap.org/?mlat=1')!=='#');
t('الصفحة ما بتخزّنش توكن GitHub',()=>!/setItem\('ghtok'/.test(html));
t('service worker: بيتجاهل الطلبات لجهات تانية',()=>{const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');return /u\.origin===location\.origin/.test(sw)&&/if\(r\.method!=='GET'\)return/.test(sw)});
console.log(`\nالنتيجة: ${pass} نجح · ${fail} فشل · ${known} فجوة معروفة`);
if(process.argv.includes('--bench')){console.log('\n== قياس أداء المحرك فقط (Node، مش المتصفح) ==');
 const S=['القاهرة - مدينة نصر - شارع عباس العقاد - عمارة 5 - الدور 3','الجيزة - الهرم - شارع فيصل - بجوار مسجد النور','محافظة المنيا مركز مغاغة قرية الشيخ فضل بجوار الوحدة الصحية','الاسكندرية سموحة شارع النصر عمارة 12 شقة 4','شارع القاهرة سيدي بشر الاسكندرية'];
 for(const n of [100,1000,5000,10000]){const t0=process.hrtime.bigint();for(let i=0;i<n;i++)run(S[i%5]+' '+(i%97));const ms=Number(process.hrtime.bigint()-t0)/1e6;console.log(`${String(n).padStart(6)} عنوان: ${ms.toFixed(0)} ms (${(ms/n).toFixed(2)} ms/عنوان)`)}}
process.exit(fail?1:0);
