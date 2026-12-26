// الصلاحيات والفنيين والإشعارات والترتيب
const isAdmin=()=>localStorage.role==='admin'||!localStorage.role;
const techName=id=>JSON.parse(localStorage.names||'{}')[id]||TEAM.find(t=>t.id==id)?.name||'';
const freeVillages=()=>{const u=new Set(TEAM.flatMap(t=>t.v));return units().filter(v=>!u.has(v))};
const vList=id=>id=='none'?freeVillages():TEAM.find(t=>t.id==id)?.v||[];
// النسبة: صفر لأقل من 1000 ومن غير الكارت
const share=id=>{const s=new Set(vList(id));return M.filter(m=>!m.merged&&s.has(m.unit)&&!isCard(m)&&grp(m)=='0')};
const techCard=id=>{const l=share(id),p=prog(l);return`<button class="tile tech ${p.all&&p.n==p.all?'done':p.n?'part':''}" data-tech="${id}" onclick="location.hash='t/${id}'">${esc(id=='none'?'بلاد من غير فني':techName(id))}<small>${p.n} من ${p.all} (${p.p}%)</small><div class="bar"><i style="width:${p.p}%"></i></div></button>`};
const villageGrid=id=>'<div class="grid">'+villages().filter(x=>vList(id).includes(x.name)).map(vTile).join('')+'</div>';
function ranking(){const rows=TEAM.map(t=>{const p=prog(share(t.id)),mine=M.filter(m=>!m.merged&&done(m)&&m.r.techId==t.id),days=new Set(mine.map(m=>new Date(m.r.at).toDateString())).size;
  return{t,p,n:mine.length,speed:days?mine.length/days:0,care:mine.length?mine.filter(m=>m.r.note||m.r.obs).length/mine.length:0}});
 const top=Math.max(1,...rows.map(x=>x.speed));rows.forEach(x=>x.score=Math.round(x.p.p*.6+25*x.speed/top+15*x.care));return rows.sort((a,b)=>b.score-a.score||b.n-a.n)}
function cupPage(){header('ترتيب الفنيين');$('#v').innerHTML='<p>الدرجة: 60% نسبة الإنجاز، 25% السرعة (عدادات في اليوم)، 15% الملاحظات المسجلة.</p>'+ranking().map((x,i)=>`<div class="tips" style="background:#fff"><b>${x.n?['🥇','🥈','🥉'][i]||i+1:'—'} ${esc(techName(x.t.id))}</b> | ${x.score} درجة<small style="display:block">خلص ${x.p.n} من ${x.p.all} | سجل بنفسه ${x.n} | ${x.speed.toFixed(1)} في اليوم</small></div>`).join('')}
// المشكلة تفضل ظاهرة لحد ما بيانات العداد تتصلح أو نتيجتها تبقى «اتحلت»
const PROBLEMS=[['📉 قراءة أقل من السابقة',m=>judge(m).diff<0],['🚨 محتاج لجنة',m=>committee(m)=='نعم'],['🔒 مغلق / تعذر الوصول',m=>['المكان مغلق','تعذر الوصول'].includes(m.r.status)],['⚠ معطل أو توصيل خارج العداد',m=>['العداد معطل','توصيل خارج العداد'].includes(m.r.status)||/وصلة خارجية|محروق|الشاشة مطفية|محتاج تغيير/.test(m.r.obs)],['❓ رقم غير مطابق',m=>match(m)=='غير مطابق']];
const problem=m=>done(m)&&!m.merged&&m.r.solved!='اتحلت'&&PROBLEMS.some(p=>p[1](m));
const alerts=()=>{const L=M.filter(problem);return PROBLEMS.map(([t,f])=>[t,L.filter(f)]).filter(x=>x[1].length)};
function alertsPage(){header('مشاكل محتاجة حل');const A=alerts();
 $('#v').innerHTML=A.length?'<p>افتح العداد وصلّح بياناته، أو اختار «نتيجة الملاحظة: اتحلت» واضغط حفظ.</p>'+A.map(([t,l])=>`<details open><summary class="res">${t} (${l.length})</summary>${l.map(m=>btn(m,' | '+m.unit+(m.r.tech?' | '+esc(m.r.tech):''))).join('')}</details>`).join(''):'<p class="res">✅ مفيش مشاكل معلقة.</p>'}
function chooseMe(){header('اختار اسمك');$('#v').innerHTML='<div class="grid">'+TEAM.map(t=>`<button class="tile" data-me="${t.id}">${esc(techName(t.id))}</button>`).join('')+'</div>';
 $('#v').querySelectorAll('[data-me]').forEach(b=>b.onclick=()=>{if(confirm('إنت '+b.textContent+'؟')){localStorage.me=b.dataset.me;render()}})}
function home(){header(isAdmin()?'الفنيين':techName(localStorage.me));
 const find='<button class="p" style="width:100%" onclick="location.hash=\'s\'">🔍 بحث في كل البلاد</button>',map='<p>اضغط على أي بلد في الخريطة:</p><div class="map"><img src="map.png" alt="خريطة المركز" id="map"></div><div id="pick"></div>';
 const p=prog(share(localStorage.me));
 const bad=isAdmin()?new Set(alerts().flatMap(x=>x[1])).size:0;
 $('#v').innerHTML=isAdmin()?(bad?`<button class="warn" onclick="location.hash='al'">🔔 عندك ${bad} عداد فيه مشكلة لسه ما اتحلتش</button>`:'')+find+'<p>اضغط على الفني تشوف بلاده، وضغطة مطولة تغير اسمه:</p><div class="grid">'+[...TEAM.map(t=>t.id),'none'].map(techCard).join('')+'</div>'+map+nextBox()+'<button onclick="location.hash=\'imp\'">📥 شغل الفنيين من الواتس</button>'
  :find+`<p class="res">خلصت ${p.n} من ${p.all} (${p.p}%)</p><div class="bar"><i style="width:${p.p}%"></i></div>`+villageGrid(localStorage.me)+map;
 $('#map').onclick=tapMap}
function readOnly(m,photo){header(m.name);$('#v').innerHTML=`<p class="tips">🔒 العداد ده متسجل. لو فيه غلط بلّغ المسؤول.</p>${photo?`<img class="ph" src="${photo}">`:''}<p>${esc(m.unit)} | رقم ${esc(m.serial)}</p><p class="res">${esc(m.r.status||'تم المرور')}${m.r.reading?' | القراءة '+esc(m.r.reading):''}</p><p>${esc([m.r.obs,m.r.note].filter(Boolean).join(' | '))}</p><p>${esc(m.r.tech||'')}</p>`}
// ضغطة مطولة على اسم الفني
async function rename(id){const name=prompt('اسم الفني الجديد',techName(id))?.trim();if(!name)return;
 try{const j=await(await fetch(SCRIPT_URL,{method:'POST',body:JSON.stringify({key:localStorage.pass,rename:{id,name}})})).json();if(j.error)throw Error(j.error);localStorage.names=JSON.stringify(j.names);render()}catch(e){alert('تغيير الاسم محتاج نت: '+e.message)}}
