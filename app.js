const CATS=['جهات','مصالح','كبار','قوي','كارت'],ST=['تمت القراءة','لا يوجد عداد','العداد غير موجود','العداد معطل','توصيل خارج العداد','تعذر الوصول','المكان مغلق','لم يستدل عليه','صاحب العداد غير موجود'];
let M=[],db,cur;const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,w)=>db.transaction(n,w?'readwrite':'readonly').objectStore(n);
const save=m=>{m.t=Date.now();m.dirty=1;return req(store('m',1).put(m))};
const getPhoto=id=>req(store('p').get(id));
const plain=v=>v instanceof Date?v.toISOString().slice(0,10):v&&typeof v=='object'?(v.result??v.text??(v.richText||[]).map(x=>x.text).join('')):v??'';

async function importSheets(sheets){
 const old=new Map(M.map(m=>[m.id,m])),byRow=new Map(M.map(m=>[m.row,m])),out=[],seen={},keys=new Set();
 const tree=sheets.find(s=>s.name=='الترتيب'),byAcc=new Map(M.map(m=>[String(m.d['الحساب']??m.d['حساب / مرجع'])+'|'+m.name,m]));
 if(tree){const h=tree.rows[0],c=n=>h.findIndex(x=>String(x).startsWith(n));
  localStorage.villages=JSON.stringify(tree.rows.slice(1).filter(r=>Number(r[c('الخط')])).map(r=>({line:+r[c('الخط')],o:+r[c('ترتيب')],name:String(r[c('البلد')]).trim(),zone:r[c('المناطق')],km:r[c('بعدها')]??'',qura:r[c('قرى')]??''})))}
 for(const ws of sheets){
  if(tree&&!/^\d+-\d+ /.test(ws.name))continue;
if(ws.name=='الملخص')continue;
  if(ws.name=='خط السير'){const R=[];ws.rows.forEach(row=>{const v=i=>row[i-1];if(Number(v(1)))R.push({date:v(3),day:v(2),o:v(4),unit:v(5),zone:v(7),n:v(8)})});localStorage.route=JSON.stringify(R);continue}const extra=ws.name=='عدادات غير مؤكدة';let h=null;
  ws.rows.forEach(v=>{
   if(String(v[0]).trim()=='م'&&v.includes('رقم العداد')){h=v;return}if(!h||!Number(v[0]))return;
   const g=n=>{const i=h.findIndex(x=>String(x).startsWith(n));return i<0?'':v[i]};
   const d={};h.forEach((k,i)=>{if(k&&k!='م')d[k]=v[i]});
   const key=g('رقم العداد')+'|'+g('الاسم');
   if(extra){if(!v.join(' ').includes('قانوني')||keys.has(key))return}else keys.add(key);
   let id=[g('الفئة'),g('كود المشترك')||g('رقم العداد'),g('الحساب')||g('حساب')||g('مرجع'),g('فرعي'),g('الاسم')].join('-');
   seen[id]=(seen[id]||0)+1;id+='#'+seen[id];
   const row=ws.name+'|'+v[0];let o=old.get(id);
   if(!o){o=byAcc.get(String(g('الحساب'))+'|'+String(g('الاسم')));if(o)id=o.id}
   if(!o){const x=byRow.get(row);if(x&&(x.name==String(g('الاسم'))||x.serial==String(g('رقم العداد')))){o=x;id=x.id}}
   const unit=tree?ws.name.replace(/^\d+-\d+ /,'').trim():ws.name;
   out.push({id,row,d,cat:g('الفئة'),name:String(g('الاسم')),serial:String(g('رقم العداد')),prev:o?.h?.length?o.prev:(g('آخر قراءة')===''?g('الحالية'):g('آخر قراءة')),avg:g('الاستهلاك'),
    h:o?.h,unit:o?.moved?o.unit:unit,moved:o?.moved,r:o?.r||{},t:o?.t||0,dirty:o?.dirty||0});
  });}
 if(!out.length)throw Error('مفيش عدادات في الشيت: اتأكد إنك عملت Import لملف الإكسل');
 const ids=new Set(out.map(m=>m.id));out.push(...M.filter(m=>m.isNew||((done(m)||m.h)&&!ids.has(m.id))));
 const tx=db.transaction('m','readwrite'),s=tx.objectStore('m');s.clear();out.forEach(m=>s.put(m));
 await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no});M=out;
}
const norm=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064B-\u0652ـ]/g,'').toLowerCase().trim();
function lev(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(a[i-1]==b[j-1]?0:1));p=c}return p[b.length]}
const grams=s=>{const t=s.replace(/\s+/g,'');return new Set([...t].slice(1).map((c,i)=>t[i]+c))};
function score(m,q){const num=/^\d+$/.test(q);
 if(num)return Math.max(0,...[m.serial,m.r.serial,m.d['كود المشترك'],m.r.code].map(norm).filter(Boolean).map(x=>x==q?100:q.length>=3&&x.includes(q)?85:q.length>=4?Math.round(100*(1-lev(q,x)/Math.max(q.length,x.length))):0));
 const n=norm(m.name);if(n==q)return 100;if(q.split(/\s+/).every(w=>n.includes(w)))return 90;
 const a=grams(q),b=grams(n);return Math.round(180*[...a].filter(g=>b.has(g)).length/(a.size+b.size||1))}
let pre='';
const btn=(m,extra='')=>`<button style="width:100%;margin-bottom:6px" class="tile meter ${done(m)?'done':''}" onclick="location.hash='m/${encodeURIComponent(m.id).replace(/'/g,'%27')}'">${esc(m.name)}<small>${esc(m.serial)} | منطقة ${esc(m.d['منطقة'])} يومية ${esc(m.d['يومية'])}${qura(m)?' | قري '+qura(m):''} | ${esc(m.d['البلد'])}${done(m)?' | '+m.r.status:''}${lastAt(m)?' | آخر مرور '+day(lastAt(m)):''}${tips(m).length?' ⚠':''}${committee(m)=='نعم'?' | 🚨 لجنة':''}${inScope(m)?'':' | مرحلة تانية'}${extra}</small></button>`;
function find(unit,raw){const q=norm(raw),box=$('#found');if(q.length<2){box.innerHTML='';return}
 const hits=M.map(m=>({m,s:score(m,q)})).filter(x=>x.s>=60).sort((a,b)=>b.s-a.s||(b.m.unit==unit)-(a.m.unit==unit));
 const part=(t,l)=>l.length?`<h3>${t}</h3>`+l.slice(0,8).map(x=>btn(x.m,` | ${x.m.unit} | ${x.m.cat} | ${x.s==100?'مطابق':'تشابه '+x.s+'%'}`)).join(''):'';
 const exact=hits.some(x=>x.s==100);
 box.innerHTML=(exact?'':`<p class="tips">${hits.length?'مش متسجل بالظبط، دي أقرب النتائج. راجعها قبل ما تضيف.':'مش متسجل عندك في أي وحدة محلية.'}</p>`)+part('في '+unit,hits.filter(x=>x.m.unit==unit))+part('في بلاد تانية',hits.filter(x=>x.m.unit!=unit))+(exact?'':'<button class="p" id="addq">➕ أضف عداد جديد</button>');
 if(!exact)$('#addq').onclick=()=>{pre=raw.trim();location.hash='n/'+encodeURIComponent(unit)}}
const day=t=>new Date(t).toLocaleDateString('ar-EG');
const lastAt=m=>done(m)?m.r.at:m.h?.at(-1)?.at;
// مقارنة الفترات: الأيام ومتوسط الاستهلاك اليومي
function periods(m){const all=[...(m.h||[]),...(done(m)?[{...m.r,cons:judge(m).c}]:[])];
 return all.map((x,i)=>{const days=i?Math.max(1,Math.round((x.at-all[i-1].at)/864e5)):'';return{...x,days,daily:days&&x.cons!=null?+(x.cons/days).toFixed(2):''}})}
function history(m){const p=periods(m);if(!p.length)return'';const [a,b]=[p.at(-2),p.at(-1)];
 const cmp=a&&a.daily!==''&&b.daily!==''?`<p class="res">المتوسط اليومي: ${b.daily} مقابل ${a.daily} الفترة اللي قبلها${a.daily>0?' ('+Math.round((b.daily-a.daily)*100/a.daily)+'%)':''}</p>`:'';
 return`<h3>سجل المرورات</h3><div style="overflow-x:auto"><table border="1" cellpadding="5" style="border-collapse:collapse;width:100%"><tr><th>التاريخ<th>القراءة<th>الاستهلاك<th>الأيام<th>يومي<th>الحالة</tr>${p.map(x=>`<tr><td>${day(x.at)}<td>${esc(x.reading)}<td>${x.cons??''}<td>${x.days}<td>${x.daily}<td>${esc(x.status)}</tr>`).join('')}</table></div>${cmp}`}
// أرشفة المرور الحالي وبدء مرور جديد
async function newVisit(m){if(!confirm('هيتحفظ المرور الحالي في السجل وتبدأ مرور جديد. تكمل؟'))return;
 const r=m.r,ph=await getPhoto(m.id);(m.h=m.h||[]).push({at:r.at,reading:r.reading??'',cons:judge(m).c,status:r.status,url:r.url});
 if(ph){await req(store('p',1).put(ph,m.id+'@'+r.at));await req(store('p',1).delete(m.id))}
 if(r.reading!=null&&r.reading!=='')m.prev=+r.reading;
 m.r={conv:r.conv,sim:r.sim,cardBal:r.cardBal,cardNo:r.cardNo,cardCode:r.cardCode,spare:r.spare,spareNo:r.spareNo,dup:r.dup,fix:r.fix,solved:r.solved,serial:r.serial,code:r.code,k:r.k,note:r.note,lat:r.lat,lng:r.lng,acc:r.acc};await save(m);meter(m)}
const clean=x=>String(x??'').replace(/•\s*/g,'').trim();
function fileNotes(m){const d=m.d,t=[];
 if(d['الحالة']&&d['الحالة']!='سليم')t.push('حالة السجل: '+d['الحالة']);
 if(d['المشكلة / الشك'])t.push(clean(d['المشكلة / الشك']));
 if(d['قبل التعديل']||d['بعد التعديل'])t.push('اتعدل في الكشف من: '+clean(d['قبل التعديل'])+'\nإلى: '+clean(d['بعد التعديل'])+(d['بناءً على إيه']?'\nبناءً على: '+clean(d['بناءً على إيه']):''));
 if(d['ملاحظة'])t.push('ملاحظة: '+clean(d['ملاحظة']));
 if(d['ملحوظات'])t.push('ملحوظة: '+clean(d['ملحوظات']));
 const s=sameSerial(m),n=sameName(m);
 if(s.length)t.push('رقم العداد مكرر مع: '+where(s));
 if(n.length)t.push('نفس الاسم له عداد تاني: '+where(n));
 return t}
function tips(m){const t=fileNotes(m),d=m.d;
 if(!isCard(m)&&m.avg===0)t.push('استهلاك آخر مرة صفر: تأكد إن العداد شغال ومفيش توصيل خارجه.');
 if(d['أشهر لم يشحن']>24)t.push('كارت مشحنش من '+d['أشهر لم يشحن']+' شهر: راجع التوصيل.');
 return t}
function judge(m){const r=m.r;if(isCard(m)||r.reading===''||r.reading==null)return{};
 if(m.prev==='')return{v:'لا توجد قراءة سابقة'};
 const diff=r.reading-m.prev,c=diff*(Number(r.k)||1),a=Number(m.avg);
 const v=diff<0?'غير مقبولة: أقل من السابقة':c==0?'ثابتة: راجع العداد':!a?'لا يوجد متوسط للمقارنة: راجع':c>=a*.5&&c<=a*1.5?'مقبولة: قريبة من المتوسط':'بعيدة عن المتوسط: راجع';
 return{diff,c,v}}
const match=m=>!m.r.serial?'':m.r.serial.trim()==m.serial?'مطابق':'غير مطابق';
const done=m=>!!m.r.status;
const isCard=m=>m.cat=='كارت'||!!m.card,inCat=(m,c)=>c=='كارت'?isCard(m):m.cat==c;
const inScope=m=>localStorage.all=='1'||m.isNew||done(m)||(m.avg!==''&&m.avg!=null&&+m.avg>=0&&+m.avg<1000);
const nm=m=>String(m.name).replace(/\s+/g,' ').trim();
const sameSerial=m=>{const s=String(m.r.serial||m.serial);return +s>999?M.filter(x=>x.id!=m.id&&String(x.r.serial||x.serial)==s):[]};
const sameName=m=>nm(m)&&nm(m)!='None'?M.filter(x=>x.id!=m.id&&nm(x)==nm(m)):[];
const where=a=>a.slice(0,4).map(x=>x.unit+' (رقم '+x.serial+')').join('، ');
const CM=['لم يستدل عليه','لا يوجد عداد','العداد غير موجود','صاحب العداد غير موجود'];
const reasons=m=>CM.includes(m.r.status)?[m.r.status]:[];
const committee=m=>m.r.committee||(reasons(m).length?'نعم':'لا');
const prog=a=>{a=a.filter(inScope);const n=a.filter(done).length;return{n,all:a.length,p:a.length?Math.floor(n*100/a.length):0}};
const tile=(href,label,a)=>{const p=prog(a);return`<button class="tile ${p.all&&p.n==p.all?'done':p.n?'part':''}" onclick="location.hash='${href}'">${label}<small>${p.n} من ${p.all} (${p.p}%)</small><div class="bar"><i style="width:${p.p}%"></i></div></button>`};
function header(t){$('#title').textContent=t;const p=prog(M),today=M.filter(m=>m.r.at&&new Date(m.r.at).toDateString()==new Date().toDateString()).length,goal=+localStorage.goal||30;
 $('#bar').style.width=p.p+'%';$('#stat').textContent=`خلصت ${p.n} وباقي ${p.all-p.n} | هدف النهارده ${today}/${goal}${today>=goal?' 🏆 حققت الهدف':''} | ${navigator.onLine?'متصل':'بدون نت'}${M.some(m=>m.dirty)?' | ⏳ لسه متبعتش: '+M.filter(m=>m.dirty).length:' | ✅ كله اتبعت'}${String(localStorage.last).startsWith('فشل')?' | ❌ '+localStorage.last:''}`}

function render(){const [pg,a,b]=location.hash.slice(1).split('/').map(decodeURIComponent),v=$('#v');scrollTo(0,0);
 if(!M.length)return login();if(pg=='imp')return importPage();if(pg=='set')return settings();
 if(pg=='m'){cur=M.find(m=>m.id==a);if(cur)return meter(cur)}
 if(pg=='n')return addForm(a);
 if(pg=='u'){const all=M.filter(m=>m.unit==a);header(a);
  if(!b){v.innerHTML='<div class="grid">'+CATS.map(c=>tile(`u/${encodeURIComponent(a)}/${c}`,c,all.filter(m=>inCat(m,c)))).join('')+'</div><input id="s" placeholder="🔍 ابحث برقم الشاسيه أو كود المشترك أو الاسم"><div id="found"></div><p><button class="p" id="add">➕ إضافة عداد جديد</button></p>';$('#add').onclick=()=>{pre='';location.hash='n/'+encodeURIComponent(a)};$('#s').oninput=e=>{sessionStorage.q=e.target.value;find(a,e.target.value)};$('#s').value=sessionStorage.q||'';find(a,$('#s').value);return}
  header(a+' - '+b);const list=all.filter(m=>inCat(m,b)&&inScope(m));
  v.innerHTML='<input id="q" placeholder="ابحث بالاسم أو رقم العداد أو العنوان"><label><input type="checkbox" id="w" style="width:auto"> اللي عليهم ملاحظات بس</label><div id="l"></div>';
  const draw=()=>{const q=$('#q').value;$('#l').innerHTML=list.filter(m=>(m.name+m.serial+m.d['العنوان']+m.d['العنوان (قراءة آلية)']).includes(q)&&(!$('#w').checked||tips(m).length)).sort((x,y)=>done(x)-done(y)).map(m=>btn(m)).join('')||'لا توجد عدادات'};
  $('#q').oninput=$('#w').onchange=draw;return draw()}
 const V=villages(),lines=[...new Set(V.map(x=>x.line))];
 if(pg=='l'){header('خط '+a);v.innerHTML='<div class="grid">'+V.filter(x=>x.line==a).sort((x,y)=>x.o-y.o).map(vTile).join('')+'</div>';return}
 header('خطوط السنبلاوين');
 v.innerHTML=`<p><button class="p" onclick="location.hash='imp'">📥 شغل الفنيين من الواتس</button></p><p class="res">🚨 محتاج لجنة: ${M.filter(m=>committee(m)=='نعم').length}</p>`+nextBox()+'<div class="grid">'+lines.map(n=>tile('l/'+n,'خط '+n,M.filter(m=>V.some(x=>x.line==n&&x.name==m.unit)))).join('')+'</div><details><summary>خريطة المركز</summary><img src="map.png" style="width:100%" alt="خريطة المركز"></details>'}

function addForm(unit){header('عداد جديد - '+unit);
 const f=(id,l,num)=>`<label>${l}<input id="${id}" ${num?'type="number" step="any" inputmode="decimal"':''}></label>`;
 $('#v').innerHTML=`<label>الفئة<select id="cat"><option value="">اختار</option>${CATS.filter(c=>c!='كارت').map(c=>`<option>${c}</option>`).join('')}<option value="كارت">كارت فقط (من غير فئة)</option></select></label>
 <label><input type="checkbox" id="card" style="width:auto"> العداد ده كارت</label><br>
 ${f('name','اسم المشترك')}${f('adr','العنوان')}${f('serial','رقم العداد / الشاسيه')}${f('code','كود المشترك')}${f('k','ثابت القياس (لو ليه)',1)}${f('prev','آخر قراءة معروفة (لو فيه)',1)}${f('act','النشاط')}
 <button class="p" id="ok">حفظ وفتح العداد</button>`;
 if(pre)$(/^[\d٠-٩]+$/.test(pre)?'#serial':'#name').value=pre;pre='';
 $('#ok').onclick=async()=>{const g=i=>$('#'+i).value.trim(),cat=g('cat'),serial=g('serial');
  if(!cat||!g('name'))return alert('اختار الفئة واكتب الاسم');
  const same=serial&&M.find(m=>m.serial==serial||m.r.serial==serial);
  if(same&&!confirm('الرقم ده مسجل باسم '+same.name+' في '+same.unit+'. تضيفه برضه؟'))return;
  $('#ok').disabled=true;
  const m={id:'new-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),isNew:1,unit,cat,card:$('#card').checked,name:g('name'),serial,prev:g('prev')===''?'':+g('prev'),avg:'',
   d:{'العنوان':g('adr'),'كود المشترك':g('code'),'ثابت القياس':g('k'),'النشاط':g('act')},r:{k:g('k')}};
  await save(m);M.push(m);location.replace('#m/'+encodeURIComponent(m.id))}}

const Q1=[4,6,11,12,13,14,15,16,32,34],Q2=[10,17,18,21,22,23,27,28,29,30,31,33];
const qura=m=>Q1.includes(+m.d['منطقة'])?'١':Q2.includes(+m.d['منطقة'])?'٢':'';
const quraOf=a=>['١','٢'].map(q=>[q,a.filter(m=>qura(m)==q).length]).filter(x=>x[1]).map(x=>'قري '+x[0]+': '+x[1]).join('، ');
const villages=()=>JSON.parse(localStorage.villages||'[]');
const units=()=>villages().map(x=>x.name);
const vTile=x=>tile('u/'+encodeURIComponent(x.name),x.o+'. '+x.name+'<small>منطقة '+esc(x.zone)+' | '+quraOf(M.filter(m=>m.unit==x.name))+'</small>',M.filter(m=>m.unit==x.name));
function nextBox(){const V=villages().sort((a,b)=>a.line-b.line||a.o-b.o),last=M.filter(m=>m.r.at).sort((a,b)=>b.r.at-a.r.at).slice(0,3);
 const line=V.find(x=>x.name==last[0]?.unit)?.line||1,open=x=>M.some(m=>m.unit==x.name&&inScope(m)&&!done(m)),next=V.find(x=>x.line==line&&open(x))||V.find(open);
 return(next?'<h3>عليك دلوقتي: خط '+next.line+'</h3><div class="grid">'+vTile(next)+'</div>':'')+(last.length?'<h3>آخر عدادات كنت عندها</h3>'+last.map(m=>btn(m,' | '+m.unit)).join(''):'')}

const PH={'':'رابط الصورة',':card':'رابط صورة العداد الجديد',':spare':'رابط صورة الاحتياطي'};
const pending=m=>Object.keys(PH).find(x=>m.r['newPhoto'+x]);
// استدعاء بيانات عداد متسجل برقم الشاسيه
function lookup(m,v){const q=norm(v);return q.length<4?null:M.find(x=>x.id!=m.id&&[x.serial,x.r.serial].some(s=>norm(s)==q))}
const info=x=>[x.name,x.unit,x.cat,'رقم '+x.serial,x.d['كود المشترك']?'كود '+x.d['كود المشترك']:'',x.prev!==''?'آخر قراءة '+x.prev:''].filter(Boolean).join(' | ');
function showFound(m){for(const k of ['spareNo','cardNo']){const box=$('#f_'+k);if(!box)continue;const x=m.r[k]&&lookup(m,m.r[k]);
 box.innerHTML=x?`<p class="tips">✅ متسجل عندك: ${esc(info(x))}</p>`:m.r[k]?'<p>الرقم ده مش متسجل في الشيت.</p>':'';
 if(x){const b=document.createElement('button');b.textContent='افتح العداد ده';b.onclick=()=>location.hash='m/'+encodeURIComponent(x.id);box.append(b)}}}
const missing=(m,pc,ps)=>{const r=m.r;
 if(r.conv&&!(r.cardNo||r.conv=='كبار'))return'رقم العداد الجديد';
 if(r.conv=='كبار'&&!(r.cardCode&&r.cardBal))return'كود وقراءة العداد الجديد';
 if(r.conv=='smart'&&!r.sim)return'رقم الشريحة';
 if(r.conv&&!pc)return'صورة العداد الجديد';
 if(r.spare&&!r.spareNo)return'رقم العداد التاني';
 if(r.spare&&!ps&&!lookup(m,r.spareNo))return'صورة العداد التاني';
 return''};
async function shrink(f){const im=await createImageBitmap(f),s=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.65)}
async function meter(m){if(m.r.toCard&&!m.r.conv)m.r.conv='كارت';const pc=await getPhoto(m.id+':card'),ps=await getPhoto(m.id+':spare');header(m.name);const r=m.r,v=$('#v'),photo=await getPhoto(m.id),card=isCard(m);
 const inp=(k,l,type='text')=>`<label>${l}<input data-k="${k}" type="${type}" ${type=='number'?'inputmode="decimal" step="any"':''} value="${esc(r[k])}"></label>`;
 v.innerHTML=(tips(m).length?`<div class="tips"><b>⚠ خد بالك</b>${tips(m).map(x=>`<p style="white-space:pre-line">${esc(x)}</p>`).join('')}</div>
 <label>الملاحظة بعد تعديلك<textarea rows="4" data-k="fix">${esc(r.fix??fileNotes(m).join('\n'))}</textarea></label>
 <label>نتيجة الملاحظة<select data-k="solved">${['','اتحلت','لسه محتاجة مراجعة','الملاحظة غلط'].map(s=>`<option value="${s}" ${r.solved==s?'selected':''}>${s||'لسه ما اتحددتش'}</option>`).join('')}</select></label>`:'')+
 `<p class="res">منطقة ${esc(m.d['منطقة'])} | يومية ${esc(m.d['يومية'])} | ${qura(m)?'قري '+qura(m):'قري غير محدد'}</p>`+history(m)+(done(m)?'<button id="nv">🔁 بدء مرور جديد</button>':'')+
 `<details><summary>بيانات العداد من الملف</summary>${Object.entries(m.d).map(([k,x])=>`<div>${esc(k)}: <b>${esc(x)}</b></div>`).join('')}</details>
 <p>1. صورة العداد</p><input type="file" accept="image/*" capture="environment" id="cam">${photo?`<img class="ph" src="${photo}">`:''}
 ${inp('serial','2. رقم الشاسيه على الطبيعة (المسجل: '+esc(m.serial||'لا يوجد')+')')}<div class="res" id="sm"></div>
 ${inp('reading',card?'3. القراءة أو الرصيد الظاهر':'3. القراءة الحالية (السابقة: '+esc(m.prev)+'، الاستهلاك: '+esc(m.avg)+')','number')}
 ${inp('code','كود المشترك الصحيح، لو غلط أو ناقص (المسجل: '+esc(m.d['كود المشترك']||'لا يوجد')+')')}
 ${inp('k','ثابت القياس، لو ليه ثابت (المسجل: '+esc(m.d['ثابت القياس']||'لا يوجد')+')','number')}<div class="res" id="rd"></div>
 <label>4. الحالة<select data-k="status"><option value="">لسه ما اتحددتش</option>${ST.map(s=>`<option ${r.status==s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>العداد اتحول؟<select data-k="conv">${[['','لأ'],['كارت','اتحول لكارت'],['كبار','من قوي / جهات لكبار'],['smart','اتحول Smart']].map(([k,t])=>`<option value="${k}" ${(r.conv||'')==k?'selected':''}>${t}</option>`).join('')}</select></label>
 ${r.conv?inp('cardNo','رقم العداد الجديد')+(r.conv=='smart'?inp('sim','رقم الشريحة'):inp('cardCode',r.conv=='كارت'?'كود المشترك / رقم الكارت':'كود العداد الجديد')+inp('cardBal',r.conv=='كارت'?'الرصيد الظاهر':'قراءة العداد الجديد','number'))+`<div id="f_cardNo"></div><p>صورة العداد الجديد</p><input type="file" accept="image/*" capture="environment" data-ph=":card">${pc?`<img class="ph" src="${pc}">`:''}`:''}
 <label><input type="checkbox" data-k="spare" style="width:auto" ${r.spare?'checked':''}> في المكان عداد احتياطي (عدادين)</label><br>
 ${r.spare?inp('spareNo','رقم العداد التاني')+'<div id="f_spareNo"></div>'+inp('spareRead','قراءة العداد التاني','number')+`<p>صورة العداد التاني</p><input type="file" accept="image/*" capture="environment" data-ph=":spare">${ps?`<img class="ph" src="${ps}">`:''}`:''}
 <label>التكرار<select data-k="dup">${['','مش مكرر','عداد مكرر','مواطن له عدادين'].map(s=>`<option value="${s}" ${r.dup==s?'selected':''}>${s||'لسه ما اتحددش'}</option>`).join('')}</select></label>
 <label>محتاج لجنة؟<select data-k="committee">${['','نعم','لا'].map(s=>`<option value="${s}" ${(r.committee||'')==s?'selected':''}>${s||'تلقائي'}</option>`).join('')}</select></label><div class="res" id="cm"></div>
 <label>ملاحظاتي<textarea data-k="note">${esc(r.note)}</textarea></label>
 <button class="p" id="gps">حدد موقعي</button><div id="loc"></div>
 <label>نقل لبلد تانية<select id="mv">${[...new Set([m.unit,...units()])].map(u=>`<option ${u==m.unit?'selected':''}>${u}</option>`).join('')}</select></label>`;
 if($('#nv'))$('#nv').onclick=()=>newVisit(m);
 showFound(m);
 const show=()=>{const j=judge(m);$('#sm').textContent=match(m);$('#cm').textContent=committee(m)=='نعم'?'🚨 محتاج لجنة '+reasons(m).join('، '):'مش محتاج لجنة';$('#rd').textContent=j.v?(j.diff!=null?`الفرق ${j.diff} | الاستهلاك ${j.c} | `:'')+j.v:''};show();
 const loc=()=>{if(r.lat)$('#loc').innerHTML=`<p>${r.lat}, ${r.lng} (دقة ${r.acc} م)</p>`+(navigator.onLine?`<iframe src="https://www.openstreetmap.org/export/embed.html?bbox=${r.lng-.003},${r.lat-.002},${+r.lng+.003},${+r.lat+.002}&marker=${r.lat},${r.lng}"></iframe>`:'<p>الإحداثيات اتحفظت، والمعاينة على الخريطة تظهر مع النت.</p>')};loc();
 v.querySelectorAll('[data-k]').forEach(e=>e.oninput=()=>{const k=e.dataset.k;
  if(e.type=='checkbox'){r[k]=e.checked?'1':'';r.at=Date.now();save(m).then(()=>meter(m));return}
  if(k=='conv'){r.conv=e.value;r.toCard='';r.at=Date.now();save(m).then(()=>meter(m));return}
  if(k=='status'&&e.value){const x=missing(m,pc,ps);if(x){alert('كمّل '+x+' الأول');e.value=r.status||'';return}}
  if(k=='status'&&e.value==ST[0]&&!r.conv){getPhoto(m.id).then(p=>{if(!p){alert('صوّر العداد الأول');e.value=r.status||''}else if(r.reading==null||r.reading===''){alert('أدخل القراءة الأول');e.value=r.status||''}else set()})}else set();
  function set(){r[k]=e.value;r.at=Date.now();save(m);show();showFound(m);header(m.name)}});
 v.querySelectorAll('#cam,[data-ph]').forEach(inpt=>inpt.onchange=async e=>{const f=e.target.files[0],x=inpt.dataset.ph||'';if(!f)return;const im=await createImageBitmap(f),s=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  await req(store('p',1).put(c.toDataURL('image/jpeg',.65),m.id+x));r['newPhoto'+x]=1;await save(m);meter(m)});
 $('#gps').onclick=()=>{$('#loc').textContent='جاري تحديد الموقع…';navigator.geolocation.getCurrentPosition(p=>{r.lat=p.coords.latitude.toFixed(6);r.lng=p.coords.longitude.toFixed(6);r.acc=Math.round(p.coords.accuracy);save(m);loc()},()=>$('#loc').textContent='تعذر تحديد الموقع: شغّل الـ GPS واسمح للتطبيق.',{enableHighAccuracy:true,timeout:30000})};
 $('#mv').onchange=e=>{m.unit=e.target.value;m.moved=1;save(m)}}

const changed=(before,now)=>{const n=String(now??'').trim();return n&&n!==String(before??'').trim()?n:''};
const row=m=>{const r=m.r,j=judge(m),code=m.d['كود المشترك']??'',k0=m.d['ثابت القياس']??'',p=periods(m),before=m.h?.at(-1),s1=changed(m.serial,r.serial),c1=changed(code,r.code),k1=changed(k0,r.k);return{'المعرف':m.id,...Object.fromEntries(Object.entries(m.d).map(([k,x])=>['الملف: '+k,x])),'البلد':m.unit,'كود المنطقة':m.d['منطقة']??'','اليومية':m.d['يومية']??'','قري':qura(m),'الفئة':m.cat,'الاسم':m.name,'العنوان':m.d['العنوان']??m.d['العنوان (قراءة آلية)']??'','رقم العداد المسجل':m.serial,'رقم العداد بعد التعديل':s1,'كود المشترك قبل التعديل':code,'كود المشترك بعد التعديل':c1,'ثابت القياس قبل التعديل':k0,'ثابت القياس بعد التعديل':k1,'اللي اتعدل':[s1&&'رقم العداد',c1&&'كود المشترك',k1&&'ثابت القياس'].filter(Boolean).join('، '),'عداد جديد':m.isNew?'نعم':'','كارت':isCard(m)?'نعم':'لا','تم المرور':done(m)?'نعم':'لا','الحالة':r.status||'','تاريخ المرور':r.at?new Date(r.at).toLocaleString('ar-EG'):'','رقم العداد على الطبيعة':r.serial||'','المطابقة':match(m),'القراءة السابقة':m.prev,'القراءة الحالية':r.reading??'','ثابت القياس':r.k||'','الفرق':j.diff??'','الاستهلاك':j.c??'','متوسط الاستهلاك':m.avg,'التقييم':j.v||'','ملاحظات':r.note||'','الفني':r.tech||'','رقم العداد الفعلي':r.serial||'','القراءة الفعلية':r.reading??'','الملاحظة بعد التعديل':r.fix??'','نتيجة الملاحظة':r.solved||'','الموقع':r.lat?r.lat+','+r.lng:'','X':r.lng||'','Y':r.lat||'','رابط الصورة':r.url||'','المرحلة':inScope(m)?'الحالية':'مؤجل','محتاج لجنة':committee(m),'سبب اللجنة':reasons(m).join('، '),'نوع التحويل':r.conv||'','رقم العداد الجديد':r.cardNo||'','كود العداد الجديد':r.cardCode||'','قراءة أو رصيد العداد الجديد':r.cardBal||'','رقم الشريحة':r.sim||'','رابط صورة العداد الجديد':r['url:card']||'','عداد احتياطي':r.spare?'نعم':'','رقم العداد التاني':r.spareNo||'','بيانات العداد التاني من الشيت':r.spareNo&&lookup(m,r.spareNo)?info(lookup(m,r.spareNo)):'','قراءة العداد التاني':r.spareRead||'','رابط صورة الاحتياطي':r['url:spare']||'','التكرار':r.dup||'','نفس رقم العداد':where(sameSerial(m)),'نفس الاسم':where(sameName(m)),'تاريخ آخر مرور':lastAt(m)?day(lastAt(m)):'','تاريخ المرور السابق':before?day(before.at):'','قراءة المرور السابق':before?.reading??'','استهلاك المرور السابق':before?.cons??'','أيام الفترة':done(m)?p.at(-1).days:'','المتوسط اليومي':done(m)?p.at(-1).daily:'','سجل المرورات':p.map(x=>day(x.at)+': '+x.reading+' ('+x.status+')').join(' | ')}};
async function exportXlsx(){const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('المرور',{views:[{rightToLeft:true,state:'frozen',ySplit:1}]});
 const H=Object.keys(row(M[0]));ws.columns=[...H,'الصورة','صورة العداد الجديد','صورة الاحتياطي'].map(h=>({header:h,width:h=='المعرف'?8:18}));ws.getRow(1).font={bold:true};
 for(const m of M){const x=ws.addRow(Object.values(row(m)));let i=0;for(const s of Object.keys(PH)){const p=await getPhoto(m.id+s);if(p){x.height=90;ws.addImage(wb.addImage({base64:p,extension:'jpeg'}),{tl:{col:H.length+i,row:x.number-1},ext:{width:120,height:115}})}i++}}
 const rp=wb.addWorksheet('تقرير المرور',{views:[{rightToLeft:true}]}),K=['الاسم','البلد','رقم العداد المسجل','متوسط الاستهلاك','الحالة','القراءة الحالية','محتاج لجنة','الفني','ملاحظات','تاريخ المرور'];
 rp.columns=K.map(k=>({header:k,width:k=='ملاحظات'?45:18}));rp.getRow(1).font={bold:true};M.filter(done).forEach(m=>{const x=row(m);rp.addRow(K.map(k=>x[k]))});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download='مرور_السنبلاوين_'+new Date().toISOString().slice(0,10)+'.xlsx';a.click()}

let busy=false;
async function sync(){const url=SCRIPT_URL,key=localStorage.key;if(!url||busy||!navigator.onLine)return;busy=true;
 const post=async b=>{const j=await(await fetch(url,{method:'POST',body:JSON.stringify({key,...b})})).json();if(j.error)throw Error(j.error);return j};
 try{let q;while((q=M.filter(m=>m.dirty).slice(0,40)).length){
   const one=q.find(m=>pending(m)!==undefined);if(one)q=[one];const x=one?pending(one):'';
   const times=q.map(m=>m.t),res=await post({rows:q.map(row),times,photo:one?await getPhoto(one.id+x):null,field:PH[x]});
   for(let i=0;i<q.length;i++){const m=q[i];if(one){m.r['url'+x]=res.url;delete m.r['newPhoto'+x]}if(m.t==times[i]&&!one)m.dirty=0;await req(store('m',1).put(m))}}
  const F={'الحالة':'status','رقم العداد على الطبيعة':'serial','القراءة الحالية':'reading','ثابت القياس':'k','ملاحظات':'note','الملاحظة بعد التعديل':'fix','نتيجة الملاحظة':'solved','كود المشترك بعد التعديل':'code'};
  for(const s of (await post({pull:1})).rows){const m=M.find(x=>x.id==s['المعرف']);if(!m||m.dirty||!(s.t>m.t))continue;
   for(const h in F)if(h in s)m.r[F[h]]=String(s[h]??'');if(s['البلد']??m.unit!=m.unit){m.unit=s['البلد']??m.unit;m.moved=1}m.t=s.t;if(s['Y']){m.r.lat=String(s['Y']);m.r.lng=String(s['X'])}if(m.r.status&&!m.r.at)m.r.at=s.t;await req(store('m',1).put(m))}
  localStorage.last=new Date().toLocaleString('ar-EG');
 }catch(e){console.warn(e);localStorage.last='فشلت المزامنة: '+e.message}busy=false;$('#title')&&header($('#title').textContent)}

async function loadMaster(key){
 const j=await(await fetch(SCRIPT_URL,{method:'POST',body:JSON.stringify({key,master:1})})).json();
 if(j.error)throw Error(j.error);
 if(location.hash.startsWith('#m/')||location.hash.startsWith('#n/'))return;
 await importSheets(j.sheets)}
async function refresh(){if(!localStorage.key||!navigator.onLine)return;
 try{await sync();await loadMaster(localStorage.key);if(!location.hash||location.hash=='#')render()}catch(e){localStorage.last='فشل التحديث: '+e.message}}
function login(){header('مرور عدادات السنبلاوين');
 $('#v').innerHTML=SCRIPT_URL.endsWith('/exec')?`<p>اكتب كلمة السر مرة واحدة بس على الموبايل ده.</p><input id="key" autocomplete="off"><button class="p" id="go">ادخل</button><p id="msg"></p>`:'<p class="tips">لسه رابط الشيت متحطش في ملف config.js</p>';
 if($('#go'))$('#go').onclick=async()=>{const k=$('#key').value.trim();$('#msg').textContent='بحمّل العدادات…';
  try{await loadMaster(k);localStorage.key=k;render();sync()}catch(e){$('#msg').textContent=e.message}}}
function settings(){header('الإعدادات');$('#v').innerHTML=`<label>هدف اليوم<input id="goal" type="number" value="${esc(localStorage.goal||30)}"></label>
 <label><input type="checkbox" id="all" style="width:auto" ${localStorage.all=='1'?'checked':''}> اشتغل على كل العدادات (المرحلة التانية)</label><br><button class="p" id="sy">حدّث من الشيت</button> <button id="ex">نزّل شيت Excel بالصور</button><p id="msg">${esc(localStorage.last)}</p>`;
 $('#all').onchange=e=>{localStorage.all=e.target.checked?'1':'';header('الإعدادات')};$('#goal').onchange=e=>localStorage.goal=e.target.value;
 $('#sy').onclick=async()=>{$('#msg').textContent='جاري التحديث…';await refresh();if($('#msg'))$('#msg').textContent=localStorage.last||''};
 $('#ex').onclick=exportXlsx}

const o=indexedDB.open('meters',1);o.onupgradeneeded=()=>{o.result.createObjectStore('m',{keyPath:'id'});o.result.createObjectStore('p')};
o.onsuccess=async()=>{if(document.readyState=='loading')await new Promise(k=>addEventListener('DOMContentLoaded',k));db=o.result;M=await req(store('m').getAll());render();refresh()};
onhashchange=render;ononline=sync;setInterval(sync,60000);navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
