const escapeHTML=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>String(s||'').replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫]/g,'.').toLowerCase().trim();
const noAl=s=>s.replace(/^ال/,'');
const STREET=new Set(['شارع','ش','طريق','حاره','ميدان','محور','كورنيش','زقاق','عطفه','كوبري','امتداد','ممر']);
const LMW='(?:بجوار|بجانب|امام|خلف|قريب من|بالقرب من|علامه مميزه|علامه|عند|بعد|قبل|اسفل|تحت|مقابل|قدام|جنب|وراء|فوق|ناصيه|قصاد|جوار|ورا|المقابل|اعلي|اعلى|متفرع من|تقاطع)';
const LMR=new RegExp(' '+LMW+' ([^|]+)'),LMG=new RegExp(' '+LMW+' ','g');
const SUB=/ (?:ال)?(?:بوابه|مجاوره|مرحله|منطقه|حي|قطاع|مجموعه|مدينه|حوض|عزبه|نجع|قريه) [^|]+/;
const DET=/ (?:كمبوند|كومبوند|كمباوند|مجمع|مول|برج|ابراج|قريه|مجاوره|مجموعه|مساكن|عمارات|قطعه|بلوك|فيلا|وحده|مشروع|عزبه|نجع|الحي|كفر) [^|]+/;
const STOP=new Set(['رقم','عماره','عقار','مبني','بنايه','برج','بلوك','مجاوره','الدور','دور','طابق','شقه','وحده','بجوار','بجانب','امام','خلف','قريب','بالقرب','علامه','مدينه','منطقه','حي','قسم','محافظه']);
const ORD=['ارضي','اول','اولي','ثاني','تاني','ثالث','تالت','رابع','خامس','سادس','سابع','ثامن','تامن','تاسع','عاشر','حادي','ثاني عشر','ميزانين','بدروم','روف','سطح'];
let rows=[],filter='all';

let ACTIVE_CARRIER='legacy';
let L={areas:{},aliases:{},overrides:{},floors:[],zones:[],carriers:{},gkey:''};
const BADK=new Set(['__proto__','constructor','prototype']);
const str=(v,n=200)=>typeof v==='string'?v.slice(0,n):'';
function clean(x,noOv){const o={areas:{},aliases:{},overrides:{},floors:[],zones:[],carriers:{},gkey:''};if(!x||typeof x!=='object')return o;
 for(const [g,a] of Object.entries(x.areas||{})){if(BADK.has(g)||!Array.isArray(a))continue;o.areas[str(g,60)]=a.map(v=>str(v,80)).filter(Boolean).slice(0,2000)}
 for(const [k,v] of Object.entries(x.aliases||{})){if(BADK.has(k)||typeof v!=='string')continue;o.aliases[str(k,80)]=str(v,80)}
 if(!noOv)for(const [k,v] of Object.entries(x.overrides||{})){if(BADK.has(k)||!v||typeof v!=='object')continue;const e={};for(const f of ['gov','area','street','building','floor','apt','landmark','sugg'])e[f]=str(v[f],300);o.overrides[str(k,300)]=e}
 o.floors=(Array.isArray(x.floors)?x.floors:[]).map(v=>str(v,40)).filter(Boolean).slice(0,200);
 o.zones=(Array.isArray(x.zones)?x.zones:[]).filter(z=>z&&typeof z.n==='string').slice(0,5000).map(z=>({n:str(z.n,100),a:(Array.isArray(z.a)?z.a:[]).map(v=>str(v,100)).filter(Boolean).slice(0,20),wa:(Array.isArray(z.wa)?z.wa:[]).map(v=>str(v,100)).filter(Boolean).slice(0,20),g:str(z.g,60),geo:str(z.geo,60),areas:(Array.isArray(z.areas)?z.areas:[]).map(v=>str(v,100)).filter(Boolean).slice(0,100)}));
 for(const [k,v] of Object.entries(x.carriers||{})){if(!BADK.has(k)&&k!=='legacy'&&/^[\p{L}\p{N} _-]{1,60}$/u.test(k)&&Array.isArray(v))o.carriers[k]=clean({zones:v},true).zones}
 o.gkey=/^[A-Za-z0-9_-]{20,80}$/.test(x.gkey||'')?x.gkey:'';return o}
const csvq=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/.test(u||'')?u:'#';
function mergeL(x,base){if(!x)return;x=clean(x,base);const u=(a,b)=>[...new Set([...(a||[]),...(b||[])])];
 for(const g in (x.areas||{}))L.areas[g]=u(L.areas[g],x.areas[g]);
 L.aliases=base?{...x.aliases,...L.aliases}:{...L.aliases,...x.aliases};
 L.overrides=base?{...x.overrides,...L.overrides}:{...L.overrides,...x.overrides};
 L.floors=u(L.floors,x.floors);{const zk=z=>z.n+'|'+(z.g||'');const m=new Map((L.zones||[]).map(z=>[zk(z),z]));(x.zones||[]).forEach(z=>m.set(zk(z),{...m.get(zk(z)),...z}));L.zones=[...m.values()]}L.carriers={...L.carriers,...x.carriers};if(x.gkey&&!base)L.gkey=x.gkey}
function saveL(){if(!OWNER)return;try{localStorage.setItem('learn',JSON.stringify(L))}catch(e){}}
let PUB=null,OWNER=false;try{OWNER=sessionStorage.getItem('own')==='1'}catch(e){}
function initL(){L={areas:{},aliases:{},overrides:{},floors:[],zones:[],carriers:{},gkey:''};
 if(OWNER){try{const raw=localStorage.getItem('learn');if(raw){L=clean(JSON.parse(raw));return}}catch(e){}}
 if(PUB)mergeL(PUB,true)}
initL();
const canon=x=>{x=x||{};const o=g=>Object.keys(g||{}).sort().map(k=>[k,g[k]]);return JSON.stringify([o(Object.fromEntries(Object.entries(x.areas||{}).map(([g,a])=>[g,[...a].sort()]))),o(x.aliases),[...(x.floors||[])].sort(),JSON.stringify((x.zones||[]).map(z=>[z.n,[...(z.a||[])].sort(),z.g||'']).sort()),JSON.stringify(x.carriers||{})])};
const safeKnowledge=s=>typeof s==='string'&&!/[<>@\r\n]|(?:[٠-٩0-9][ -]?){7,}/.test(s)&&!/(?:^| )(?:(?:شارع|عماره|عقار|شقه|تليفون|هاتف|موبايل|بجوار|امام|منزل) )/.test(norm(s));
const publicL=()=>{
 const zones=zs=>zs.filter(z=>safeKnowledge(z.n)&&safeKnowledge(z.g||'')&&safeKnowledge(z.geo||'')).map(z=>({...z,a:(z.a||[]).filter(safeKnowledge),wa:(z.wa||[]).filter(safeKnowledge),areas:(z.areas||[]).filter(safeKnowledge)}));
 return {areas:Object.fromEntries(Object.entries(L.areas).filter(([g])=>safeKnowledge(g)).map(([g,a])=>[g,a.filter(safeKnowledge)])),aliases:Object.fromEntries(Object.entries(L.aliases).filter(([k,v])=>safeKnowledge(k)&&safeKnowledge(v))),floors:L.floors.filter(safeKnowledge),zones:zones(L.zones),carriers:Object.fromEntries(Object.entries(L.carriers||{}).filter(([k])=>safeKnowledge(k)).map(([k,v])=>[k,zones(v)]))};
};
const dirty=()=>canon(L)!==canon(PUB||{});
const carrierZones=()=>ACTIVE_CARRIER==='legacy'?L.zones:(L.carriers[ACTIVE_CARRIER]||[]);
function setCarrierZones(z){if(ACTIVE_CARRIER==='legacy')L.zones=z;else L.carriers[ACTIVE_CARRIER]=z}
function operationalProvince(area,geo){const rules=(window.CARRIER_PROVINCES||{})[ACTIVE_CARRIER]||[];const specific=carrierZones().filter(z=>canonGov(z.geo)===geo&&[...(z.a||[]),...(z.areas||[])].some(a=>norm(a)===norm(area))).map(z=>canonGov(z.g)).filter(Boolean);const ops=[...new Set(specific)];return ops.length===1?ops[0]:(rules.find(x=>x.geo===geo&&x.areas.some(a=>norm(a)===norm(area)))||{}).operational||geo}
const floorOk=f=>{f=noAl(norm(f));return /^\d+$/.test(f)||ORD.includes(f)||L.floors.includes(f)};
function getAreas(){const a=JSON.parse(JSON.stringify(window.AREAS));for(const g in L.areas)(a[g]=a[g]||[]).push(...L.areas[g]);return a}
let GOV=[],AR=[],ALI=[],AREG={},ZN=[],ZV=[],ARV=[];
function build(){const A=getAreas();GOV=[];AR=[];AREG={};
 for(const g in A){const n=norm(g);GOV.push({g,v:[n,noAl(n)]});
  A[g].forEach(a=>{const n2=norm(a);if(n2!==n)AR.push({a,g,v:[n2]});(AREG[n2]=AREG[n2]||[]);if(!AREG[n2].includes(g))AREG[n2].push(g)})}
 GOV.push({g:'القاهرة',v:['قاهره']});GOV.push({g:'الاسكندرية',v:['اسكندريه','alex']});
 AR.sort((x,y)=>y.v[0].length-x.v[0].length);ARV=AR.map(x=>({a:x.a,v:x.v[0]}));
 ZN=carrierZones().map(z=>({...z,k:zkey(z.n),vs:[...new Set([...(z.a||[]),/[ء-ي]/.test(z.n)?z.n:''].map(norm).filter(x=>x&&x.length>1))],gc:z.g?canonGov(z.g):'',geoC:z.geo?canonGov(z.geo):''}));
 ZN.forEach(z=>{z.wvs=[...new Set((z.wa||[]).map(norm).filter(x=>x&&x.length>1&&!z.vs.includes(x)))]});
 ZV=ZN.flatMap(z=>[...z.vs.map(v=>({z,v,w:0})),...z.wvs.map(v=>({z,v,w:1}))]).sort((a,b)=>b.v.length-a.v.length);
 ALI=Object.entries(Object.assign({},Object.fromEntries(Object.entries(window.ALIASES||{}).map(([v,a])=>[norm(v),a])),L.aliases)).map(([v,a])=>({v,a})).sort((x,y)=>y.v.length-x.v.length);
 const og=Object.keys(A).map(g=>`<option>${escapeHTML(g)}</option>`).join('');$('ag').innerHTML=og;$('f_gov').innerHTML='<option value="">—</option>'+og;
 $('adl').innerHTML=[...new Set(AR.map(x=>x.a))].map(a=>`<option value="${escapeHTML(a)}">`).join('');stats()}
function applyO(r,o){['gov','area','street','building','floor','apt','landmark'].forEach(k=>r[k]=o[k]||'');r.areaGovs=AREG[norm(r.area)]||[];r.unk=!!r.area&&!r.areaGovs.length;r.floorBad=!!r.floor&&!floorOk(r.floor);r.fixed=true;r.fz=null;r.bname='';r.bkw='';r.sugg=o.sugg||''}
function stats(){const n=Object.values(L.areas).reduce((a,b)=>a+b.length,0);if($('gkey')&&document.activeElement!==$('gkey'))$('gkey').value=L.gkey||'';$('lst').textContent=`(مناطق متعلَّمة ${n} · أسماء بديلة ${Object.keys(L.aliases).length} · تصحيحات ${Object.keys(L.overrides).length} · Zones ${carrierZones().length})`+(OWNER&&dirty()?' · ⚠ تغييرات غير منشورة':'');if(OWNER&&typeof renderKB==='function')renderKB()}
const zkey=s=>norm(s).toLowerCase().replace(/[^a-z0-9ا-ي]/g,'');
const ENG={cairo:'القاهرة',giza:'الجيزة',alexandria:'الاسكندرية',qalyubia:'القليوبية',qalyubiyya:'القليوبية',qalubia:'القليوبية',dakahlia:'الدقهلية',daqahlia:'الدقهلية',sharqia:'الشرقية',sharkia:'الشرقية',gharbia:'الغربية',menoufia:'المنوفية',monufia:'المنوفية',beheira:'البحيرة',buhaira:'البحيرة',kafrelsheikh:'كفر الشيخ',damietta:'دمياط',portsaid:'بورسعيد',ismailia:'الاسماعيلية',suez:'السويس',northsinai:'شمال سيناء',southsinai:'جنوب سيناء',fayoum:'الفيوم',faiyum:'الفيوم',benisuef:'بني سويف',minya:'المنيا',menia:'المنيا',asyut:'اسيوط',assiut:'اسيوط',sohag:'سوهاج',qena:'قنا',luxor:'الاقصر',aswan:'اسوان',redsea:'البحر الاحمر',newvalley:'الوادي الجديد',matrouh:'مطروح',matruh:'مطروح',assuit:'اسيوط',asuit:'اسيوط',asiut:'اسيوط',elasyut:'اسيوط',elkalioubia:'القليوبية',kalioubia:'القليوبية',kaliubia:'القليوبية',qalyoubia:'القليوبية',behira:'البحيرة',elbehira:'البحيرة',kafralsheikh:'كفر الشيخ',kafrelshaikh:'كفر الشيخ',menya:'المنيا',elminya:'المنيا',banisuif:'بني سويف',banisuef:'بني سويف',beniswef:'بني سويف',elsharqia:'الشرقية',elgharbia:'الغربية',elmenoufia:'المنوفية',eldakahlia:'الدقهلية',elfayoum:'الفيوم',elgiza:'الجيزة',elisma3ilia:'الاسماعيلية',elsuez:'السويس',elaswan:'اسوان',elmatrouh:'مطروح'};
function canonGov(s){const n=norm(s).replace(/^محافظه /,'');const e=ENG[n.toLowerCase().replace(/[^a-z]/g,'')];if(e)return e;const G=GOV.find(x=>x.v.includes(n)||x.v.includes(noAl(n)));return G?G.g:''}
function sim(a,b){const m=a.length,n=b.length;if(a===b)return 1;if(!m||!n||Math.abs(m-n)>2)return 0;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return 1-p[n]/Math.max(m,n)}
function fuzzyHit(t,C){const tk=t.split(' ').filter(Boolean);let best=null;
 for(let n=1;n<=3;n++)for(let i=0;i+n<=tk.length;i++){const w=tk.slice(i,i+n);if(w.some(x=>x==='|'||/\d/.test(x)||STREET.has(x)||STOP.has(x)))continue;const ph=w.join(' ');if(ph.length<5)continue;
  for(const c of C){const k=sim(ph,c.v);if(k>=0.85&&k<1&&(!best||k>best.k))best={c,ph,k}}}return best}
const FAC=['عماره','عمارات','برج','ابراج','كمبوند','كومبوند','كمباوند','مول','مدرسه','مسجد','جامع','مستشفي','صيدليه','بنك','نادي','محطه','فندق','مطعم','كافيه','سنتر','مجمع','معهد','كنيسه','ماركت','جمعيه','مصنع','حضانه'];
const PRE=new Set([...STREET,...FAC]);
const FACR=/ (?:ال)?(?:سوبرماركت|سوبر ماركت|معهد|مدرسه|مسجد|جامع|مستشفي|صيدليه|بنك|نادي|محطه|مجلس|سنتر|مول|كنيسه|ماركت|محل|مكتب|موقف|مصنع|مخبز|حضانه|جمعيه|كافيه|مطعم|فندق|مصلحه|شركه) [^|]+/;
const SKL={ب:'b',ت:'t',ط:'t',ث:'s',س:'s',ص:'s',ز:'s',ذ:'s',ظ:'s',ج:'g',ح:'h',ه:'h',خ:'x',د:'d',ض:'d',ر:'r',ش:'c',غ:'g',ف:'f',ق:'k',ك:'k',ل:'l',م:'m',ن:'n'};
const LTN={b:'b',p:'b',t:'t',s:'s',z:'s',g:'g',j:'g',h:'h',d:'d',r:'r',f:'f',v:'f',q:'k',k:'k',l:'l',m:'m',n:'n',x:'x',c:'k'};
const ZSTRIP=/\b(?:district|area|city|zone|center|centre|settlement|markaz|qism|kism|first|second|third)\b/g;
function skel(s){return norm(s).replace(/\(.*?\)/g,' ').replace(/[^a-zا-ي ]/g,' ').split(/\s+/).filter(Boolean).map(w=>{
 w=w.replace(/^(ال|el|al)(?=.{3,})/,'').replace(/([a-z])\1+/g,'$1').replace(/sh/g,'ش').replace(/kh/g,'خ').replace(/gh/g,'غ').replace(/th/g,'ث').replace(/ph/g,'ف').replace(/ch/g,'ش').replace(/(h|ه)$/,'');
 return [...w].map(c=>SKL[c]||LTN[c]||'').join('')}).join('')}
function zoneVariants(z){const n=norm(z),par=(n.match(/\(([^)]*)\)/)||[])[1]||'',pre=n.replace(/\(.*?\)/g,' ');
 return [...new Set([pre.replace(ZSTRIP,' ').replace(/\d+/g,' '),par.replace(/\d+/g,' '),pre.replace(/\d+/g,' ')].map(skel).filter(k=>k.length>=3))]}
const ZGEN=new Set(['compound','compounds','residence','residences','new','old','east','west','north','south','extension','park','city','gardens','garden','village','villas','heights','phase','district','area','zone','center','centre','settlement','the']);
const zfam=z=>new Set(norm(z.n).replace(/[()\-,_]/g,' ').replace(/\d+(st|nd|rd|th)?/g,' ').split(/\s+/).map(w=>w.replace(/^(el|al)(?=.{3,})/,'')).filter(w=>w.length>=4&&!ZGEN.has(w)).map(skel).filter(k=>k.length>=2));
const zrelated=(a,b)=>{if(a===b)return true;const A=zfam(a),B=zfam(b);for(const x of A)if(B.has(x))return true;return false};
function zoneTranslit(r,zone){const V=zoneVariants(zone);if(!V.length)return null;
 const tk=r.tx.split(' ').filter(Boolean);const bad=w=>w==='|'||/\d/.test(w)||STOP.has(w)||STREET.has(w)||FAC.includes(w)||['مدينه','مركز','قسم','حي','قريه'].includes(w);let best=null;
 for(let n=1;n<=3;n++)for(let i=0;i+n<=tk.length;i++){const w=tk.slice(i,i+n);if(w.some(bad))continue;const ph=w.join(' '),k=skel(ph);if(k.length<3)continue;
  for(const v of V){const sc=k===v?1:(v.length>=5&&k.length>=5?sim(k,v):0);if(sc>=0.85&&(!best||sc>best.sc||(sc===best.sc&&ph.length>best.phrase.length)))best={phrase:ph,sc}}}
 return best}
const toAr=s=>String(s).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const BK={بيت:'بيت',منزل:'منزل',عشه:'عشة',كشك:'كشك',عماره:'عمارة',بنايه:'بناية',مبني:'مبنى',وحده:'وحدة',قطعه:'قطعة',فيلا:'فيلا',برج:'برج',بلوك:'بلوك',عقار:'عقار'};
const rs=(r,s)=>String(s||'').split(' ').map(w=>(r.map&&r.map[w])||w).join(' ');
function mapOf(raw){const m={};String(raw).split(/[\s،,؛;:()\-\/\\.]+/).forEach(w=>{if(w)m[norm(w)]=w});return m}
function buildCorr(r){if(!r.gov&&!r.area&&!r.street)return '';
 const p=[r.govWrong&&r.areaGovs.length===1?r.areaGovs[0]:r.gov,r.area&&r.area!==r.gov?rs(r,r.area):'',rs(r,r.detail),(r.streetNo?r.streetNo+' ':'')+rs(r,r.street),r.landmark?rs(r,r.landmark):'',r.building?`${BK[r.bkw]||'رقم'} ${r.building}`:'',r.floor?`الدور ${rs(r,r.floor)}`:'',r.apt?`شقة ${r.apt}`:''].filter(Boolean);
 return toAr(p.join(' - '))}
function isLandmarkMention(t,v){
 const p=t.indexOf(' '+v+' ');if(p<0)return false;
 const before=t.slice(0,p).split('|').pop();
 return new RegExp(' '+LMW+'(?: |$)').test(before);
}
function zoneCheck(r,sel){
 const Z=r.zone={sel:String(sel||'').trim(),correct:'',match:'unk',alt:'',conf:'غير مؤكد',gov:'',carrier:ACTIVE_CARRIER};
 const review=msg=>{r.zwarn=1;r.prob.push(msg)};
 const bad=msg=>{Z.match='bad';r.zbad=1;r.prob.push(msg)};
 const op=r.selGovC&&canonGov(r.selGovC)||operationalProvince(r.area,r.gov);
 const compatible=z=>!!z.gc&&(!op||z.gc===op)&&(!z.geoC||!r.gov||z.geoC===r.gov);
 const av=norm(r.area);
 // Only explicitly supplied aliases/covered areas; weak and phonetic matches never grant approval.
 const evidence=z=>!!av&&[...z.vs,...(z.areas||[]).map(norm)].includes(av);
 const candidates=ZN.filter(z=>compatible(z)&&evidence(z));
 if(candidates.length===1)Z.correct=candidates[0].n;
 if(!Z.sel){review('لم يتم اختيار Zone — استكمل نطاق التوصيل');return}
 if(!ZN.length){review('قائمة نطاقات جهة التوصيل غير محمّلة — لا يمكن تأكيد Zone');return}
 const named=ZN.filter(z=>z.k===zkey(Z.sel)||z.vs.some(v=>zkey(v)===zkey(Z.sel)));
 if(!named.length){review('Zone المختارة غير موجودة في قائمة جهة التوصيل');return}
 const possible=named.filter(compatible);
 if(!possible.length){if(op&&named.every(z=>z.gc&&z.gc!==op)||r.gov&&named.every(z=>z.geoC&&z.geoC!==r.gov))bad('Zone تتبع محافظة أخرى وفق القاموس التشغيلي');else review('تبعية Zone غير مؤكدة');return}
 if(possible.length!==1){review('اسم Zone مكرر أو نطاقها غير محسوم');return}
 const sz=possible[0];Z.gov=sz.gc;
 if(evidence(sz)&&candidates.length===1&&!r.fz&&!r.unk&&!r.govInf&&!r.areaFromZone){Z.match='ok';Z.correct=sz.n;Z.conf='مطابقة نصية بقائمة الجهة';return}
 if(candidates.length>1){review('أكثر من نطاق معتمد يغطي المنطقة — حدد الأدق');return}
 if(candidates.length===1&&!evidence(sz)&&sz.vs.length&&!zrelated(sz,candidates[0])){
  bad('Zone المختارة لا تطابق نطاق المنطقة المعتمد');return}
 review('لا توجد علاقة تغطية مؤكدة بين المنطقة وZone المختارة — راجع جهة التوصيل');
}
function gVerdict(res,r){if(!res||!res.length)return {v:'unk',t:'Google لم يجد هذا العنوان — غير متحقق منه (ده مش دليل إنه غلط)'};
 const g=res[0],c=g.address_components||[],get=t=>c.filter(x=>x.types.includes(t)).map(x=>x.long_name);
 const st=canonGov(String(get('administrative_area_level_1')[0]||'').replace(/ ?Governorate| ?محافظة/gi,'').trim()),route=get('route')[0]||'';
 const nm=x=>norm(x).replace(/^(شارع|ش|طريق) /,''),names=c.map(x=>norm(x.long_name));
 const aOk=r.area?names.some(n=>n.length>2&&(n.includes(norm(r.area))||norm(r.area).includes(n))):null;
 const sOk=r.street?!!route&&(nm(route).includes(nm(r.street))||nm(r.street).includes(nm(route))||sim(nm(route),nm(r.street))>=0.8):null;
 const gOk=st&&r.gov?st===r.gov:null,n=[];
 n.push(gOk===null?'المحافظة: لم يحددها Google':gOk?`المحافظة ✔ (${st})`:`المحافظة ✖ Google يضع المكان في ${st} وليس ${r.gov}`);
 if(aOk!==null)n.push(aOk?'المنطقة ✔':'المنطقة ✖ ما ظهرتش في نتيجة Google');
 if(sOk!==null)n.push(sOk?`الشارع ✔ (${route})`:'الشارع ✖ مش ظاهر كشارع في نتيجة Google');
 if(g.partial_match)n.push('تطابق جزئي فقط');
 return {v:gOk===false?'conflict':(gOk&&aOk!==false&&sOk!==false&&!g.partial_match)?'ok':'partial',t:n.join(' · '),url:g.place_id?`https://www.google.com/maps/place/?q=place_id:${g.place_id}`:''}}
function colorize(r){
 r.color=r.status==='ok'?'green':r.status==='review'?'yellow':'red';
 r.state=r.color==='green'?'جاهز نصياً':r.status==='mismatch'?'متناقض':r.status==='incomplete'?'ناقص':'غير مؤكد';
 r.action=r.color==='green'?'إرسال للشحن (جاهزية نصية)':r.status==='mismatch'?'صحح التعارض':r.status==='incomplete'?'استكمل العنوان':'مراجعة يدوية';
}
const has=(t,p)=>t.includes(' '+p+' ');
const cut=(t,p)=>t.split(' '+p+' ').join(' | ');

function parse(raw,sgc){
 let t=' '+norm(raw).replace(/(?:\+?20[ -]?)?0?1[0125](?:[ -]?\d){8}(?!\d)/g,' | ').replace(/\b\d{7,}\b/g,' | ').replace(/\b(?:building|bldg|bld)\b/g,' عماره ').replace(/\bgroup\b/g,' مجموعه ').replace(/\b(?:apartment|apt|flat)\b/g,' شقه ').replace(/\bfloor\b/g,' الدور ').replace(/\b(?:street|st)\b/g,' شارع ').replace(/\bcompound\b/g,' كمبوند ').replace(/\bvilla\b/g,' فيلا ').replace(/\bblock\b/g,' بلوك ').replace(/\bgate\b/g,' بوابه ').replace(/\bdistrict\b/g,' حي ').replace(/حدايق/g,'حدائق').replace(/المغادي/g,'المعادي').replace(/(\d)([ا-ي])/g,'$1 $2').replace(/([ا-ي])(\d)/g,'$1 $2').replace(/\./g,' ').replace(/[،,؛;:()\-\/\\]/g,' | ').replace(/\s+/g,' ')+' ';
 const r={raw,gov:'',area:'',areaGovs:[],street:'',building:'',floor:'',apt:'',landmark:'',miss:[],prob:[],info:[],status:'',tx:t,map:mapOf(raw)};
 // المنطقة (من القاموس)
 const okA=A=>!sgc||(AREG[norm(A.a)]||[]).includes(sgc);
 const pre=v=>[...PRE].some(k=>has(t,k+' '+v))||isLandmarkMention(t,v);
 for(const pass of [1,2]){if(pass===2&&!sgc)break;let best=null;
  for(const X of ALI){if(pass===1&&!okA(X))continue;if(has(t,X.v)&&!pre(X.v)&&(!best||X.v.length>best.p.length))best={a:X.a,p:X.v}}
  for(const A of AR){if(pass===1&&!okA(A))continue;const p=A.v.find(v=>has(t,v)&&!pre(v));if(p&&(!best||p.length>best.p.length))best={a:A.a,p}}
  if(best){r.area=best.a;r.areaGovs=AREG[norm(best.a)]||[];
  const other=AR.find(a=>a.a!==best.a&&!norm(best.a).includes(norm(a.a))&&!norm(a.a).includes(norm(best.a))&&a.v.some(v=>has(t,v)&&!pre(v)&&t.split('|').some(part=>part.trim()===v)));
  if(other)r.areaConflict=other.a;
  t=cut(t,best.p);break}}
 // المحافظة
 {let bi=1e9,bp='',bg='';for(const G of GOV)for(const v of G.v){const k=t.indexOf(' '+v+' ');if(k>=0&&k<bi&&![...PRE].some(w=>t.includes(' '+w+' '+v+' '))&&!isLandmarkMention(t,v)){bi=k;bp=v;bg=G.g}}if(bg){r.gov=bg;r.govMarked=t.includes(' محافظه '+bp+' ');t=cut(t,bp);
 const second=GOV.find(G=>G.g!==bg&&G.v.some(v=>t.split('|').some(part=>part.trim()===v||part.trim()==='محافظه '+v)));
 if(second)r.govConflict=second.g}}
 if(!r.gov){const lw=String(raw).toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean);for(let i=0;i<lw.length&&!r.gov;i++){const g=canonGov(lw[i])||canonGov(lw[i]+' '+(lw[i+1]||''));if(g){r.gov=g;r.govMarked=false}}}
 if(!r.area&&r.gov&&(AREG[norm(r.gov)]||[]).includes(r.gov)){r.area=r.gov;r.areaGovs=[r.gov]}
 if(!r.area){const f=fuzzyHit(t,sgc?ARV.filter(c=>(AREG[norm(c.a)]||[]).includes(sgc)):ARV);if(f){r.area=f.c.a;r.areaGovs=AREG[norm(f.c.a)]||[];r.fz={ph:f.ph,a:f.c.a};t=cut(t,f.ph)}}
 if(!r.area){const m=t.match(/ (?:مدينه|منطقه|حي|قسم) ([^|\d]+?)(?= \||$| (?:شارع|ش|رقم|عماره|دور|الدور|شقه))/);
  if(m){r.area=m[1].trim();r.unk=true;t=t.replace(m[0],' | ')}}
 {const ms=r.area&&!r.unk?t.match(SUB):null;r.sub=ms?ms[0].trim():''}
 t=t.replace(/ (محافظه|مدينه|منطقه|قسم|حي) /g,' | ');
 // الشقة
 let m=t.match(/ شقه (?:رقم )?(\d+)/);if(m){r.apt=m[1];t=t.replace(m[0],' | ')}
 // الدور
 m=t.match(/ (?:الدور|دور|الطابق|طابق) (?:رقم )?([^\s|]+)/);
 if(m){r.floor=m[1];t=t.replace(m[0],' | ');if(!floorOk(m[1]))r.floorBad=true}
 // علامة مميزة
 r.lmN=(t.match(LMG)||[]).length;m=t.match(LMR);
 if(m){let lm=m[1],tail='';const k=lm.search(/(?:^| )(?:عماره|عقار|مبني|بنايه)(?= |$)/);if(k>0){r.referenceAmbiguous=true;}
  r.landmark=lm.trim();t=t.replace(m[0],' | '+tail+' ')}
 // الشارع
 const tk=t.trim().split(' ');let cand='';
 for(let i=0;i<tk.length;i++){if(STREET.has(tk[i])){let j=i+1,n=[];
   while(j<tk.length&&n.length<4&&tk[j]!=='|'&&!/^\d/.test(tk[j])&&!STOP.has(tk[j])&&!['البيت','المنزل','العقار','العماره','بيت','منزل','فيلا','مجموعه','مجاوره','بوابه','مرحله','حي','بلوك'].includes(tk[j])){n.push(tk[j]);j++}
   if(!n.length&&j<tk.length&&/^\d+$/.test(tk[j])){n.push(tk[j]);j++}
   if(n.length){r.street=tk[i]+' '+n.join(' ');
    if(j<tk.length&&/^\d+$/.test(tk[j]))cand=tk[j];
    else if(tk[j]==='|'&&/^\d+$/.test(tk[j+1]||''))cand=tk[j+1];
    else if(i>0&&/^\d+$/.test(tk[i-1]))cand=tk[i-1];
    for(let k=i;k<j;k++)tk[k]='|';break}}}
 const rest=' '+tk.join(' ')+' ';
 m=rest.match(/ (عقار|عماره|مبني|بنايه|برج|فيلا|وحده|قطعه|بلوك|بيت|منزل|عشه|كشك|ع|رقم) (?:رقم )?(\d+[ا-ي]?)/);
 r.building=m?m[2]:cand;r.bkw=m&&m[1]!=='رقم'?m[1]:'';r.buildingSource=m?'explicit':cand?'adjacent':'';if(m&&cand&&cand!==m[2])r.streetNo=cand;
 m=rest.match(DET);r.detail=m?m[0].trim():'';

 if(!r.building){const bn=rest.match(/ (?:ال)?(?:عماره|عمارات|برج|ابراج|مبني|بنايه|فيلا) (?!رقم)[^\s|]+(?: [^\s|]+)?/);if(bn)r.bname=bn[0].trim()}
 let rest2=rest;
 if(!r.landmark){const fm=rest.match(FACR);if(fm){r.landmark=fm[0].trim();r.lmImp=1;r.lmN=Math.max(r.lmN||0,1);rest2=rest.replace(fm[0],' | ')}}
 {const IGN=new Set(['مركز','قسم','مدينه','حي','محافظه','منطقه','العنوان','عنوان','باسم','الاسم','مصر','البلد','جمهوريه','مجموعه','مجاوره','مرحله','بوابه','قطاع','البوابه','المجاوره','المرحله','المجموعه']);
  r.resid=rest2.replace(/[A-Za-z]+/g,' ').split(' ').filter(w=>w&&w!=='|'&&!/\d/.test(w)&&w.length>=3&&!STOP.has(w)&&!FAC.includes(w)&&!STREET.has(w)&&!IGN.has(w)).length}

 return r}

function deliveryEvidence(r){
 const t=norm(r.raw);const lm=norm(r.landmark);const explicit=/^(?:عقار|عماره|مبني|بنايه|برج|فيلا|بيت|منزل|عشه|كشك|ع)$/.test(r.bkw||'');
 const validNum=/^[1-9]\d{0,4}[ا-يa-z]?$/.test(norm(r.building));
 const numbered=validNum&&(r.fixed||explicit);
 const named=!!r.bname&&!/^(?:ال)?(?:عماره|برج|مبني|فيلا|بنايه) (?:كبير|صغير|قديم|جديد|رقم|الشارع|المنطقه)$/.test(norm(r.bname));
 const rural=/(?:^|[ ,،])(?:قريه|عزبه|نجع|كفر) [^،,|]+/.test(t);
 const planned=/(?:كمبوند|كومبوند|كمباوند|مجمع|مجموعه|مجاوره|مرحله|\bgroup\b|\bcompound\b|\bb\d+\b|مدينتي|madinaty|الرحاب)/.test(t);
 const kind=rural?'ريفي':planned?'مدينة جديدة / تجمع سكني':'حضري';
 const generic=/(?:^| )(?:مسجد|جامع|مدرسه|صيدليه|مستشفي|محل|مخبز|طريق|شارع|موقف|محطه|الوحده الصحيه|مدخل|مدرسه ابتدائيه)(?: |$)/;
 const weak=!lm||/^(?:(?:ال)?(?:مسجد|جامع|مدرسه|صيدليه|مستشفي|محل|مخبز|طريق|شارع|موقف|محطه|الوحده الصحيه|مدخل)(?: (?:الرئيسي|الرئيسيه|الكبير|الكبيره|الصغير|الصغيره|القديم|الجديد|الابتدائيه|الاعداديه))?)$/.test(lm);
 const relation=/(?:ال)?(?:بيت|منزل|عماره|عقار|مدخل) (?:ال)?(?:الثاني|ثاني|التاني|تاني|الاول|اول|الثالث|تالت|الملاصق|ملاصق|المقابل|مقابل|امام|بجوار|جنب|فوق|بعد|قبل|ناصيه)/.test(t)||/(?:فوق|اعلي|اسفل|تحت|ملاصق ل) /.test(t);
 const ruralAnchor=rural&&/^الوحده الصحيه$/.test(lm)&&/(?:البيت|المنزل) (?:الثاني|التاني|الاول|الثالث) (?:بعد|قبل)/.test(t);
 const strong=!!lm&&(!weak||ruralAnchor)&&!r.lmImp&&relation&&!r.referenceAmbiguous;
 const precisePlan=/(?:مجموعه|مجاوره|مرحله|\bgroup\b|\bb\d+\b) ?[a-z0-9]*|(?:كمبوند|كومبوند|كمباوند|\bcompound\b) [^،, ]+/.test(t);
 const local=!!r.street||rural||precisePlan||!!(r.sub&&/\d/.test(r.sub));
 const ambiguousNum=validNum&&!numbered;
 const endpoint=numbered||named||strong;
 const quality=numbered?'رقم مبنى صريح':named?'اسم مبنى — يحتاج تأكيد':strong?'علامة مرتبطة بمكان التسليم':lm&&!weak?'علامة مسماة دون تحديد المنزل':lm?'علامة عامة':ambiguousNum?'رقم غير محدد النوع':'غير محدد';
 return {kind,local,endpoint,numbered,named,strong,ambiguousNum,quality,weak}
}
function evalRow(r,needApt,prof,sel,sg){
 prof=prof||'flex';
 const sgc=sg?canonGov(sg):'';r.selGovC=sg?(sgc||sg):'';
 if(sg&&!sgc){r.zwarn=1;r.prob.push('المحافظة التشغيلية المختارة غير معروفة')}
 const unique=r.areaGovs.length===1?r.areaGovs[0]:'';
 const permitted=unique&&sgc&&operationalProvince(r.area,unique)===sgc;
 if(!r.gov&&sgc){r.gov=permitted?unique:sgc;r.govSel=1}
 if(r.gov&&sgc&&r.gov!==sgc&&operationalProvince(r.area,r.gov)!==sgc){r.gbad=1;r.prob.push('المحافظة التشغيلية المختارة لا تطابق العنوان')}
 if(!r.gov&&prof==='flexinf'&&unique){r.gov=unique;r.govInf=true}
 if(!r.gov)r.miss.push('المحافظة');
 if(!r.area)r.miss.push('المنطقة');
 if(sel){const zt=zoneTranslit(r,sel);if(zt)r.zt=zt}
 const mm=!!(r.gov&&r.areaGovs.length&&!r.areaGovs.includes(r.gov));
 if(mm)r.prob.push('المنطقة تتبع '+r.areaGovs.join(' أو ')+' وليس '+r.gov);
 if(r.govConflict){r.gbad=1;r.prob.push('العنوان يذكر محافظتين مختلفتين — راجع المصدر')}
 r.govWrong=!!(mm||r.gbad);
 if(r.areaConflict){r.zwarn=1;r.prob.push('العنوان يذكر منطقتين: '+r.area+' و'+r.areaConflict+' — راجع مكان التسليم')}
 if(r.unk||r.fz||!r.areaGovs.length&&r.area){r.zwarn=1;r.prob.push('المنطقة غير مؤكدة في القاموس — راجعها')}
 if(r.govInf){r.zwarn=1;r.prob.push('المحافظة مستنتجة — تحتاج تأكيد')}
 if(r.floorBad)r.prob.push('الدور غير مفهوم');
 const d=r.delivery=deliveryEvidence(r);
 if(!d.local)r.miss.push('اسم الشارع أو موقع فرعي واضح');
 if(!d.endpoint){if(d.ambiguousNum||r.landmark&&!d.weak){r.zwarn=1;r.prob.push('حدد رقم العقار صراحة أو علاقة المنزل بالعلامة المميزة')}else r.miss.push('رقم البناية أو علامة مميزة')}
 if(d.named&&!d.numbered&&!d.strong){r.zwarn=1;r.prob.push('اسم المبنى وحده يحتاج تأكيد أنه مكان التسليم')}
 if(prof==='strict'){if(!r.street&&!r.miss.includes('اسم الشارع أو موقع فرعي واضح'))r.miss.push('الشارع');if(!d.numbered)r.miss.push('رقم العقار الصريح');if(!r.floor)r.miss.push('الدور')}
 if(needApt&&!r.apt)r.miss.push('رقم الشقة');
 zoneCheck(r,sel);
 r.addressStatus=r.govWrong?'mismatch':r.miss.length?'incomplete':(r.unk||r.fz||r.floorBad||r.govInf||r.areaConflict||!r.areaGovs.length||(!d.numbered&&!d.strong))?'review':'ok';
 r.status=r.govWrong||r.zbad?'mismatch':r.miss.length?'incomplete':(r.zwarn||r.floorBad||r.zone.match!=='ok')?'review':'ok';
 r.corr=buildCorr(r);colorize(r);
 r.message=r.addressStatus==='ok'?'': 'أهلًا بحضرتك، محتاجين نأكد '+(r.miss.join('، ')||(r.govWrong?'المحافظة والمنطقة الصحيحتين':'رقم العقار أو علامة مميزة تحدد المنزل'))+' علشان المندوب يقدر يوصل بسهولة.';
 return r
}
const CE={green:'🟢',yellow:'🟡',red:'🔴'},CA={green:'أخضر',yellow:'أصفر',red:'أحمر'},ZM={ok:'متطابق',bad:'غير متطابق',alt:'بديلة (ليست تطابقاً مباشراً)',unk:'غير مؤكد',na:'غير مطبّق'};
