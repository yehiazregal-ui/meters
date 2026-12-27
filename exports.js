// تقارير المسؤول (PDF بالطباعة، وExcel) وقايمة المراجعة ✅
const num=m=>judge(m).diff;
const REPORTS={committee:['🚨 عدادات محتاجة لجنة',m=>committee(m)=='نعم'],closed:['🔒 العدادات المغلقة',m=>m.r.status=='المكان مغلق'],card:['💳 اتحولت كارت',m=>m.r.conv=='كارت'],smart:['📶 اتحولت سمارت',m=>m.r.conv=='smart'],digital:['🔢 اتحولت ديجيتال',m=>m.r.conv=='ديجيتال'],big:['🏭 اتحولت لكبار',m=>m.r.conv=='كبار'],
 eng:['🛠 مرفوعة بالهندسة',m=>m.r.status=='مرفوع بالهندسة'],serial:['❓ رقم الشاسيه مختلف',m=>match(m)=='غير مطابق'],
 konst:['✖ ثابت ناقص أو محتاج تأكيد',m=>!isCard(m)&&(!m.r.k||String(m.r.obs||'').includes('الثابت محتاج تأكيد'))],diff:['± فرق في القراءة',m=>!!num(m)]};
const repList=k=>M.filter(m=>!m.merged&&done(m)&&REPORTS[k][1](m)).sort((a,b)=>k=='diff'?num(a)-num(b):a.unit.localeCompare(b.unit,'ar'));
const basic=m=>{const r=m.r,o={'الاسم':m.name,'البلد':m.unit,'الفئة':m.cat,'رقم الشاسيه المسجل':m.serial,'رقم الشاسيه على الطبيعة':r.serial||'','كود المشترك':r.code||m.d['كود المشترك']||'','اليومية':m.d['يومية']??'','المنطقة':m.d['منطقة']??'','الفرع / الحساب':m.d['الحساب']??m.d['حساب / مرجع']??'','قري':qura(m),'نوع العداد':r.type||'','الحالة':r.status||'','التحويل':r.conv?'اتحول '+(r.conv=='smart'?'سمارت':r.conv):'','رقم العداد الجديد':r.cardNo||'','القراءة السابقة':m.prev,'القراءة الحالية':r.reading??'','الفرق':num(m)>0?'+'+num(m):num(m)??'','سبب اللجنة':reasons(m).join('، '),'الثابت':r.k||'','الملاحظة':[r.obs,r.note].filter(Boolean).join(' | ')};return o};
const shots=m=>[['','صورة العداد'],[':card','العداد الجديد'],[':rep','محضر الفحص']].filter(([x])=>x==''||m.r.conv);
function reportsPage(){header('تصدير التقارير');$('#v').innerHTML=Object.entries(REPORTS).map(([k,[t]])=>`<div class="tips" style="background:#fff"><b>${t} (${repList(k).length})</b><div class="grid"><button class="p" onclick="location.hash='rep/${k}'">📄 PDF</button><button data-x="${k}">📊 Excel</button></div></div>`).join('')+'<p id="msg"></p>';
 $('#v').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await repXlsx(b.dataset.x)}catch(e){$('#msg').textContent='فشل التصدير: '+e.message}b.disabled=false})}
async function pdfPage(k){const L=repList(k),t=REPORTS[k][0].replace(/^\S+ /,'');header(t);
 $('#v').innerHTML=`<div class="noprint"><button class="p" id="pr" style="width:100%" disabled>بجهز الصور…</button><p>من شاشة الطباعة اختار «حفظ كملف PDF».</p></div><h2>${t} — ${L.length} عداد — ${new Date().toLocaleDateString('ar-EG')}</h2>`+L.map((m,i)=>`<section class="card"><b>${i+1}. ${esc(m.name)}</b><table>${Object.entries(basic(m)).filter(x=>x[0]!='الاسم'&&x[1]!=='').map(([a,b])=>`<tr><th>${a}<td>${esc(b)}</tr>`).join('')}</table><div class="shots" data-i="${i}"></div></section>`).join('');
 const at=location.hash;for(let i=0;i<L.length;i++){for(const [x,label] of shots(L[i])){const p=await photoFor(L[i],x);if(location.hash!=at)return;const box=document.querySelector(`.shots[data-i="${i}"]`);if(p)box.insertAdjacentHTML('beforeend',`<figure><img src="${p}"><figcaption>${label}</figcaption></figure>`);else if(x=='')box.insertAdjacentHTML('beforeend','<small>مفيش صورة للعداد</small>')}$('#pr').textContent=`بجهز الصور… ${i+1} من ${L.length}`}
 const b=$('#pr');b.disabled=false;b.textContent='🖨 حفظ PDF';b.onclick=()=>{document.title=t;print()}}
async function repXlsx(k){const L=repList(k);if(!L.length)return alert('مفيش عدادات في التقرير ده.');
 const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('التقرير',{views:[{rightToLeft:true,state:'frozen',ySplit:1}]}),H=Object.keys(basic(L[0])),P=['صورة العداد','العداد الجديد','محضر الفحص'];
 ws.columns=[...H,...P].map(h=>({header:h,width:h=='الاسم'||h=='الملاحظة'?30:17}));headRow(ws.getRow(1));
 for(const [n,m] of L.entries()){$('#msg').textContent=`بجهز… ${n+1} من ${L.length}`;const row=ws.addRow(Object.values(basic(m)));
  for(const [x,label] of shots(m)){const p=await photoFor(m,x);if(p){row.height=90;ws.addImage(wb.addImage({base64:p,extension:'jpeg'}),{tl:{col:H.length+P.indexOf(label),row:row.number-1},ext:{width:115,height:115}})}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download=REPORTS[k][0].replace(/^\S+ /,'')+'_'+new Date().toISOString().slice(0,10)+'.xlsx';a.click();$('#msg').textContent='الملف نزل ✅'}
const unchecked=()=>M.filter(m=>done(m)&&!m.merged&&m.r.chk!='تم');
function checkPage(){header('مراجعة العدادات اللي اتمر عليها');const L=unchecked().sort((a,b)=>a.unit.localeCompare(b.unit,'ar'));
 $('#v').innerHTML=`<p>افتح العداد وعدّل ودوس حفظ، أو دوس «تم المرور». وباقي ${L.length}.</p><input id="cq" placeholder="دور باسم أو رقم أو بلد"><div id="cl"></div>`;
 const draw=()=>{const q=norm($('#cq').value),F=L.filter(m=>m.r.chk!='تم'&&norm(m.name+' '+m.serial+' '+m.unit).includes(q));
  $('#cl').innerHTML=F.slice(0,60).map(m=>btn(m,' | '+esc(m.unit))+`<button data-ck="${esc(m.id)}" style="width:100%;margin-bottom:14px">✔ تم المرور</button>`).join('')||'<p class="res">✅ خلصتهم كلهم.</p>';
  $('#cl').querySelectorAll('[data-ck]').forEach(b=>b.onclick=async()=>{const m=M.find(x=>x.id==b.dataset.ck);m.r.chk='تم';await save(m);const y=scrollY;draw();scrollTo(0,y);header('مراجعة العدادات اللي اتمر عليها');sync()})};
 $('#cq').oninput=draw;draw()}
