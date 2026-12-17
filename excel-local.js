// Minimal offline reader for ordinary .xlsx workbooks (first worksheet, cached values).
// No external execution, no XML entity expansion, no formula evaluation.
async function readXlsxLocal(buffer){
 const view=new DataView(buffer),bytes=new Uint8Array(buffer),dec=new TextDecoder();
 const u16=o=>view.getUint16(o,true),u32=o=>view.getUint32(o,true);
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(u32(i)===0x06054b50){end=i;break}}
 if(end<0)throw Error('ملف Excel غير صالح');
 const count=u16(end+10);if(count>3000)throw Error('ملف كبير جداً');
 let p=u32(end+16),total=0;const items=new Map();
 for(let i=0;i<count;i++){if(u32(p)!==0x02014b50)throw Error('فهرس Excel غير صالح');
  const method=u16(p+10),size=u32(p+20),expanded=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42),name=dec.decode(bytes.slice(p+46,p+46+n));
  total+=expanded;if(total>100*1024*1024||expanded>40*1024*1024)throw Error('حجم ملف Excel بعد فك الضغط كبير جداً');
  items.set(name,{method,size,expanded,off});p+=46+n+extra+comment}
 const xml=async name=>{const item=items.get(name);if(!item)return null;const {method,size,expanded,off}=item;
  if(u32(off)!==0x04034b50)throw Error('سجل Excel غير صالح');
  const start=off+30+u16(off+26)+u16(off+28),data=bytes.slice(start,start+size);
  let raw;if(method===0)raw=data;else if(method===8){const rd=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[];let len=0;while(true){const {value,done}=await rd.read();if(done)break;len+=value.byteLength;if(len>expanded||len>40*1024*1024){await rd.cancel();throw Error('حد فك الضغط')}chunks.push(value)}raw=new Uint8Array(len);let pos=0;for(const c of chunks){raw.set(c,pos);pos+=c.length}}else throw Error('ضغط غير مدعوم');
  const t=dec.decode(raw);if(/<!DOCTYPE|<!ENTITY/i.test(t))throw Error('XML غير مدعوم');
  const doc=new DOMParser().parseFromString(t,'application/xml');if(doc.querySelector('parsererror'))throw Error('XML غير صالح');return doc};
 const tags=(node,name)=>Array.from(node?.getElementsByTagNameNS('*',name)||[]);
 const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels'),sheet=tags(book,'sheet')[0];
 if(!sheet)throw Error('لا توجد ورقة عمل');
 const id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id');
 const rel=tags(rels,'Relationship').find(x=>x.getAttribute('Id')===id);
 const target=rel?.getAttribute('Target')||'worksheets/sheet1.xml';
 const name=target.startsWith('/')?target.slice(1):'xl/'+target;
 if(!name.startsWith('xl/')||name.includes('..')||rel?.getAttribute('TargetMode')==='External')throw Error('مسار ورقة غير صالح');
 const shared=tags(await xml('xl/sharedStrings.xml'),'si').map(si=>tags(si,'t').map(t=>t.textContent).join(''));
 const doc=await xml(name);if(!doc)throw Error('ورقة غير موجودة');const out=[];
 for(const row of tags(doc,'row')){let r=[],idx=Number(row.getAttribute('r')||out.length+1)-1;if(idx<0||idx>100000)throw Error('عدد الصفوف كبير');
  for(const c of tags(row,'c')){const ref=c.getAttribute('r')||'',col=(ref.match(/^[A-Z]+/)||[])[0];let j=col?[...col].reduce((v,k)=>v*26+k.charCodeAt(0)-64,0)-1:r.length;if(j>500)throw Error('عدد الأعمدة كبير');
   const type=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent||'';r[j]=type==='s'?(shared[Number(v)]??''):type==='inlineStr'?tags(c,'t').map(x=>x.textContent).join(''):v}
  out[idx]=Array.from({length:r.length},(_,j)=>r[j]??'')}
 return Array.from({length:out.length},(_,i)=>out[i]||[]);
}
