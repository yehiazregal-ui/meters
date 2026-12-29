// الصلاحيات والفنيين والإشعارات والترتيب
const isAdmin=()=>localStorage.role==='admin'||!localStorage.role;
const techName=id=>JSON.parse(localStorage.names||'{}')[id]||TEAM.find(t=>t.id==id)?.name||'';
const owners=v=>{const a=JSON.parse(localStorage.assign||'{}')[v];return a?(a=='none'?[]:String(a).split(',')):TEAM.filter(t=>t.v.includes(v)).map(t=>t.id)};
// مسؤولية العداد: الفني المحدد للعداد، ولو مفيش يبقى فنيين البلد
const mine=(m,id)=>m.r.to?m.r.to==id:owners(m.unit).includes(id);
const vList=id=>{if(id=='none')return units().filter(v=>!owners(v).length);const s=new Set(M.filter(m=>m.r.to==id&&!m.merged).map(m=>m.unit));return units().filter(v=>s.has(v)||owners(v).includes(id))};
const sees=(m,id)=>mine(m,id)||m.r.techId==id;
// النسبة: صفر لأقل من 1000 ومن غير الكارت
const share=id=>M.filter(m=>!m.merged&&!isCard(m)&&grp(m)=='0'&&(id=='none'?!m.r.to&&!owners(m.unit).length:mine(m,id)));
const techAll=id=>M.filter(m=>!m.merged&&(id=='none'?!m.r.to&&!owners(m.unit).length:mine(m,id)));
const techCard=id=>{const a=techAll(id);return`<button class="tile tech ${state(a)}" data-tech="${id}" onclick="location.hash='t/${id}'">${esc(id=='none'?'بلاد من غير فني':techName(id))}${bars(a)}</button>`};
const villageGrid=id=>'<div class="grid">'+villages().filter(x=>vList(id).includes(x.name)).map(x=>vTile(x,id=='none'?null:id)).join('')+'</div>';
function ranking(){const rows=TEAM.map(t=>{const p=prog(share(t.id)),mine=M.filter(m=>!m.merged&&done(m)&&m.r.techId==t.id),days=new Set(mine.map(m=>new Date(m.r.at).toDateString())).size;
  return{t,p,n:mine.length,speed:days?mine.length/days:0,care:mine.length?mine.filter(m=>m.r.note||m.r.obs).length/mine.length:0}});
 const top=Math.max(1,...rows.map(x=>x.speed));rows.forEach(x=>x.score=Math.round(x.p.p*.6+25*x.speed/top+15*x.care));return rows.sort((a,b)=>b.score-a.score||b.n-a.n)}
function cupPage(){header('ترتيب الفنيين');$('#v').innerHTML='<p>الدرجة: 60% نسبة الإنجاز، 25% السرعة (عدادات في اليوم)، 15% الملاحظات المسجلة.</p>'+ranking().map((x,i)=>`<div class="tips" style="background:#fff"><b>${x.n?['🥇','🥈','🥉'][i]||i+1:'—'} ${esc(techName(x.t.id))}</b> | ${x.score} درجة<small style="display:block">خلص ${x.p.n} من ${x.p.all} | سجل بنفسه ${x.n} | ${x.speed.toFixed(1)} في اليوم</small></div>`).join('')}
// المشكلة تفضل ظاهرة لحد ما بيانات العداد تتصلح أو نتيجتها تبقى «اتحلت»
const PROBLEMS=[['⚡ سرقة وتلاعب',m=>tamper(m)],['📋 محضر فحص ناقص',m=>(m.r.conv||m.r.ct)&&!(m.r['url:rep']&&m.r['url:rep']!='-')&&!m.r['newPhoto:rep']],['📉 قراءة أقل من السابقة',m=>judge(m).diff<0],['🚨 محتاج لجنة',m=>committee(m)=='نعم'],['🔒 مغلق / تعذر الوصول',m=>['المكان مغلق','تعذر الوصول'].includes(m.r.status)],['⚠ معطل أو توصيل خارج العداد',m=>['العداد معطل','توصيل خارج العداد'].includes(m.r.status)||/وصلة خارجية|محروق|الشاشة مطفية|محتاج تغيير/.test(m.r.obs)],['❓ رقم غير مطابق',m=>match(m)=='غير مطابق']];
const problem=m=>done(m)&&!m.merged&&m.r.solved!='اتحلت'&&PROBLEMS.some(p=>p[1](m));
const alerts=()=>{const L=M.filter(m=>problem(m)&&(isAdmin()||sees(m,localStorage.me)));return PROBLEMS.map(([t,f])=>[t,L.filter(f)]).filter(x=>x[1].length)};
const unread=()=>new Set(alerts().flatMap(x=>x[1]).filter(m=>!isAdmin()||m.r.seen!==sig(m))).size;
const sig=m=>[m.r.status,m.r.reading,m.r.note,m.r.obs].join('|');
function alertsPage(){header('مشاكل محتاجة حل');const A=alerts(),v=$('#v');
 v.innerHTML=A.length?(isAdmin()?'<p>اضغط على أي إشعار تختار تعمل فيه إيه.</p>':'<p>الإشعار بيختفي لما المشكلة تتحل.</p>')+A.map(([t,l])=>`<details open><summary class="res">${t} (${l.length})</summary>${l.map(m=>`<button class="tile back" data-al="${esc(m.id)}" style="width:100%;margin-bottom:6px;${isAdmin()&&m.r.seen===sig(m)?'opacity:.5':''}">${esc(m.name)}<small>${esc(m.unit)} | ${esc(m.serial)} | ${esc(m.r.status||'')}${isAdmin()&&m.r.seen===sig(m)?' | مقروء':''}</small></button>`).join('')}</details>`).join(''):'<p class="res">✅ مفيش مشاكل معلقة.</p>';
 v.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{const m=M.find(x=>x.id==b.dataset.al),end=async()=>{await save(m);closeSheet();alertsPage();sync()};
  if(!isAdmin())return location.hash='m/'+encodeURIComponent(m.id);
  sheet(`<b>${esc(m.name)}</b><button id="rd" style="width:100%;margin:6px 0">👁 علّمه كمقروء</button><button class="p" id="fx" style="width:100%;margin-bottom:6px">✅ تم تلافيه</button><button id="op" style="width:100%;margin-bottom:6px">افتح العداد</button>`);
  $('#rd').onclick=()=>{m.r.seen=sig(m);end()};$('#fx').onclick=()=>{m.r.solved='اتحلت';end()};$('#op').onclick=()=>{closeSheet();location.hash='m/'+encodeURIComponent(m.id)}})}
// توزيع البلاد على الفنيين
function assignSheet(v){if(!isAdmin())return;const cur=owners(v);
 sheet(`<b>«${esc(v)}» مع مين؟ (تقدر تختار أكتر من فني)</b><div class="grid">${TEAM.map(t=>`<label><input type="checkbox" data-t="${t.id}" style="width:auto" ${cur.includes(t.id)?'checked':''}> ${esc(techName(t.id))}</label>`).join('')}</div>
 <label><input type="checkbox" id="split" style="width:auto"> قسّم العدادات اللي لسه بينهم بالتساوي</label><button class="p" id="as" style="width:100%">حفظ التوزيع</button>`);
 $('#as').onclick=async()=>{const ids=[...$('#sheet').querySelectorAll('[data-t]:checked')].map(c=>c.dataset.t),split=$('#split').checked;$('#as').disabled=true;
  try{const j=await(await fetch(SCRIPT_URL,{method:'POST',body:JSON.stringify({key:localStorage.pass,assign:{v,id:ids.join(',')||'none'}})})).json();if(!j.assign)throw Error(j.error||'لازم تحدث Code.gs');localStorage.assign=JSON.stringify(j.assign);
   await sync();let n=0;for(const m of M.filter(m=>m.unit==v&&!m.merged)){const to=split&&ids.length>1&&!done(m)?ids[n++%ids.length]:ids.includes(m.r.to)||done(m)?m.r.to:'';if((to||'')!=(m.r.to||'')){m.r.to=to||'';await save(m)}}
   closeSheet();render();sync()}catch(e){alert('التوزيع محتاج نت: '+e.message);$('#as').disabled=false}}}

function reviewPage(){header('مراجعة شغل الفنيين');const L=M.filter(toReview).sort((a,b)=>b.r.at-a.r.at),ids=[...new Set(L.map(m=>m.r.techId))];
 $('#v').innerHTML=L.length?'<p>اضغط على العداد تفتحه، ولو دوست «حفظ» يتحسب متراجع. أو اضغط مطولًا واختار «تمت المراجعة» أو «مقروء».</p>'+ids.map(id=>{const l=L.filter(m=>m.r.techId==id);return`<details open><summary class="res">${esc(techName(id))} (${l.length})</summary>${l.map(m=>btn(m,' | '+esc(m.unit))).join('')}</details>`}).join(''):'<p class="res">✅ مفيش شغل فنيين مستني مراجعة.</p>'}
function chooseMe(){header('اختار اسمك');$('#v').innerHTML='<div class="grid">'+TEAM.map(t=>`<button class="tile" data-me="${t.id}">${esc(techName(t.id))}</button>`).join('')+'</div>';
 $('#v').querySelectorAll('[data-me]').forEach(b=>b.onclick=()=>{if(confirm('إنت '+b.textContent+'؟')){localStorage.me=b.dataset.me;render()}})}
function home(){header(isAdmin()?'الفنيين':techName(localStorage.me));
 const find='<button class="p" style="width:100%" onclick="location.hash=\'s\'">🔍 بحث في كل البلاد</button>',map='<p>اضغط على أي بلد في الخريطة:</p><div class="map"><img src="map.png" alt="خريطة المركز" id="map"></div><div id="pick"></div>';
 const p=prog(share(localStorage.me)),bad=unread();
 const warn=bad?`<button class="warn" onclick="location.hash='al'">🔔 عندك ${bad} عداد فيه مشكلة لسه ما اتحلتش</button>`:'';
 $('#v').innerHTML=isAdmin()?warn+find+'<p>اضغط على الفني تشوف بلاده، وضغطة مطولة تغير اسمه. وجوه أي مجموعة، ضغطة مطولة على البلد توزعها:</p><div class="grid">'+[...TEAM.map(t=>t.id),'none'].map(techCard).join('')+'</div>'+map+nextBox()
  :warn+find+`<p class="res">خلصت ${p.n} من ${p.all} (${p.p}%)</p><div class="bar"><i style="width:${p.p}%"></i></div>`+villageGrid(localStorage.me)+map;
 $('#map').onclick=tapMap}
async function readOnly(m){const got={};for(const x of Object.keys(PH))got[x]=await getPhoto(m.id+x);header(m.name);$('#v').innerHTML=`<p class="tips">🔒 العداد ده متسجل. لو فيه غلط بلّغ المسؤول.</p>${Object.keys(PH).map(x=>got[x]?photoHtml(m,x,got[x]):m.r['url'+x]&&m.r['url'+x]!='-'?`<div data-slot="${x}"></div>`:'').join('')}<p>${esc(m.unit)} | رقم ${esc(m.serial)}</p><p class="res">${esc(m.r.status||'تم المرور')}${m.r.reading?' | القراءة '+esc(m.r.reading):''}</p><p>${esc([m.r.obs,m.r.note].filter(Boolean).join(' | '))}</p><p>${esc(m.r.tech||'')}</p>`;$('#v').insertAdjacentHTML('beforeend','<h3>🔗 عدادات في نفس المكان</h3>'+linkList(m));bindLinks(m);fillSlots(m)}
// ضغطة مطولة على اسم الفني
async function rename(id){const name=prompt('اسم الفني الجديد',techName(id))?.trim();if(!name)return;
 try{const j=await(await fetch(SCRIPT_URL,{method:'POST',body:JSON.stringify({key:localStorage.pass,rename:{id,name}})})).json();if(j.error)throw Error(j.error);localStorage.names=JSON.stringify(j.names);render()}catch(e){alert('تغيير الاسم محتاج نت: '+e.message)}}
