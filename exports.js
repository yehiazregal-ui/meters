// تقارير المسؤول (PDF بالطباعة، وExcel) وقايمة المراجعة ✅
const num=m=>judge(m).diff;
const REPORTS={theft:['⚡ سرقة وتلاعب',m=>tamper(m)],committee:['🚨 عدادات محتاجة لجنة',m=>committee(m)=='نعم'],closed:['🔒 العدادات المغلقة',m=>m.r.status=='المكان مغلق'],card:['💳 اتحولت كارت',m=>m.r.conv=='كارت'],smart:['📶 اتحولت سمارت',m=>m.r.conv=='smart'],digital:['🔢 اتحولت ديجيتال',m=>m.r.conv=='ديجيتال'],big:['🏭 اتحولت لكبار',m=>m.r.conv=='كبار'],
 eng:['🛠 مرفوعة بالهندسة',m=>m.r.status=='مرفوع بالهندسة'],serial:['❓ رقم الشاسيه مختلف',m=>match(m)=='غير مطابق'],
 konst:['✖ ثابت ناقص أو محتاج تأكيد',m=>!isCard(m)&&(!m.r.k||String(m.r.obs||'').includes('الثابت محتاج تأكيد'))],diff:['± فرق في القراءة',m=>!!num(m)]};
const ORDER=['theft','eng','closed','card','smart','digital','big','serial','committee','diff','konst'];
// مجموعات: بالفئة، بالقرى، بالفني (اللي اتمر عليه بس)
const CATX=['مصالح','جهات','قوي','كبار'];
const inGroup=(m,k)=>{const [g,v]=k.split(':');return g=='cat'?m.cat==v:g=='q'?qura(m)==v:mine(m,v)};
const title=k=>{if(!k.includes(':'))return REPORTS[k][0].replace(/^\S+ /,'');const [g,v]=k.split(':');return g=='cat'?'عدادات '+v:g=='q'?'عدادات قري '+v:'عدادات '+techName(v)};
const classes=m=>ORDER.filter(k=>REPORTS[k][1](m)).map(title).join('، ');
const primary=m=>ORDER.find(k=>REPORTS[k][1](m));
const also=m=>ORDER.filter(k=>k!=primary(m)&&REPORTS[k][1](m)).map(title).join('، ');
const repList=k=>M.filter(m=>!m.merged&&done(m)&&(k.includes(':')?inGroup(m,k):primary(m)==k)).sort((a,b)=>k=='diff'?num(a)-num(b):a.unit.localeCompare(b.unit,'ar'));
// كشف الطباعة: المسجل على اليمين، واللي على الطبيعة على الشمال
const branch=m=>m.d['الحساب']??m.d['حساب / مرجع']??'';
const BEFORE=['الاسم','البلد','رقم الشاسيه','الكود','اليومية','المنطقة','الفرع / الحساب'];
const before=m=>[m.name,m.unit,m.serial,m.d['كود المشترك']??'',m.d['يومية']??'',m.d['منطقة']??'',branch(m)];
// لو الرقم الجديد متسجل عندنا باسم تاني، بياناته تتملى؛ وإلا تفضل فاضية للكتابة
const found=(m,no)=>{const x=no&&lookup(m,no);return x?[x.name,x.d['يومية']??'',x.d['منطقة']??'',branch(x)]:['','','','']};
const AFTER=['رقم الشاسيه الجديد','الاسم على المنظومة','اليومية','المنطقة','الفرع / الحساب'];
function kashf(k){const r=m=>m.r;
 if(k.includes(':'))return{after:['رقم الشاسيه على الطبيعة','نتيجة المرور','القراءة السابقة','القراءة الحالية','الفرق','التصنيف','الملاحظة'],row:m=>[r(m).serial||'',r(m).status||'',m.prev,r(m).reading??'',num(m)??'',classes(m),[r(m).obs,r(m).note].filter(Boolean).join(' | ')]};
 if(k=='theft')return{after:['التصنيف','الشاسيه على الطبيعة','نتيجة المرور','الملاحظة زي ما اتكتبت','الإجراء'],row:m=>[flags(m).join('، '),r(m).serial||'',r(m).status||'',[r(m).obs,r(m).note,r(m).fix].filter(Boolean).join(' | '),'']};
 if(k=='serial')return{after:[...AFTER,'نتيجة المرور','مراجعة المنظومة'],row:m=>[r(m).serial,...found(m,r(m).serial),r(m).status||'','']};
 if(['card','smart','digital','big'].includes(k))return{after:[...AFTER,'الكود الجديد','نتيجة المرور'],row:m=>[r(m).cardNo||'',...found(m,r(m).cardNo),r(m).cardCode||'',r(m).status||'']};
 if(k=='eng')return{after:['نتيجة المرور','سبب الرفع (فسخ / تصفية / عطل)','التسوية / التصفية'],row:m=>[r(m).status,'','']};
 if(k=='diff')return{after:['القراءة السابقة','القراءة الحالية','الفرق','الاستهلاك','المتوسط','مراجعة المنظومة'],row:m=>[m.prev,r(m).reading,(num(m)>0?'+':'')+num(m),judge(m).c,m.avg,'']};
 if(k=='konst')return{after:['الثابت المسجل بالمرور','الثابت الصحيح','نتيجة المرور'],row:m=>[r(m).k||'','',r(m).status||'']};
 return{after:['رقم الشاسيه على الطبيعة','نتيجة المرور','السبب / الملاحظة','الإجراء'],row:m=>[r(m).serial||'',r(m).status||'',[reasons(m).join('، '),r(m).obs,r(m).note].filter(Boolean).join(' | '),'']}}
function kashfPage(k){const L=repList(k),K=kashf(k),t='كشف '+title(k);header(t);
 $('#v').innerHTML=`<style>@page{size:A4 landscape;margin:8mm}</style><button class="p noprint" id="pr" style="width:100%">🖨 طباعة / حفظ PDF</button><h3>${t} — ${L.length} عداد — ${new Date().toLocaleDateString('ar-EG')}</h3><div class="kw"><table class="k"><thead><tr><th rowspan="2">م<th colspan="${BEFORE.length}">المسجل عندنا<th colspan="${K.after.length+(k.includes(':')?0:1)}">نتيجة المرور وعلى الطبيعة</tr><tr>${[...BEFORE,...K.after,...(k.includes(':')?[]:['حالات تانية'])].map(h=>`<th>${h}`).join('')}</tr></thead><tbody>${L.map((m,i)=>`<tr><td>${i+1}${[...before(m),...K.row(m),...(k.includes(':')?[]:[also(m)])].map(c=>`<td>${esc(c)}`).join('')}</tr>`).join('')}</tbody></table></div>`;
 $('#pr').onclick=()=>{document.title=t;print()}}
const basic=m=>{const r=m.r,o={'الاسم':m.name,'البلد':m.unit,'الفئة':m.cat,'رقم الشاسيه المسجل':m.serial,'رقم الشاسيه على الطبيعة':r.serial||'','كود المشترك':r.code||m.d['كود المشترك']||'','اليومية':m.d['يومية']??'','المنطقة':m.d['منطقة']??'','الفرع / الحساب':m.d['الحساب']??m.d['حساب / مرجع']??'','قري':qura(m),'نوع العداد':r.type||'','الحالة':r.status||'','التحويل':r.conv?'اتحول '+(r.conv=='smart'?'سمارت':r.conv):'','رقم العداد الجديد':r.cardNo||'','القراءة السابقة':m.prev,'القراءة الحالية':r.reading??'','الفرق':num(m)>0?'+'+num(m):num(m)??'','سبب اللجنة':reasons(m).join('، '),'الثابت':r.k||'','الملاحظة':[r.obs,r.note].filter(Boolean).join(' | '),'حالات تانية':classes(m)};return o};
const shots=m=>[['','صورة العداد'],[':card','العداد الجديد'],[':rep','محضر الفحص']].filter(([x])=>x==''||m.r.conv);
const repCard=(k,name)=>`<div class="tips" style="background:#fff"><b>${esc(name)} (${repList(k).length})</b><div class="grid"><button class="p" onclick="location.hash='sh/${k}'">🧾 كشف للطباعة</button><button onclick="location.hash='rep/${k}'">🖼 PDF بالصور</button><button data-x="${k}">📊 Excel</button></div></div>`;
const bindX=()=>$('#v').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await repXlsx(b.dataset.x)}catch(e){alert('فشل التصدير: '+e.message)}b.disabled=false});
function groupPage(g){header(g=='q'?'تصدير بالقرى':'تصدير بالفنيين');
 $('#v').innerHTML='<p>اللي اتمر عليه بس.</p><p id="msg"></p>'+(g=='q'?['١','٢'].map(q=>repCard('q:'+q,'قري '+q)):TEAM.map(t=>repCard('tech:'+t.id,'👷 '+techName(t.id)))).join('');bindX()}
function reportsPage(){header('تصدير التقارير');$('#v').innerHTML='<div class="grid"><button class="p" onclick="location.hash=\'exq\'">📍 تصدير بالقرى</button><button class="p" onclick="location.hash=\'ext\'">👷 تصدير بالفنيين</button></div><h3>حسب الفئة (اللي اتمر عليه بس)</h3><p id="msg"></p>'+CATX.map(c=>repCard('cat:'+c,'عدادات '+c)).join('')+'<h3>حسب النتيجة</h3><button class="p" id="vr" style="width:100%;margin-bottom:8px">📊 مرور عدادات قرى السنبلاوين (Excel)</button><p>كل عداد بيظهر في كشف واحد بس. لو ليه حالة تانية مكتوبة جنبه في «حالات تانية».</p>'+ORDER.map(k=>[k,REPORTS[k]]).map(([k,[t]])=>`<div class="tips" style="background:#fff"><b>${t} (${repList(k).length})</b><div class="grid"><button class="p" onclick="location.hash='sh/${k}'">🧾 كشف للطباعة</button><button onclick="location.hash='rep/${k}'">🖼 PDF بالصور</button><button data-x="${k}">📊 Excel</button></div></div>`).join('')+'';
 $('#vr').onclick=async()=>{$('#vr').disabled=true;try{await villageReport()}catch(e){$('#msg').textContent='فشل التصدير: '+e.message}$('#vr').disabled=false};
 bindX()}
async function pdfPage(k){const L=repList(k),t=title(k);header(t);
 $('#v').innerHTML=`<div class="noprint"><button class="p" id="pr" style="width:100%" disabled>بجهز الصور…</button><p>من شاشة الطباعة اختار «حفظ كملف PDF».</p></div><h2>${t} — ${L.length} عداد — ${new Date().toLocaleDateString('ar-EG')}</h2>`+L.map((m,i)=>`<section class="card"><b>${i+1}. ${esc(m.name)}</b><table>${Object.entries(basic(m)).filter(x=>x[0]!='الاسم'&&x[1]!=='').map(([a,b])=>`<tr><th>${a}<td>${esc(b)}</tr>`).join('')}</table><div class="shots" data-i="${i}"></div></section>`).join('');
 const at=location.hash;for(let i=0;i<L.length;i++){for(const [x,label] of shots(L[i])){const p=await photoFor(L[i],x);if(location.hash!=at)return;const box=document.querySelector(`.shots[data-i="${i}"]`);if(p)box.insertAdjacentHTML('beforeend',`<figure><img src="${p}"><figcaption>${label}</figcaption></figure>`);else if(x=='')box.insertAdjacentHTML('beforeend','<small>مفيش صورة للعداد</small>')}$('#pr').textContent=`بجهز الصور… ${i+1} من ${L.length}`}
 const b=$('#pr');b.disabled=false;b.textContent='🖨 حفظ PDF';b.onclick=()=>{document.title=t;print()}}
async function repXlsx(k){const L=repList(k);if(!L.length)return alert('مفيش عدادات في التقرير ده.');
 const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('التقرير',{views:[{rightToLeft:true,state:'frozen',ySplit:1}]}),H=Object.keys(basic(L[0])),P=['صورة العداد','العداد الجديد','محضر الفحص'];
 ws.columns=[...H,...P].map(h=>({header:h,width:h=='الاسم'||h=='الملاحظة'?30:17}));headRow(ws.getRow(1));
 for(const [n,m] of L.entries()){$('#msg').textContent=`بجهز… ${n+1} من ${L.length}`;const row=ws.addRow(Object.values(basic(m)));
  for(const [x,label] of shots(m)){const p=await photoFor(m,x);if(p){row.height=90;ws.addImage(wb.addImage({base64:p,extension:'jpeg'}),{tl:{col:H.length+P.indexOf(label),row:row.number-1},ext:{width:115,height:115}})}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download=title(k)+'_'+new Date().toISOString().slice(0,10)+'.xlsx';a.click();$('#msg').textContent='الملف نزل ✅'}
const unchecked=()=>M.filter(m=>done(m)&&!m.merged&&m.r.chk!='تم');
function checkPage(){header('مراجعة العدادات اللي اتمر عليها');const L=unchecked().sort((a,b)=>a.unit.localeCompare(b.unit,'ar'));
 $('#v').innerHTML=`<p>افتح العداد وعدّل ودوس حفظ، أو دوس «تم المرور». وباقي ${L.length}.</p><input id="cq" placeholder="دور باسم أو رقم أو بلد"><div id="cl"></div>`;
 const draw=()=>{const q=norm($('#cq').value),F=L.filter(m=>m.r.chk!='تم'&&norm(m.name+' '+m.serial+' '+m.unit).includes(q));
  $('#cl').innerHTML=F.slice(0,60).map(m=>btn(m,' | '+esc(m.unit))+`<button data-ck="${esc(m.id)}" style="width:100%;margin-bottom:14px">✔ تم المرور</button>`).join('')||'<p class="res">✅ خلصتهم كلهم.</p>';
  $('#cl').querySelectorAll('[data-ck]').forEach(b=>b.onclick=async()=>{const m=M.find(x=>x.id==b.dataset.ck);m.r.chk='تم';await save(m);const y=scrollY;draw();scrollTo(0,y);header('مراجعة العدادات اللي اتمر عليها');sync()})};
 $('#cq').oninput=draw;draw()}
