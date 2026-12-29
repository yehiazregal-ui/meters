const CATS=['جهات','مصالح','كبار','قوي','كارت','غير محدد'],ST=['تمت القراءة','لا يوجد عداد','العداد غير موجود','العداد معطل','توصيل خارج العداد','تعذر الوصول','المكان مغلق','لم يستدل عليه','صاحب العداد غير موجود','مرفوع بالهندسة','عداد ملغي'];
let M=[],db,cur;const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,w)=>db.transaction(n,w?'readwrite':'readonly').objectStore(n);
const save=m=>{m.t=Date.now();m.dirty=1;return req(store('m',1).put(m))};
const getPhoto=id=>req(store('p').get(id));
const plain=v=>v instanceof Date?v.toISOString().slice(0,10):v&&typeof v=='object'?(v.result??v.text??(v.richText||[]).map(x=>x.text).join('')):v??'';

const applyOv=m=>{if(m.name0==null){m.name0=m.name;m.cat0=m.cat;m.card0=m.card||''}
 if(m.r.status=='تم رفع العداد')m.r.status='مرفوع بالهندسة';m.name=m.r.nm||m.name0;m.cat=m.r.ct||m.cat0;m.card=m.r.ct?m.r.ct=='كارت':m.card0};
async function importSheets(sheets){
 const old=new Map(M.map(m=>[m.id,m])),byRow=new Map(M.map(m=>[m.row,m])),out=[],seen={},keys=new Set();
 const tree=sheets.find(s=>s.name=='الترتيب'),byAcc=new Map(M.map(m=>[String(m.d['الحساب']??m.d['حساب / مرجع'])+'|'+m.name0||m.name,m]));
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
   if(!o){const x=byRow.get(row);if(x&&((x.name0||x.name)==String(g('الاسم'))||x.serial==String(g('رقم العداد')))){o=x;id=x.id}}
   const unit=tree?ws.name.replace(/^\d+-\d+ /,'').trim():ws.name;
   out.push({id,row,d,cat:g('الفئة'),name:String(g('الاسم')),serial:String(g('رقم العداد')),prev:o?.h?.length?o.prev:(g('آخر قراءة')===''?g('الحالية'):g('آخر قراءة')),avg:g('الاستهلاك'),
    h:o?.h,orig:unit,merged:o?.merged,unit:o?.moved?o.unit:unit,moved:o?.moved,r:o?.r||{},t:o?.t||0,dirty:o?.dirty||0});
  });}
 if(!out.length)throw Error('مفيش عدادات في الشيت: اتأكد إنك عملت Import لملف الإكسل');
 const ids=new Set(out.map(m=>m.id));out.push(...M.filter(m=>m.isNew||((done(m)||m.h||m.merged)&&!ids.has(m.id))));
 out.forEach(applyOv);const tx=db.transaction('m','readwrite'),s=tx.objectStore('m');s.clear();out.forEach(m=>s.put(m));
 await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no});M=out;
}
// تصنيف الملاحظات المكتوبة بالإيد (بعد توحيد الحروف: ة=ه، أ=ا)
const METER_THEFT=/سرق(ه|ت)? (ال)?عداد(ات)?|عداد (ال)?مسروق|(ال)?عداد (اتسرق|مسروق)|(اتسرق|مسروق) (ال)?عداد/g;
const FLAGS=[['سرقة عداد',new RegExp(METER_THEFT.source)],['سرقة تيار',/سرق|سارق/],['لمبة تلاعب',/تلاعب|لمبه|لمبات|اللمبه|اللمبات/],['توصيل خارج العداد',/خارج العداد|توصيل (خارج|مباشر)|وصله (خارج|مباشر|غير|سرق)|وصلات|كوبري|جمبر|جنبر/],['أختام مفكوكة',/ختم|اختام|مفكوك/],['عداد محروق',/محروق|حريق/],['عداد معطل',/معطل|عطلان/],['شاشة مطفية',/مطفي|شاشه فاصله/]];
const noteText=m=>norm([m.r.obs,m.r.note,m.r.fix].filter(Boolean).join(' ، ')).replace(/(لا يوجد|لا توجد|لايوجد|مفيش|مافيش|بدون) \S+/g,'');
const flags=m=>{const t=noteText(m);return FLAGS.filter(([n,re])=>re.test(n=='سرقة تيار'?t.replace(METER_THEFT,''):t)||m.r.status==n||(n=='عداد معطل'&&m.r.status=='العداد معطل')).map(f=>f[0])};
const tamper=m=>flags(m).some(f=>FLAGS.slice(0,5).some(x=>x[0]==f));
const norm=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064B-\u0652ـ]/g,'').toLowerCase().trim();
function lev(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(a[i-1]==b[j-1]?0:1));p=c}return p[b.length]}
const grams=s=>{const t=s.replace(/\s+/g,'');return new Set([...t].slice(1).map((c,i)=>t[i]+c))};
function score(m,q){const num=/^\d+$/.test(q);
 if(num)return Math.max(0,...[m.serial,m.r.serial,m.d['كود المشترك'],m.r.code].map(norm).filter(Boolean).map(x=>x==q?100:q.length>=3&&x.includes(q)?85:q.length>=4?Math.round(100*(1-lev(q,x)/Math.max(q.length,x.length))):0));
 const n=norm(m.name);if(n==q)return 100;if(q.split(/\s+/).every(w=>n.includes(w)))return 90;
 const a=grams(q),b=grams(n);return Math.round(180*[...a].filter(g=>b.has(g)).length/(a.size+b.size||1))}
let pre='';
const btn=(m,extra='')=>`<button data-id="${esc(m.id)}" style="width:100%;margin-bottom:6px" class="tile meter ${toReview(m)?'check':returning(m)?'back':done(m)?'done':''}" onclick="location.hash='m/${encodeURIComponent(m.id).replace(/'/g,'%27')}'">${esc(m.name)}<small>${esc(m.serial)} | منطقة ${esc(m.d['منطقة'])} يومية ${esc(m.d['يومية'])}${qura(m)?' | قري '+qura(m):''} | ${esc(m.d['البلد'])}${toReview(m)?' | 👷 '+esc(techName(m.r.techId))+(m.r.rev=='مقروء'?' | مقروء':' | مستني مراجعتك'):''}${returning(m)?' | ↩ هنرجع له':''}${done(m)?' | '+m.r.status:''}${m.r.to?' | 👷 '+esc(techName(m.r.to)):''}${lastAt(m)?' | آخر مرور '+day(lastAt(m)):''}${tips(m).length?' ⚠':''}${committee(m)=='نعم'?' | 🚨 لجنة':''}${inScope(m)?'':' | مرحلة تانية'}${extra}</small></button>`;
function find(unit,raw){const q=norm(raw),box=$('#found');if(q.length<2){box.innerHTML='';return}
 const hits=M.filter(inScope).map(m=>({m,s:score(m,q)})).filter(x=>x.s>=60).sort((a,b)=>b.s-a.s||(b.m.unit==unit)-(a.m.unit==unit));
 const part=(t,l)=>l.length?`<h3>${t}</h3>`+l.slice(0,8).map(x=>btn(x.m,` | ${x.m.unit} | ${x.m.cat} | ${x.s==100?'مطابق':'تشابه '+x.s+'%'}`)).join(''):'';
 const exact=hits.some(x=>x.s==100);
 box.innerHTML=(exact?'':`<p class="tips">${hits.length?'مش متسجل بالظبط، دي أقرب النتائج. راجعها قبل ما تضيف.':'مش متسجل عندك في أي وحدة محلية.'}</p>`)+part('في '+unit,hits.filter(x=>x.m.unit==unit))+part(unit?'في بلاد تانية':'النتائج',hits.filter(x=>x.m.unit!=unit))+(exact||!unit?'':'<button class="p" id="addq">➕ أضف عداد جديد</button>');
 if($('#addq'))$('#addq').onclick=()=>{pre=raw.trim();location.hash='n/'+encodeURIComponent(unit)}}
const day=t=>new Date(t).toLocaleDateString('ar-EG');
const lastAt=m=>done(m)?m.r.at:m.h?.at(-1)?.at;
// مقارنة الفترات: الأيام ومتوسط الاستهلاك اليومي
function periods(m){const all=[...(m.h||[]),...(done(m)?[{...m.r,cons:judge(m).c}]:[])];
 return all.map((x,i)=>{const days=i?Math.max(1,Math.round((x.at-all[i-1].at)/864e5)):'';return{...x,days,daily:days&&x.cons!=null?+(x.cons/days).toFixed(2):''}})}
function visitLog(m){const p=periods(m);if(!p.length)return'';const [a,b]=[p.at(-2),p.at(-1)];
 const cmp=a&&a.daily!==''&&b.daily!==''?`<p class="res">المتوسط اليومي: ${b.daily} مقابل ${a.daily} الفترة اللي قبلها${a.daily>0?' ('+Math.round((b.daily-a.daily)*100/a.daily)+'%)':''}</p>`:'';
 return`<h3>سجل المرورات</h3><div style="overflow-x:auto"><table border="1" cellpadding="5" style="border-collapse:collapse;width:100%"><tr><th>التاريخ<th>القراءة<th>الاستهلاك<th>الأيام<th>يومي<th>الحالة</tr>${p.map(x=>`<tr><td>${day(x.at)}<td>${esc(x.reading)}<td>${x.cons??''}<td>${x.days}<td>${x.daily}<td>${esc(x.status)}</tr>`).join('')}</table></div>${cmp}`}
// أرشفة المرور الحالي وبدء مرور جديد
async function newVisit(m){ED=null;if(!confirm('هيتحفظ المرور الحالي في السجل وتبدأ مرور جديد. تكمل؟'))return;
 const r=m.r,ph=await getPhoto(m.id);(m.h=m.h||[]).push({at:r.at,reading:r.reading??'',cons:judge(m).c,status:r.status,url:r.url});
 if(ph){await req(store('p',1).put(ph,m.id+'@'+r.at));await req(store('p',1).delete(m.id))}
 if(r.reading!=null&&r.reading!=='')m.prev=+r.reading;
 m.r={type:r.type,links:r.links,nm:r.nm,ct:r.ct,to:r.to,conv:r.conv,sim:r.sim,cardBal:r.cardBal,cardNo:r.cardNo,cardCode:r.cardCode,spare:r.spare,spareNo:r.spareNo,dup:r.dup,fix:r.fix,solved:r.solved,serial:r.serial,code:r.code,k:r.k,note:r.note,lat:r.lat,lng:r.lng,acc:r.acc};await save(m);meter(m)}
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
const done=m=>!!(m.r.saved||(m.r.status&&!m.r.draft));
const isCard=m=>m.cat=='كارت'||!!m.card,inCat=(m,c)=>c=='كارت'?isCard(m):m.cat==c;
const inScope=m=>!m.merged;
const grp=m=>isCard(m)&&(m.avg===''||m.avg==null)?'c':m.avg!==''&&m.avg!=null&&+m.avg>=1000?'1':'0';
const GN={'0':'صفر لأقل من 1000','1':'1000 فيما فوق','c':'كارت (من غير استهلاك)'};
const nm=m=>String(m.name).replace(/\s+/g,' ').trim();
const sameSerial=m=>{const s=String(m.r.serial||m.serial);return +s>999?M.filter(x=>x.id!=m.id&&!x.merged&&String(x.r.serial||x.serial)==s):[]};
const sameName=m=>nm(m)&&nm(m)!='None'?M.filter(x=>x.id!=m.id&&!x.merged&&nm(x)==nm(m)):[];
const where=a=>a.slice(0,4).map(x=>x.unit+' (رقم '+x.serial+')').join('، ');
const CM=['لم يستدل عليه','لا يوجد عداد','العداد غير موجود','صاحب العداد غير موجود'];
const reasons=m=>CM.includes(m.r.status)?[m.r.status]:[];
const committee=m=>m.r.committee||(reasons(m).length?'نعم':'لا');
const prog=a=>{a=a.filter(inScope);const n=a.filter(done).length;return{n,all:a.length,p:a.length?Math.floor(n*100/a.length):0}};
// هنرجع له: اتزار ولسه فيه ملاحظة أو مشكلة
const returning=m=>{const r=m.r;if(!done(m)||r.solved=='اتحلت'||['عداد ملغي','مرفوع بالهندسة'].includes(r.status))return false;
 return!!(r.solved=='لسه محتاجة مراجعة'||r.status!=ST[0]||committee(m)=='نعم'||String(r.note||'').trim()||String(r.obs||'').split('، ').some(o=>o&&o!='العداد سليم')||judge(m).diff<0||match(m)=='غير مطابق')};
const LEGEND='<p><span class="key">⬜ لسه مرحناش</span> <span class="key back">🟦 هنرجع له</span> <span class="key done">🟧 خلص</span> <span class="key check">🟪 شغل فني محتاج مراجعة</span></p>';
const target=a=>a.filter(m=>!m.merged&&!isCard(m)&&grp(m)=='0');
// مقياس أساسي (صفر لأقل من 1000 من غير الكارت) وتحته مقياس الإجمالي
const bars=a=>{const z=target(a),p=prog(z),t=prog(a),nb=z.filter(returning).length;
 return`<small><b>${z.length?`صفر–1000: ${p.n} من ${p.all} (${p.p}%)`:'مفيش عدادات صفر–1000'}</b>${nb?' | 🟦 هنرجع لـ'+nb:''}</small><div class="bar"><i style="width:${p.p}%"></i></div><small class="sub">الإجمالي: ${t.n} من ${t.all}</small><div class="bar thin"><i style="width:${t.p}%"></i></div>`};
const state=a=>{const z=target(a),l=z.length?z:a,p=prog(l);return p.all&&p.n==p.all?(l.some(returning)?'back':'done'):p.n?'part':''};
// شغل فني لسه المسؤول ما راجعوش
const toReview=m=>isAdmin()&&done(m)&&!m.merged&&!!m.r.techId&&m.r.rev!='تمت';
const tile=(href,label,a)=>{const h=href.split('/'),village=h[0]=='u'&&h.length==2,dv=village?` data-v="${esc(decodeURIComponent(h[1]))}"`:'';
 if(village)return`<button${dv} class="tile ${state(a)}" onclick="location.hash='${href}'">${label}${bars(a)}</button>`;
 const p=prog(a),nb=a.filter(m=>!m.merged&&returning(m)).length;return`<button class="tile ${p.all&&p.n==p.all?(nb?'back':'done'):p.n?'part':''}" onclick="location.hash='${href}'">${label}<small>${p.n} من ${p.all} (${p.p}%)${nb?' | 🟦 هنرجع لـ'+nb:''}</small><div class="bar"><i style="width:${p.p}%"></i></div></button>`};
function header(t){$('#title').textContent=t;$('#ckb').hidden=!isAdmin();$('#ckb').textContent='✅ '+unchecked().length;setTimeout(pasteBar,0);
 $('#rvb').hidden=!isAdmin();$('#rvb').textContent='👷 '+M.filter(m=>toReview(m)&&m.r.rev!='مقروء').length;
 const bell=$('#bell');bell.hidden=!isAdmin()&&!localStorage.me;bell.textContent='🔔 '+unread();
 const lead=ranking()[0];$('#cup').textContent='🏆'+(lead?.n?' '+techName(lead.t.id).split(' ')[0]:'');const p=prog(M),today=M.filter(m=>done(m)&&m.r.at&&new Date(m.r.at).toDateString()==new Date().toDateString()).length,goal=+localStorage.goal||30;
 const tp=prog(isAdmin()?M.filter(m=>!m.merged&&!isCard(m)&&grp(m)=='0'):share(localStorage.me));
 $('#bar').style.width=tp.p+'%';$('#stat').textContent=`التقدم ${tp.p}% (${tp.n} من ${tp.all}، باقي ${tp.all-tp.n})${M.some(m=>m.dirty)?' | ⏳ لسه متبعتش: '+M.filter(m=>m.dirty).length:''}${navigator.onLine?'':' | بدون نت'}${String(localStorage.last).startsWith('فشل')?' | ❌ '+localStorage.last:''}`}

// أماكن أسماء البلاد على صورة الخريطة
const SPOTS='المتوة,365,132;التمد الحجر,420,140;المخزن,355,172;ميت غريطة,455,195;الزريقي,310,195;القرضان,235,165;شبراهور,252,225;كفر شبراهور,185,242;شبرا قبالة,360,240;طنبارة,305,240;الزهايرة,412,238;الحصاينة,510,258;سعد الدين,215,272;طماي الزهايرة,385,278;ديو الوسطى,515,298;المقاطعة,620,300;الفنان,578,310;الحصوة,668,315;ميت غراب,225,305;نوب طريف,300,315;كفر جرجس بدوي,425,310;السرس,663,345;غزالة,742,338;شبرا سندي,568,343;كفر بني سالم,262,342;السنبلاوين,390,375;طنبول الكبرى,232,372;كفر طنبول القديم,135,367;طرانيس العرب,483,368;الفتح,548,378;منشأة رضا,605,383;طوخ الأقلام,315,385;قرية مبارك,112,398;السلام,230,408;كفر سعد,708,397;برقين,553,413;الرمزية,642,413;بشمس,448,408;كفر الشرفا,500,418;الحجايزة,728,430;كفر مصطفى حمودة,90,435;قرقيرة,172,440;الشعالة,265,447;برج نور العرب,370,455;كفر عزام,522,455;أبو قراميط,585,465;الوحدة العربية,710,468;البكارية,440,470;برهمتوش,100,485;كفر الروك,228,480;البلامون,327,488;العزاوي,388,485;الجلايلة,495,485;منشأة عزت,550,497;كفر غنام,645,495;طهواي,185,505;منشأة هلال,235,532;كفر العزاوي,378,522;البشنيني,450,520;كفر سلامة,610,527;كفر العنانية,125,545'.split(';').map(x=>x.split(','));
function near(label){const g=s=>grams(norm(s)),a=g(label);return villages().map(v=>{const b=g(v.name);return{v,s:norm(v.name).replace(/\s/g,'')==norm(label).replace(/\s/g,'')?1:2*[...a].filter(x=>b.has(x)).length/(a.size+b.size||1)}}).sort((x,y)=>y.s-x.s).slice(0,4)}
function tapMap(e){const b=e.target.getBoundingClientRect(),x=(e.clientX-b.left)*839/b.width,y=(e.clientY-b.top)*674/b.height;
 const p=SPOTS.map(([n,px,py])=>({n,d:Math.hypot(px-x,py-y)})).sort((a,b)=>a.d-b.d)[0];if(p.d>60)return;
 const c=near(p.n),go=v=>location.hash='u/'+encodeURIComponent(v.name);
 if(c[0]&&c[0].s>=.8&&!(c[1]?.s>=c[0].s))return go(c[0].v);
 $('#pick').innerHTML=`<p class="tips">«${p.n}» على الخريطة، اختار البلد:</p><div class="grid">${c.filter(x=>x.s>.2).map(x=>vTile(x.v)).join('')||'مفيش بلد بالاسم ده في الشيت'}</div>`;$('#pick').scrollIntoView({behavior:'smooth',block:'center'})}
// التنقل: رجوع لمستوى أعلى، وقدام لآخر صفحة رجعت منها
let fwd=[],listHash='';
function parentHash(){const h=location.hash.slice(1),[pg,a,b,c]=h.split('/');
 if(pg=='m')return listHash;
 if(pg=='exq'||pg=='ext')return'ex';if(pg=='sh'||pg=='rep'){const g=decodeURIComponent(a||'').split(':')[0];return g=='q'?'exq':g=='tech'?'ext':'ex'}
 if(pg=='n')return'u/'+a;
 if(pg=='u'){if(c)return`u/${a}/${b}`;if(b)return'u/'+a;return isAdmin()?'t/'+(owners(decodeURIComponent(a))[0]||'none'):''}
 return''}
const goBack=()=>{if(!location.hash.slice(1))return;fwd.push(location.hash.slice(1));location.hash=parentHash()};
const goFwd=()=>{if(fwd.length)location.hash=fwd.pop()};
const listOf=list=>{$('#v').innerHTML=LEGEND+'<input id="q" placeholder="ابحث بالاسم أو رقم العداد أو العنوان"><label><input type="checkbox" id="w" style="width:auto"> اللي عليهم ملاحظات بس</label><div id="l"></div>';
 const draw=()=>{const q=norm($('#q').value);$('#l').innerHTML=list.filter(m=>norm(m.name+' '+m.serial+' '+(m.d['العنوان']||'')).includes(q)&&(!$('#w').checked||tips(m).length)).sort((x,y)=>(returning(x)?1:done(x)?2:0)-(returning(y)?1:done(y)?2:0)).map(m=>btn(m)).join('')||'لا توجد عدادات'};
 $('#q').oninput=$('#w').onchange=draw;draw()};
const searchBox=unit=>{$('#s').oninput=e=>{sessionStorage['q'+unit]=e.target.value;find(unit,e.target.value)};$('#s').value=sessionStorage['q'+unit]||'';find(unit,$('#s').value)};
const SB='<input id="s" placeholder="🔍 ابحث برقم الشاسيه أو كود المشترك أو الاسم"><div id="found"></div>';
function render(){const [pg,a,b,c]=location.hash.slice(1).split('/').map(decodeURIComponent),v=$('#v');scrollTo(0,0);
 if(!localStorage.pass||!M.length)return login();if(pg!='m'||a!=ED?.id)ED=null;
 if(pg!='m')listHash=location.hash.slice(1);
 if(!isAdmin()&&!localStorage.me)return chooseMe();
 if(pg=='cup')return cupPage();if(pg=='al')return alertsPage();if(isAdmin()){if(pg=='ck')return checkPage();if(pg=='ex')return reportsPage();if(pg=='exq')return groupPage('q');if(pg=='ext')return groupPage('tech');if(pg=='rep'&&(REPORTS[a]||a?.includes(':')))return pdfPage(a);if(pg=='sh'&&(REPORTS[a]||a?.includes(':')))return kashfPage(a)}if(pg=='del'&&isAdmin()){header('المحذوفات');const L=M.filter(m=>m.merged=='محذوف');v.innerHTML=L.map(m=>`<div class="tips">${esc(m.name)} | ${esc(m.serial)} | ${esc(m.unit)} <button data-re="${esc(m.id)}">↩ استرجاع</button></div>`).join('')||'<p>مفيش محذوفات.</p>';v.querySelectorAll('[data-re]').forEach(b=>b.onclick=async()=>{await sync();const m=M.find(x=>x.id==b.dataset.re);m.merged='';await save(m);render();sync()});return}if(pg=='rv'&&isAdmin())return reviewPage();if(pg=='t'){header(a=='none'?'بلاد من غير فني':techName(a));v.innerHTML=villageGrid(a);return}
 if(pg=='set')return settings();
 if(pg=='s'){header('بحث في كل البلاد');v.innerHTML=SB;searchBox('');return $('#s').focus()}
 if(pg=='m'){cur=M.find(m=>m.id==a);if(cur)return meter(cur)}
 if(pg=='n')return addForm(a);
 const enc=encodeURIComponent;
 if(pg=='u'){const all=M.filter(m=>m.unit==a&&!m.merged&&(isAdmin()||sees(m,localStorage.me)));header(a);
  if(!b){v.innerHTML=LEGEND+SB+'<div class="grid">'+Object.keys(GN).sort().map(g=>tile(`u/${enc(a)}/${g}`,GN[g],all.filter(m=>grp(m)==g))).join('')+'</div><p><button class="p" id="add">➕ إضافة عداد جديد</button></p>';
   $('#add').onclick=()=>{pre='';location.hash='n/'+enc(a)};return searchBox(a)}
  const G=all.filter(m=>grp(m)==b);header(a+' | '+GN[b]+(c?' | '+c:''));
  if(b=='c')return listOf(G);
  if(c)return listOf(G.filter(m=>inCat(m,c)));
  v.innerHTML='<div class="grid">'+CATS.map(k=>[k,G.filter(m=>inCat(m,k))]).filter(x=>x[1].length).map(([k,l])=>tile(`u/${enc(a)}/${b}/${k}`,k,l)).join('')+'</div>'+(G.length?'':'<p>مفيش عدادات في القسم ده.</p>');return}
 home()}

function addForm(unit){header('عداد جديد - '+unit);
 const f=(id,l,num)=>`<label>${l}<input id="${id}" ${num?'type="number" step="any" inputmode="decimal"':''}></label>`;
 $('#v').innerHTML=`<label>الفئة<select id="cat"><option value="">اختار</option>${CATS.filter(c=>c!='كارت').map(c=>`<option>${c}</option>`).join('')}<option value="كارت">كارت فقط (من غير فئة)</option></select></label>
 <label><input type="checkbox" id="card" style="width:auto"> العداد ده كارت</label><br>
 ${f('name','اسم المشترك')}${f('adr','العنوان')}${f('serial','رقم العداد / الشاسيه')}${f('code','كود المشترك')}${f('k','ثابت القياس (لو ليه)',1)}${f('prev','آخر قراءة معروفة (لو فيه)',1)}${f('act','النشاط')}
 <button class="p" id="ok">حفظ وفتح العداد</button>`;
 if(pre)$(/^[\d٠-٩]+$/.test(pre)?'#serial':'#name').value=pre;pre='';
 $('#ok').onclick=async()=>{const g=i=>$('#'+i).value.trim(),cat=g('cat'),serial=g('serial');
  
  const same=serial&&M.find(m=>m.serial==serial||m.r.serial==serial);
  if(same&&!confirm('الرقم ده مسجل باسم '+same.name+' في '+same.unit+'. تضيفه برضه؟'))return;
  $('#ok').disabled=true;
  const m={id:'new-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),isNew:1,unit,cat:cat||'غير محدد',card:$('#card').checked,name:g('name')||'عداد بدون اسم',serial,prev:g('prev')===''?'':+g('prev'),avg:'',
   d:{'العنوان':g('adr'),'كود المشترك':g('code'),'ثابت القياس':g('k'),'النشاط':g('act')},r:{k:g('k')}};
  await save(m);M.push(m);location.replace('#m/'+encodeURIComponent(m.id))}}

const Q1=[4,6,11,12,13,14,15,16,32,34],Q2=[10,17,18,21,22,23,27,28,29,30,31,33];
const qura=m=>Q1.includes(+m.d['منطقة'])?'١':Q2.includes(+m.d['منطقة'])?'٢':'';
const quraOf=a=>['١','٢'].map(q=>[q,a.filter(m=>qura(m)==q).length]).filter(x=>x[1]).map(x=>'قري '+x[0]+': '+x[1]).join('، ');
const villages=()=>JSON.parse(localStorage.villages||'[]');
const units=()=>villages().map(x=>x.name);
const vTile=(x,id)=>tile('u/'+encodeURIComponent(x.name),x.name+'<small>منطقة '+esc(x.zone)+' | '+quraOf(M.filter(m=>m.unit==x.name))+'</small>',M.filter(m=>m.unit==x.name&&(typeof id!='string'||sees(m,id))));
function nextBox(){const last=M.filter(m=>m.r.at&&!m.merged).sort((a,b)=>b.r.at-a.r.at).slice(0,3);
 return last.length?'<h3>آخر عدادات كنت عندها</h3>'+last.map(m=>btn(m,' | '+m.unit)).join(''):''}

const PH={'':'رابط الصورة',':card':'رابط صورة العداد الجديد',':spare':'رابط صورة الاحتياطي',':rep':'رابط تقرير الفحص'};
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
function sheet(html){$('#sheet')?.remove();const d=document.createElement('div');d.id='sheet';d.innerHTML=`<div>${html}<button id="x" style="width:100%">إلغاء</button></div>`;document.body.append(d);$('#x').onclick=()=>d.remove()}
const closeSheet=()=>$('#sheet')?.remove();
function actions(m){if(!isAdmin())return;sheet(`<b>${esc(m.name)}</b><p>${esc(m.serial)} | ${esc(m.unit)}</p><button class="p" id="am" style="width:100%;margin-bottom:6px">↪ نقل لبلد تانية</button><button class="p" id="at" style="width:100%;margin-bottom:6px">👷 نقل لفني</button><button class="p" id="ag" style="width:100%;margin-bottom:6px">🔗 دمج مع عداد تاني</button>`);
 $('#am').onclick=()=>moveSheet(m);
 $('#x').insertAdjacentHTML('beforebegin',['cat:🏷 غيّر الفئة','ren:✏️ إعادة تسمية','cpy:📄 نسخ','del:🗑 مسح'].map(s=>{const [i,t]=s.split(':');return`<button id="${i}" style="width:100%;margin-bottom:6px">${t}</button>`}).join(''));
 const change=async f=>{await sync();const t=M.find(x=>x.id==m.id)||m;f(t);applyOv(t);await save(t);ED=null;closeSheet();render();sync()};
 $('#cat').onclick=()=>{sheet(`<b>«${esc(m.name)}» فئته دلوقتي: ${esc(m.cat)}</b>${['كبار','قوي','جهات','مصالح','كارت'].filter(c=>c!=m.cat).map(c=>`<button data-c="${c}" style="width:100%">${c}</button>`).join('')}`);
  $('#sheet').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>change(t=>{applyOv(t);t.r.ct=b.dataset.c}).then(()=>{openMeter(m.id);alert('ارفق محضر الفحص في صفحة العداد واضغط حفظ.')}))};
 $('#ren').onclick=()=>{const n=prompt('الاسم الجديد',m.name)?.trim();if(n)change(t=>{applyOv(t);t.r.nm=n})};
 $('#cpy').onclick=()=>{localStorage.clip=m.id;closeSheet();header($('#title').textContent);alert('اتنسخ. افتح البلد اللي عايزها ودوس «لصق».')};
 $('#del').onclick=()=>{if(confirm('تمسح «'+m.name+'»؟ تقدر ترجعه من ⚙ ← المحذوفات.'))change(t=>t.merged='محذوف').then(()=>{if(location.hash.startsWith('#m/'))location.hash=listHash})};
 if(toReview(m)){$('#am').insertAdjacentHTML('beforebegin','<button class="p" id="rv1" style="width:100%;margin-bottom:6px">✅ تمت المراجعة</button><button id="rv2" style="width:100%;margin-bottom:6px">👁 مقروء</button>');
  const mark=async v=>{await sync();const t=M.find(x=>x.id==m.id)||m;t.r.rev=v;await save(t);ED=null;closeSheet();render();sync()};$('#rv1').onclick=()=>mark('تمت');$('#rv2').onclick=()=>mark('مقروء')}$('#at').onclick=()=>techSheet(m);$('#ag').onclick=()=>mergeSheet(m)}
function techSheet(m){sheet(`<b>«${esc(m.name)}» يروح لمين؟</b>${['',...TEAM.map(t=>t.id)].map(id=>`<button data-to="${id}" style="width:100%">${id?esc(techName(id)):'حسب توزيع البلد'}${(m.r.to||'')==id?' ✓':''}</button>`).join('')}`);
 $('#sheet').querySelectorAll('[data-to]').forEach(b=>b.onclick=async()=>{await sync();const t=M.find(x=>x.id==m.id)||m;t.r.to=b.dataset.to;await save(t);ED=null;closeSheet();render();sync()})}
function moveSheet(m){sheet(`<b>انقل «${esc(m.name)}» إلى:</b><input id="mq" placeholder="اكتب اسم البلد"><div id="ml"></div>`);
 const draw=()=>{const q=norm($('#mq').value);$('#ml').innerHTML=units().filter(u=>u!=m.unit&&norm(u).includes(q)).map(u=>`<button style="width:100%" data-u="${esc(u)}">${esc(u)}</button>`).join('')};
 $('#mq').oninput=draw;draw();
 $('#ml').onclick=async e=>{const u=e.target.dataset.u;if(!u||!confirm('تنقله إلى '+u+'؟'))return;await sync();m=M.find(x=>x.id==m.id)||m;m.unit=u;m.moved=1;await save(m);ED=null;closeSheet();render();sync()}}
function mergeSheet(m){sheet(`<b>دمج مع «${esc(m.name)}» (${esc(m.serial)})</b><input id="gq" placeholder="دور باسم أو رقم العداد التاني"><div id="gl"></div>`);
 const sug=[...new Set([...sameSerial(m),...sameName(m)])];
 const draw=()=>{const q=norm($('#gq').value),list=q.length<2?sug:M.filter(x=>x.id!=m.id&&!x.merged).map(x=>({x,s:score(x,q)})).filter(o=>o.s>=60).sort((a,b)=>b.s-a.s).map(o=>o.x);
  $('#gl').innerHTML=list.slice(0,10).map(x=>`<button style="width:100%" data-g="${esc(x.id)}">${esc(x.name)}<br><small>${esc(x.serial)} | ${esc(x.unit)} | ${esc(x.cat)}</small></button>`).join('')||'<p>اكتب الاسم أو الرقم</p>'};
 $('#gq').oninput=draw;draw();
 $('#gl').onclick=e=>{const b=M.find(x=>x.id==e.target.closest('[data-g]')?.dataset.g);if(b&&confirm('هيفضل: '+m.name+' ('+m.serial+')\nوهيتدمج فيه: '+b.name+' ('+b.serial+')\nتمام؟'))merge(m,b)}}
async function merge(a,b){
 for(const k in b.r)if((a.r[k]==null||a.r[k]==='')&&!/^(saved|draft|url|newPhoto)/.test(k))a.r[k]=b.r[k];
 for(const k in b.d)if(a.d[k]==null||a.d[k]==='')a.d[k]=b.d[k];
 for(const x of Object.keys(PH)){const p=await getPhoto(b.id+x);if(p&&!await getPhoto(a.id+x)){await req(store('p',1).put(p,a.id+x));a.r['newPhoto'+x]=1}}
 a.r.note=[a.r.note,'اتدمج معاه: '+b.name+' | رقم '+b.serial+' | '+b.unit].filter(Boolean).join('\n');
 ED=null;b.merged=a.id;await save(a);await save(b);closeSheet();render();sync()}
let timer,held=false,start;
addEventListener('pointerdown',e=>{const el=e.target.closest('.meter[data-id],.tech[data-tech],.tile[data-v]');held=false;if(!el)return;start=[e.clientX,e.clientY];timer=setTimeout(()=>{held=true;if(el.dataset.v){if(isAdmin())assignSheet(el.dataset.v);return}if(el.dataset.tech){if(isAdmin()&&el.dataset.tech!='none')rename(el.dataset.tech);return}const m=M.find(x=>x.id==el.dataset.id);if(m)actions(m)},600)});
addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>12)clearTimeout(timer)});
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>clearTimeout(timer));
addEventListener('click',e=>{if(held&&e.target.closest('.meter,.tech,.tile[data-v]')){e.stopPropagation();e.preventDefault();held=false}},true);
addEventListener('contextmenu',e=>{if(e.target.closest('.meter,.tech,.tile[data-v]'))e.preventDefault()});

let ED=null;const STASH={};
const ownLinks=m=>{try{return JSON.parse(m.r.links||'[]')}catch(e){return[]}};
// الربط في الاتجاهين: اللي أنا رابطه، واللي رابطني
const linked=m=>{const mineL=new Set(ownLinks(m)),sp=m.r.spareNo&&lookup(m,m.r.spareNo);if(sp)mineL.add(sp.id);
 return M.filter(x=>x.id!=m.id&&!x.merged&&(mineL.has(x.id)||ownLinks(x).includes(m.id)))};
const linkList=m=>linked(m).map(x=>`<button class="tile lnk ${done(x)?'done':''}" data-link="${esc(x.id)}" style="width:100%;margin-bottom:6px">⇄ ${esc(x.name)}<small>${esc(x.serial)} | ${esc(x.unit)} | ${esc(x.cat)}${done(x)?' | '+esc(x.r.status||'تم المرور'):' | لسه'}</small></button>`).join('')||'<p>مفيش عداد مربوط.</p>';
const openMeter=id=>location.hash='m/'+encodeURIComponent(id);
function bindLinks(cur){document.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>{if(ED&&ED.id==cur.id)STASH[cur.id]=ED;openMeter(b.dataset.link)})}
async function addLink(cur,other){const t=M.find(x=>x.id==cur.id)||cur;t.r.links=JSON.stringify([...new Set([...ownLinks(t),other.id])]);if(ED?.id==t.id){ED.r.links=t.r.links;STASH[t.id]=ED}await save(t);closeSheet();sync()}
function linkSheet(cur){sheet(`<b>أنهي عداد في نفس المكان مع «${esc(cur.name)}»؟</b><input id="lq" placeholder="اكتب رقم العداد أو الاسم"><div id="lr"></div><button id="ln" class="p" style="width:100%;margin-bottom:6px">➕ مش متسجل: أنشئ عداد جديد</button>`);
 const draw=()=>{const q=norm($('#lq').value);const L=q.length<2?M.filter(x=>x.unit==cur.unit&&x.id!=cur.id&&!x.merged&&nm(x).split(' ')[0]==nm(cur).split(' ')[0]):M.filter(x=>x.id!=cur.id&&!x.merged).map(x=>({x,s:score(x,q)})).filter(o=>o.s>=60).sort((a,b)=>b.s-a.s).map(o=>o.x);
  $('#lr').innerHTML=L.slice(0,10).map(x=>`<button style="width:100%" data-pick="${esc(x.id)}">${esc(x.name)}<br><small>${esc(x.serial)} | ${esc(x.unit)}</small></button>`).join('')};
 $('#lq').oninput=draw;draw();
 $('#lr').onclick=async e=>{const o=M.find(x=>x.id==e.target.closest('[data-pick]')?.dataset.pick);if(!o)return;await addLink(cur,o);render()};
 $('#ln').onclick=async()=>{const q=$('#lq').value.trim(),num=/^[\d٠-٩]+$/.test(q);
  const n={id:'new-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),isNew:1,unit:cur.unit,orig:cur.unit,cat:cur.cat,card:cur.card,name:num||!q?cur.name+' (2)':q,serial:num?norm(q):'',prev:'',avg:'',d:{'العنوان':cur.d['العنوان']||''},r:{}};
  await save(n);M.push(n);await addLink(cur,n);openMeter(n.id)}}
const OBS=['العداد سليم','الشاشة مطفية','العداد محروق','الأختام مفكوكة أو ناقصة','وصلة خارجية','المكان مهدوم','أرض فضاء','مغلق بصفة دائمة','النشاط متغير','العنوان غلط','محتاج تغيير عداد','الثابت محتاج تأكيد','لمبة تلاعب منورة','اشتباه سرقة تيار','سرقة عداد'];
async function paste(){const src=M.find(x=>x.id==localStorage.clip),[pg,a,g,c]=location.hash.slice(1).split('/').map(decodeURIComponent);if(!isAdmin()||!src||pg!='u')return;
 const cat=g=='c'?'كارت':c&&CATS.includes(c)?c:src.cat;if(!confirm('تلصق «'+src.name+'» في '+a+' ('+cat+')؟'))return;
 const m={id:'new-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),isNew:1,unit:a,orig:a,cat,card:cat=='كارت',name:src.name,serial:src.serial,prev:src.prev,avg:src.avg,d:{...src.d},r:{}};
 applyOv(m);await save(m);M.push(m);localStorage.removeItem('clip');render();sync();alert('اتلصق في قسم «'+GN[grp(m)]+'» ← '+cat)}
function pasteBar(){$('#paste')?.remove();const src=isAdmin()&&M.find(x=>x.id==localStorage.clip);if(!src||!location.hash.startsWith('#u/'))return;
 const d=document.createElement('div');d.id='paste';d.innerHTML=`<button class="p" id="pst">📋 لصق «${esc(src.name)}» هنا</button><button id="pxx">✕</button>`;document.body.append(d);
 $('#pst').onclick=paste;$('#pxx').onclick=()=>{localStorage.removeItem('clip');d.remove()}}
async function meter(real){if(ED?.id!=real.id){ED=STASH[real.id]||{id:real.id,r:{...real.r},unit:real.unit,photos:{}};delete STASH[real.id]}
 if(!isAdmin()&&done(real))return readOnly(real);
 const m={...real,r:ED.r,unit:ED.unit},draftPhoto=x=>x in ED.photos?ED.photos[x]:getPhoto(m.id+x);if(m.r.toCard&&!m.r.conv)m.r.conv='كارت';const pc=await draftPhoto(':card'),ps=await draftPhoto(':spare'),pr=await draftPhoto(':rep'),photo=await draftPhoto('');header(m.name);const r=m.r,v=$('#v'),card=isCard(m);
 const inp=(k,l,type='text')=>`<label>${l}<input data-k="${k}" type="${type}" ${type=='number'?'inputmode="decimal" step="any"':''} value="${esc(r[k])}"></label>`;
 const pick=(x,data)=>`<div class="grid"><label class="tile btnl">📷 صوّر<input type="file" accept="image/*" capture="environment" data-ph="${x}" hidden></label><label class="tile btnl">🖼 من الاستوديو<input type="file" accept="image/*" data-ph="${x}" hidden></label></div>${data?photoHtml(real,x,data)+`<button data-del="${x}">🗑 امسح الصورة</button>`:ED.photos[x]!==null&&real.r['url'+x]&&real.r['url'+x]!='-'?`<div data-slot="${x}"></div>`:''}`;
 const sel=(k,l,opts)=>`<label>${l}<select data-k="${k}">${opts.map(([val,t])=>`<option value="${val}" ${(r[k]||'')==val?'selected':''}>${t}</option>`).join('')}</select></label>`;
 const T=tips(m);
 v.innerHTML=`${done(m)?'<p class="res">✅ محفوظ</p>':''}${sel('type','نوع العداد (المسجل: '+esc(m.d['نوع العداد']||(m.cat=='كارت'?'كارت':'مش متسجل في الملف'))+')',[['','اختار النوع'],...['ميكانيكي أحادي','ميكانيكي ثلاثي','رقمي أحادي','رقمي ثلاثي','سمارت','كارت'].map(x=>[x,x])])}
 ${sel('conv','العداد دلوقتي',[['','زي ما هو'],['كارت','اتحول لكارت'],['smart','اتحول لسمارت'],['ديجيتال','اتحول لديجيتال'],['كبار','اتحول لكبار']])}
 <p>صورة العداد</p>${pick('',photo)}
 ${inp('serial','رقم الشاسيه (المسجل: '+esc(m.serial||'لا يوجد')+')')}<div class="res" id="sm"></div>
 ${inp('reading',card?'القراءة أو الرصيد':'القراءة (السابقة: '+esc(m.prev)+'، الاستهلاك: '+esc(m.avg)+')','number')}<div class="res" id="rd"></div>`+
 (T.length?`<div class="tips"><b>⚠ خد بالك</b>${T.map(x=>`<p style="white-space:pre-line">${esc(x)}</p>`).join('')}</div>`:'')+
 `<p class="res">منطقة ${esc(m.d['منطقة'])} | يومية ${esc(m.d['يومية'])} | ${qura(m)?'قري '+qura(m):'قري غير محدد'}</p>
 ${sel('status','الحالة',[['','لسه ما اتحددتش'],...ST.map(x=>[x,x])])}
 <p>الملاحظة (اختار اللي ينطبق)</p><div class="grid">${OBS.map(o=>`<label><input type="checkbox" data-obs="${o}" style="width:auto" ${String(r.obs||'').split('، ').includes(o)?'checked':''}> ${o}</label>`).join('')}</div>
 <label>ملاحظات تانية (لو مش في الاختيارات)<textarea data-k="note">${esc(r.note)}</textarea></label>
 ${inp('code','كود المشترك الصحيح (المسجل: '+esc(m.d['كود المشترك']||'لا يوجد')+')')}
 ${inp('k','ثابت القياس (المسجل: '+esc(m.d['ثابت القياس']||'لا يوجد')+')','number')}
 
 ${r.conv?inp('cardNo','رقم العداد الجديد')+(r.conv=='smart'?inp('sim','رقم الشريحة'):inp('cardCode','كود العداد الجديد / الكارت')+inp('cardBal','قراءة أو رصيد الجديد','number'))+'<div id="f_cardNo"></div><p>صورة العداد الجديد</p>'+pick(':card',pc):''}
 ${r.conv||r.ct?'<div class="tips"><b>📋 محضر / تقرير فحص العداد القديم</b><p>العداد ده اتحول، ارفق صورة المحضر.</p>'+pick(':rep',pr)+'</div>':''}
 <h3>🔗 عدادات في نفس المكان</h3>${linkList(m)}<button id="plus" style="width:100%;margin-bottom:10px">➕ ضيف عداد تاني / بديل</button>
 ${sel('dup','التكرار',[['','لسه ما اتحددش'],...['مش مكرر','عداد مكرر','مواطن له عدادين'].map(x=>[x,x])])}
 ${sel('committee','محتاج لجنة؟',[['','تلقائي'],['نعم','نعم'],['لا','لا']])}<div class="res" id="cm"></div>
 ${T.length||done(m)?`${sel('solved','نتيجة الملاحظة',[['','لسه ما اتحددتش'],...['اتحلت','لسه محتاجة مراجعة','الملاحظة غلط'].map(x=>[x,x])])}`:''}
 <button id="gps">📍 حدد موقعي</button><div id="loc"></div>
 <label>نقل لبلد تانية<select id="mv">${[...new Set([m.unit,...units()])].map(u=>`<option ${u==m.unit?'selected':''}>${u}</option>`).join('')}</select></label>
 <details><summary>بيانات العداد من الملف</summary>${Object.entries(m.d).map(([k,x])=>`<div>${esc(k)}: <b>${esc(x)}</b></div>`).join('')}</details>${visitLog(m)}${done(m)?'<button id="nv">🔁 بدء مرور جديد</button>':''}
 <div style="position:sticky;bottom:0;padding:8px 0;background:#f3f4f6">${M.some(x=>x.merged==m.id)?'<button id="um" style="width:100%">✂ فك الدمج</button>':''}<button id="act" style="width:100%">↪ نقل (بلد / فني) أو 🔗 دمج</button><button class="p" id="ok" style="width:100%">💾 حفظ ورجوع</button></div>`;
 const again=()=>{const y=scrollY;meter(real).then(()=>scrollTo(0,y))};
 v.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ED.photos[b.dataset.del]=null;again()});
 v.querySelectorAll('[data-obs]').forEach(c=>c.onchange=()=>r.obs=[...v.querySelectorAll('[data-obs]:checked')].map(x=>x.dataset.obs).join('، '));
 if($('#nv'))$('#nv').onclick=()=>newVisit(real);
 if(!isAdmin()){$('#mv').parentElement.remove();$('#act').remove();$('#um')?.remove();$('#nv')?.remove()}
 showFound(m);fillSlots(real);
 const show=()=>{const j=judge(m);$('#sm').textContent=match(m);$('#cm').textContent=committee(m)=='نعم'?'🚨 محتاج لجنة '+reasons(m).join('، '):'';$('#rd').textContent=j.v?(j.diff!=null?`الفرق ${j.diff} | الاستهلاك ${j.c} | `:'')+j.v:''};show();
 const loc=()=>{if(r.lat)$('#loc').innerHTML=`<p>${r.lat}, ${r.lng} (دقة ${r.acc} م)</p>`+(navigator.onLine?`<iframe src="https://www.openstreetmap.org/export/embed.html?bbox=${r.lng-.003},${r.lat-.002},${+r.lng+.003},${+r.lat+.002}&marker=${r.lat},${r.lng}"></iframe>`:'')};loc();
 v.querySelectorAll('[data-k]').forEach(e=>e.oninput=()=>{const k=e.dataset.k;r[k]=e.type=='checkbox'?(e.checked?'1':''):e.value;if(k=='conv')r.toCard='';
  if(k=='conv'||e.type=='checkbox')return again();show();showFound(m)});
 v.querySelectorAll('[data-ph]').forEach(el=>el.onchange=async e=>{const f=e.target.files[0],x=el.dataset.ph;if(!f)return;ED.photos[x]=await shrink(f);again()});
 $('#gps').onclick=()=>{$('#loc').textContent='جاري تحديد الموقع…';navigator.geolocation.getCurrentPosition(p=>{r.lat=p.coords.latitude.toFixed(6);r.lng=p.coords.longitude.toFixed(6);r.acc=Math.round(p.coords.accuracy);loc()},()=>$('#loc').textContent='تعذر تحديد الموقع: شغّل الـ GPS.',{enableHighAccuracy:true,timeout:30000})};
 if($('#mv'))$('#mv').onchange=e=>{ED.unit=m.unit=e.target.value};
 if($('#act'))$('#act').onclick=()=>actions(real);
 if($('#um'))$('#um').onclick=async()=>{for(const x of M.filter(x=>x.merged==m.id)){x.merged='';await save(x)}meter(real);sync()};
 bindLinks(real);if($('#plus'))$('#plus').onclick=()=>linkSheet(real);
 $('#ok').onclick=async()=>{if((r.conv||r.ct)&&!pr&&!(r['url:rep']&&r['url:rep']!='-')&&!confirm('لسه مرفقتش محضر الفحص. تحفظ برضه؟'))return;$('#ok').disabled=true;try{
   for(const [x,p] of Object.entries(ED.photos)){if(p){await req(store('p',1).put(p,m.id+x));r['newPhoto'+x]=1}else{await req(store('p',1).delete(m.id+x));delete r['newPhoto'+x];r['url'+x]='-'}}
   const t=M.find(x=>x.id==real.id)||real;if(ED.unit!=t.unit){t.unit=ED.unit;t.moved=1}r.saved=1;delete r.draft;r.by=isAdmin()?'المسؤول':techName(localStorage.me);if(isAdmin())r.chk='تم';else delete r.chk;if(isAdmin()&&r.techId)r.rev='تمت';if(!isAdmin()){r.techId=localStorage.me;r.tech=techName(r.techId)}r.at=Date.now();t.r=r;await save(t)}
  catch(x){$('#ok').disabled=false;return alert('الحفظ فشل: '+x.message)}delete STASH[real.id];ED=null;location.hash=listHash;sync()}}

const changed=(before,now)=>{const n=String(now??'').trim();return n&&n!==String(before??'').trim()?n:''};
const row=m=>{const r=m.r,j=judge(m),code=m.d['كود المشترك']??'',k0=m.d['ثابت القياس']??'',p=periods(m),before=m.h?.at(-1),s1=changed(m.serial,r.serial),c1=changed(code,r.code),k1=changed(k0,r.k);return{'المعرف':m.id,'مدمج في':m.merged||'',...Object.fromEntries(Object.entries(m.d).map(([k,x])=>['الملف: '+k,x])),'البلد':m.unit,'كود المنطقة':m.d['منطقة']??'','اليومية':m.d['يومية']??'','قري':qura(m),'الفئة':m.cat,'الاسم':m.name,'العنوان':m.d['العنوان']??m.d['العنوان (قراءة آلية)']??'','رقم العداد المسجل':m.serial,'رقم العداد بعد التعديل':s1,'كود المشترك قبل التعديل':code,'كود المشترك بعد التعديل':c1,'ثابت القياس قبل التعديل':k0,'ثابت القياس بعد التعديل':k1,'اللي اتعدل':[s1&&'رقم العداد',c1&&'كود المشترك',k1&&'ثابت القياس'].filter(Boolean).join('، '),'عداد جديد':m.isNew?'نعم':'','كارت':isCard(m)?'نعم':'لا','تم المرور':done(m)?'نعم':'لا','الحالة':r.status||'','تاريخ المرور':r.at?new Date(r.at).toLocaleString('ar-EG'):'','رقم العداد على الطبيعة':r.serial||'','المطابقة':match(m),'القراءة السابقة':m.prev,'القراءة الحالية':r.reading??'','ثابت القياس':r.k||'','الفرق':j.diff??'','الاستهلاك':j.c??'','متوسط الاستهلاك':m.avg,'التقييم':j.v||'','الملاحظة (اختيارات)':r.obs||'','ملاحظات':r.note||'','الفني':r.tech||'','كود الفني':r.techId||'','مقروء':r.seen||'','عدّل بواسطة':r.by||'','نوع العداد':r.type||'','تمت المراجعة النهائية':r.chk||'','عدادات مربوطة':r.links||'','المربوط معاه':linked(m).map(x=>x.name+' ('+x.serial+')').join('، '),'الاسم الأصلي':m.name0||m.name,'الاسم بعد التعديل':r.nm||'','الفئة الأصلية':m.cat0||m.cat,'الفئة بعد التعديل':r.ct||'','مراجعة المسؤول':r.rev||'','مسند لفني':r.to||'','رقم العداد الفعلي':r.serial||'','القراءة الفعلية':r.reading??'','الملاحظة بعد التعديل':r.fix??'','نتيجة الملاحظة':r.solved||'','الموقع':r.lat?r.lat+','+r.lng:'','X':r.lng||'','Y':r.lat||'','رابط الصورة':r.url||'','المرحلة':GN[grp(m)],'محتاج لجنة':committee(m),'سبب اللجنة':reasons(m).join('، '),'نوع التحويل':r.conv||'','رقم العداد الجديد':r.cardNo||'','كود العداد الجديد':r.cardCode||'','قراءة أو رصيد العداد الجديد':r.cardBal||'','رقم الشريحة':r.sim||'','رابط صورة العداد الجديد':r['url:card']||'','عداد احتياطي':r.spare?'نعم':'','رقم العداد التاني':r.spareNo||'','بيانات العداد التاني من الشيت':r.spareNo&&lookup(m,r.spareNo)?info(lookup(m,r.spareNo)):'','قراءة العداد التاني':r.spareRead||'','رابط صورة الاحتياطي':r['url:spare']||'','التكرار':r.dup||'','نفس رقم العداد':where(sameSerial(m)),'نفس الاسم':where(sameName(m)),'تاريخ آخر مرور':lastAt(m)?day(lastAt(m)):'','تاريخ المرور السابق':before?day(before.at):'','قراءة المرور السابق':before?.reading??'','استهلاك المرور السابق':before?.cons??'','أيام الفترة':done(m)?p.at(-1).days:'','المتوسط اليومي':done(m)?p.at(-1).daily:'','سجل المرورات':p.map(x=>day(x.at)+': '+x.reading+' ('+x.status+')').join(' | ')}};
async function syncUrls(m,s){let n=0;for(const [x,col] of Object.entries(PH)){const u=s[col];
  if(u&&u!==m.r['url'+x]&&!m.r['newPhoto'+x]){m.r['url'+x]=u;await req(store('p',1).delete(m.id+x));n++}}
 if(n)await req(store('m',1).put(m));return n}
// تنزيل الصور الناقصة في الخلفية علشان تظهر حتى من غير نت
let fetching=false;
async function prefetch(){if(fetching||!navigator.onLine||!localStorage.pass)return;fetching=true;
 try{const have=new Set(await req(store('p').getAllKeys()));for(const m of M)for(const x of Object.keys(PH)){const u=m.r['url'+x];if(u&&u!='-'&&!have.has(m.id+x)){if(!navigator.onLine)return;await photoFor(m,x)}}}finally{fetching=false}}
addEventListener('click',e=>{const b=e.target.closest('[data-dl]');if(!b)return;const m=M.find(x=>x.id==b.dataset.id),a=document.createElement('a');
 a.href=b.closest('.photo').querySelector('img').src;a.download=[m.name,m.serial,m.unit,{':card':'العداد الجديد',':spare':'الاحتياطي',':rep':'محضر الفحص'}[b.dataset.dl]].filter(Boolean).join('_').replace(/[\\/:*?"<>|]/g,'-')+'.jpg';a.click()});
const photoHtml=(m,x,data)=>data?`<div class="photo"><div class="zoom"><img class="ph" src="${data}" onclick="this.classList.toggle('big')"></div><button data-dl="${x}" data-id="${esc(m.id)}">⬇ حمّل الصورة</button></div>`:'';
// لو الصورة متصورة من جهاز تاني: اعرض مكانها ونزّلها
function fillSlots(m){document.querySelectorAll('[data-slot]').forEach(async el=>{const x=el.dataset.slot;el.textContent=navigator.onLine?'⏳ بنزّل الصورة…':'الصورة هتظهر لما يكون فيه نت.';const p=await photoFor(m,x);if(p)el.innerHTML=photoHtml(m,x,p)+(ED?.id==m.id&&!done(m)?'':'');else if(navigator.onLine)el.textContent='تعذر تنزيل الصورة.'})}
let busy=false;
async function sync(){const url=SCRIPT_URL,key=localStorage.pass;if(!url||busy||!navigator.onLine)return;busy=true;
 const post=async b=>{const j=await(await fetch(url,{method:'POST',body:JSON.stringify({key,...b})})).json();if(j.error)throw Error(j.error);return j};
 try{let q;while((q=M.filter(m=>m.dirty).slice(0,40)).length){
   const one=q.find(m=>pending(m)!==undefined);if(one)q=[one];const x=one?pending(one):'';
   const times=q.map(m=>m.t),res=await post({rows:q.map(row),times,photo:one?await getPhoto(one.id+x):null,field:PH[x]});
   const no=new Set(res.rejected||[]);for(const m of q.filter(m=>no.has(m.id))){m.dirty=0;m.t=0;for(const k in PH)delete m.r['newPhoto'+k];await req(store('m',1).put(m))}
   if(no.size){alert('فيه '+no.size+' عداد متسجل قبل كده ومتغيرش. بلّغ المسؤول.');continue}
   for(let i=0;i<q.length;i++){const m=q[i];if(one){m.r['url'+x]=res.url;delete m.r['newPhoto'+x]}if(m.t==times[i]&&!one)m.dirty=0;await req(store('m',1).put(m))}}
  let changed=0;const F={'الحالة':'status','رقم العداد على الطبيعة':'serial','القراءة الحالية':'reading','ثابت القياس':'k','ملاحظات':'note','الملاحظة (اختيارات)':'obs','الملاحظة بعد التعديل':'fix','نتيجة الملاحظة':'solved','كود المشترك بعد التعديل':'code'};Object.assign(F,{'الفني':'tech','كود الفني':'techId','مقروء':'seen','عدّل بواسطة':'by','نوع العداد':'type','تمت المراجعة النهائية':'chk','الاسم بعد التعديل':'nm','الفئة بعد التعديل':'ct','مراجعة المسؤول':'rev','مسند لفني':'to','نوع التحويل':'conv','رقم العداد الجديد':'cardNo','كود العداد الجديد':'cardCode','قراءة أو رصيد العداد الجديد':'cardBal','رقم الشريحة':'sim','رقم العداد التاني':'spareNo','قراءة العداد التاني':'spareRead','التكرار':'dup','رابط الصورة':'url','رابط صورة العداد الجديد':'url:card','رابط صورة الاحتياطي':'url:spare','رابط تقرير الفحص':'url:rep','عدادات مربوطة':'links'});
  for(const s of (await post({pull:1})).rows){let m=M.find(x=>x.id==s['المعرف']);
   if(!m&&s['عداد جديد']=='نعم'){m={id:s['المعرف'],orig:s['البلد'],isNew:1,unit:s['البلد'],cat:s['الفئة'],card:s['كارت']=='نعم',name:String(s['الاسم']),serial:String(s['رقم العداد المسجل']),prev:s['القراءة السابقة'],avg:s['متوسط الاستهلاك']??'',d:{'العنوان':s['العنوان']},r:{},t:0};M.push(m)}if(m&&await syncUrls(m,s))changed++;if(!m||m.dirty||!(s.t>m.t))continue;changed++;
   for(const h in F)if(h in s)m.r[F[h]]=String(s[h]??'');if(s['البلد']&&s['البلد']!=m.unit){m.unit=s['البلد'];m.moved=1}if('مدمج في' in s)m.merged=s['مدمج في']||'';m.t=s.t;if(s['تم المرور']=='نعم'){m.r.saved=1;delete m.r.draft}if(s['Y']){m.r.lat=String(s['Y']);m.r.lng=String(s['X'])}applyOv(m);if('عداد احتياطي' in s)m.r.spare=s['عداد احتياطي']=='نعم'?'1':'';if(done(m))m.r.at=s.t;await req(store('m',1).put(m))}
  localStorage.last=new Date().toLocaleString('ar-EG');
  if(changed&&!/^#(m|n)\//.test(location.hash)&&!$('#sheet')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){const y=scrollY;render();scrollTo(0,y)}
  setTimeout(prefetch,100);
 }catch(e){console.warn(e);localStorage.last='فشلت المزامنة: '+e.message}busy=false;$('#title')&&header($('#title').textContent)}

async function loadMaster(key){
 const j=await(await fetch(SCRIPT_URL,{method:'POST',body:JSON.stringify({key,master:1})})).json();
 if(j.error)throw Error(j.error);
 localStorage.role=j.role||'admin';localStorage.names=JSON.stringify(j.names||{});localStorage.assign=JSON.stringify(j.assign||{});
 if(location.hash.startsWith('#m/')||location.hash.startsWith('#n/'))return;
 await importSheets(j.sheets)}
async function refresh(){if(!localStorage.pass||!navigator.onLine)return;
 try{await sync();await loadMaster(localStorage.pass);if(!location.hash||location.hash=='#')render()}catch(e){localStorage.last='فشل التحديث: '+e.message;if(!M.length)render()}}
function activate(t){const k=String(t).trim(),i=k.indexOf('#k=');localStorage.pass=i<0?k:decodeURIComponent(k.slice(i+3))}
function login(){header('تسجيل الدخول');$('#bell').hidden=true;
 const err=String(localStorage.last||'').startsWith('فشل')?localStorage.last:'';
 if(localStorage.pass&&!err){$('#v').innerHTML='<p>بحمّل العدادات… استنى شوية.</p>';return}
 $('#v').innerHTML=`<p class="tips">اكتب كلمة السر: بتاعة المسؤول أو بتاعة الفنيين.</p><input id="key" type="password" autocomplete="off"><button class="p" id="go" style="width:100%">دخول</button><p id="msg">${esc(err)}</p>`;
 $('#go').onclick=async()=>{const k=$('#key').value.trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));if(!k)return;const enter=()=>{localStorage.pass=k;localStorage.last='';location.hash='';render();sync()};
  if(!navigator.onLine){if(M.length&&k==localStorage.lastPass){localStorage.role=localStorage.lastRole||'admin';return enter()}return $('#msg').textContent='أول دخول بحساب جديد محتاج نت.'}
  $('#msg').textContent='ثانية…';try{await loadMaster(k);enter()}catch(e){$('#msg').textContent=e.message}}}
async function logout(){await sync();const n=M.filter(m=>m.dirty).length;
 if(!confirm(n?'فيه '+n+' عداد لسه ما اترفعوش. لو دخلت بحساب فني ممكن تعديلاتك عليهم تترفض. تخرج برضه؟':'تسجل خروج؟'))return;
 localStorage.lastPass=localStorage.pass;localStorage.lastRole=localStorage.role||'admin';for(const k of['pass','role','me','last'])localStorage.removeItem(k);location.hash='';render()}
function settings(){header('الإعدادات');$('#v').innerHTML=`<p class="res">داخل كـ: ${isAdmin()?'المسؤول':'فني — '+esc(techName(localStorage.me))}</p>
 <button class="p" id="sy">حدّث من الشيت</button> ${isAdmin()?'<button id="ex">نزّل شيت Excel بالصور</button>':''}<p id="msg">${esc(localStorage.last)}</p>${isAdmin()?`<button class="p" onclick="location.hash='ex'" style="width:100%;margin-bottom:6px">📄 تصدير التقارير (PDF / Excel)</button>`:''}${isAdmin()?`<button onclick="location.hash='del'" style="width:100%;margin-bottom:6px">🗑 المحذوفات</button>`:''}<button id="out" style="width:100%">🚪 تسجيل خروج (أو التبديل بين المسؤول والفني)</button>`;
 $('#sy').onclick=async()=>{$('#msg').textContent='جاري التحديث…';await refresh();if($('#msg'))$('#msg').textContent=localStorage.last||''};
 if($('#ex'))$('#ex').onclick=exportXlsx;$('#out').onclick=logout}

// تحديث: نت، ثم مزامنة (النسخة الاحتياطية)، ثم ملفات التطبيق الجديدة. بيانات الموبايل ما بتتمسحش
async function updateApp(){const b=$('#up'),say=t=>$('#stat').textContent=t;
 if(!navigator.onLine)return alert('مفيش نت. اتصل الأول وبعدين حدّث.');
 if(location.hash.startsWith('#m/')&&!confirm('لو فيه تعديلات في العداد ده لسه ما حفظتهاش هتضيع. تكمل؟'))return;
 b.disabled=true;
 try{if(!(await fetch('sw.js?'+Date.now(),{cache:'no-store'})).ok)throw Error('الموقع مش بيرد');
  say('⏳ 1/2 برفع شغلك على الشيت…');while(busy)await new Promise(k=>setTimeout(k,500));
  localStorage.last='';await sync();
  const n=M.filter(m=>m.dirty).length;if(n)throw Error(n+' عداد لسه ما اترفعش. '+(localStorage.last||''));
  say('⏳ 2/2 بنزّل التحديث…');
  for(const name of await caches.keys()){const c=await caches.open(name),urls=(await c.keys()).map(q=>q.url);await c.addAll(urls.map(u=>new Request(u,{cache:'reload'})))}
  await(await navigator.serviceWorker?.getRegistration())?.update();
  sessionStorage.updated='1';location.reload()}
 catch(e){b.disabled=false;alert('التحديث ما تمش، وشغلك محفوظ على الموبايل.\n'+e.message);header($('#title').textContent)}}

const o=indexedDB.open('meters');o.onupgradeneeded=()=>{const d=o.result;if(!d.objectStoreNames.contains('m'))d.createObjectStore('m',{keyPath:'id'});if(!d.objectStoreNames.contains('p'))d.createObjectStore('p')};
o.onsuccess=async()=>{if(document.readyState=='loading')await new Promise(k=>addEventListener('DOMContentLoaded',k));if(location.hash.startsWith('#k=')){activate(location.hash);history.replaceState(null,'',location.pathname)}db=o.result;M=await req(store('m').getAll());render();if(sessionStorage.updated){delete sessionStorage.updated;alert('✅ شغلك اترفع والتطبيق اتحدّث')}refresh()};
onhashchange=()=>{if(location.hash.startsWith('#k=')){activate(location.hash);history.replaceState(null,'',location.pathname);refresh()}closeSheet();render()};ononline=sync;setInterval(sync,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
