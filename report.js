// الصورة من الموبايل، ولو متصورة من موبايل فني تتسحب من Drive
async function photoFor(m,x){let p=await getPhoto(m.id+x);const url=m.r['url'+x]=='-'?'':m.r['url'+x];
 if(!p&&url&&navigator.onLine){try{const j=await(await fetch(SCRIPT_URL,{method:'POST',signal:AbortSignal.timeout(30000),body:JSON.stringify({key:localStorage.pass,getPhoto:url})})).json();if(j.photo){p=j.photo;await req(store('p',1).put(p,m.id+x))}}catch(e){console.warn(e)}}
 return p}
const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
const box={top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}};
const headRow=r=>r.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill=fill('FFF4510B');c.border=box;c.alignment={horizontal:'center',vertical:'middle',wrapText:true}});
async function exportXlsx(){const msg=t=>{const e=$('#msg');if(e)e.textContent=t};
 const wb=new ExcelJS.Workbook(),view={rightToLeft:true,state:'frozen',ySplit:1},add=n=>wb.addWorksheet(n,{views:[view]});
 const live=M.filter(m=>!m.merged),D=live.filter(done),imgs=new Map();
 const image=async(m,x)=>{const k=m.id+x;if(!imgs.has(k)){const p=await photoFor(m,x);imgs.set(k,p?wb.addImage({base64:p,extension:'jpeg'}):null)}return imgs.get(k)};
 const put=(ws,id,col,row)=>{if(id!=null){ws.getRow(row).height=90;ws.addImage(id,{tl:{col,row:row-1},ext:{width:120,height:115}})}};
 // ١) المرور: كل البيانات
 const all=add('المرور'),H=Object.keys(row(M[0]));all.columns=[...H,'الصورة','صورة العداد الجديد','صورة الاحتياطي','محضر الفحص'].map(h=>({header:h,width:18}));headRow(all.getRow(1));
 let n=0;for(const m of M){if(++n%100==0)msg('بجهز الملف… '+n+' من '+M.length);const x=all.addRow(Object.values(row(m)));let i=0;for(const s of Object.keys(PH))put(all,await image(m,s),H.length+i++,x.number)}
 // ٢) تقرير المرور
 const rp=add('تقرير المرور'),K=['الاسم','البلد','رقم العداد المسجل','متوسط الاستهلاك','الحالة','القراءة الحالية','محتاج لجنة','الفني','الملاحظة (اختيارات)','ملاحظات','تاريخ المرور'];
 rp.columns=K.map(k=>({header:k,width:k=='ملاحظات'?40:18}));headRow(rp.getRow(1));D.forEach(m=>{const x=row(m);rp.addRow(K.map(k=>x[k]))});
 // ٣) الخلاصة: الأصلي ثم المعدل (متظلل)
 const s=add('الخلاصة'),C=['م','الاسم','البلد','البلد بعد التعديل','اليومية','كود المشترك','الكود بعد التعديل','رقم العداد','رقم العداد بعد التعديل','ثابت القياس','الثابت بعد التعديل','متوسط الاستهلاك','القراءة السابقة','القراءة الحالية','الفرق','الحالة','الملاحظة','لجنة','الفني','الصورة','محضر الفحص'];
 const after=[4,7,9,11];s.columns=C.map(h=>({header:h,width:h=='الاسم'||h=='الملاحظة'?32:h=='م'?6:h=='الصورة'||h=='محضر الفحص'?18:15}));headRow(s.getRow(1));after.forEach(c=>s.getRow(1).getCell(c).fill=fill('FF555555'));
 n=0;for(const m of D){const r=m.r,j=judge(m),code=m.d['كود المشترك']??'',k0=m.d['ثابت القياس']??'',moved=m.orig&&m.orig!=m.unit?m.unit:'';
  const ser=r.conv&&r.cardNo?r.cardNo+' ('+r.conv+')':changed(m.serial,r.serial),cd=r.conv&&r.cardCode?r.cardCode:changed(code,r.code),k1=changed(k0,r.k);
  const x=s.addRow([++n,m.name,m.orig||m.unit,moved,m.d['يومية']??'',code,cd,m.serial,ser,k0,k1,m.avg,m.prev,r.reading??'',j.diff??'',r.status||'',[r.obs,r.note].filter(Boolean).join(' | '),committee(m)=='نعم'?'لجنة':'لا',r.tech||'','']);
  x.eachCell({includeEmpty:true},c=>{c.border=box;c.alignment={vertical:'middle',wrapText:true}});
  after.forEach(c=>{const a=x.getCell(c);a.fill=fill('FFE4E4E4');if(a.value){a.font={bold:true,color:{argb:'FFD00000'}};x.getCell(c-1).font={color:{argb:'FFD00000'}}}});
  put(s,await image(m,'')??await image(m,':card'),C.length-2,x.number);put(s,await image(m,':rep'),C.length-1,x.number)}
 statsSheet(wb.addWorksheet('الإحصائية',{views:[{rightToLeft:true}]}),live,D);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download='مرور_السنبلاوين_'+new Date().toISOString().slice(0,10)+'.xlsx';a.click();msg('الملف نزل ✅')}
function statsSheet(ws,live,D){ws.columns=[46,18,18,18,18].map(width=>({width}));
 const title=t=>{ws.addRow([]);const r=ws.addRow([t]);ws.mergeCells(r.number,1,r.number,5);r.getCell(1).font={bold:true,size:14,color:{argb:'FFFFFFFF'}};r.getCell(1).fill=fill('FF222A35');r.height=22};
 const line=(a,head)=>{const r=ws.addRow(a);r.eachCell(c=>{c.border=box;c.alignment={horizontal:'center',wrapText:true}});if(head)headRow(r);return r};
 const pc=(a,b)=>b?Math.round(a*100/b)+'%':'0%',count=f=>D.filter(f).length,st=(...x)=>m=>x.includes(m.r.status);
 ws.addRow(['تقرير إنجاز المرور على عدادات مركز السنبلاوين']).font={bold:true,size:18,color:{argb:'FFF4510B'}};ws.addRow(['حتى تاريخ '+new Date().toLocaleDateString('ar-EG')]);
 const T=live.filter(m=>!isCard(m)&&grp(m)=='0'&&!m.isNew),zero=T.filter(m=>m.avg===0||m.avg==='0'),low=T.filter(m=>+m.avg>0);
 title('المستهدف: من صفر لأقل من 1000 (من غير الكارت)');line(['الفئة','المستهدف','اتفحص','لسه','نسبة الإنجاز'],1);
 for(const [t,l] of [['استهلاك صفر',zero],['استهلاك من 1 لأقل من 1000',low],['الإجمالي',T]]){const d=l.filter(done).length;line([t,l.length,d,l.length-d,pc(d,l.length)])}
 title('قبل المرور وبعده (عدادات الصفر اللي اتفحصت)');line(['البيان','قبل المرور','بعد المرور'],1);
 const Z=zero.filter(done),work=Z.filter(m=>judge(m).c>0).length;
 line(['عدادات ظهر عليها استهلاك',0,work]);line(['عدادات لسه صفر أو من غير قراءة',Z.length,Z.length-work]);
 const kwh=Math.round(D.reduce((t,m)=>t+Math.max(0,judge(m).c||0),0));
 title('الاستهلاك اللي ظهر من قراءات المرور (تقديري)');line(['إجمالي ك.و.س (فرق القراءتين × الثابت)',kwh]);
 title('اللي اتصحح واتضاف');line(['البيان','العدد'],1);
 [['أرقام عدادات اتصححت',count(m=>changed(m.serial,m.r.serial))],['أكواد مشتركين اتصححت',count(m=>changed(m.d['كود المشترك'],m.r.code))],['ثوابت قياس اتسجلت',count(m=>changed(m.d['ثابت القياس'],m.r.k))],['عدادات اتنقلت لبلدها الصح',live.filter(m=>m.orig&&m.orig!=m.unit).length],['عدادات جديدة اتضافت',live.filter(m=>m.isNew).length],['عدادات مكررة اتدمجت',M.filter(m=>m.merged&&m.merged!='محذوف').length],['عدادات اتمسحت',M.filter(m=>m.merged=='محذوف').length],['اتحولت Smart',count(m=>m.r.conv=='smart')],['اتحولت كارت',count(m=>m.r.conv=='كارت')],['اتحولت لكبار',count(m=>m.r.conv=='كبار')]].forEach(x=>line(x));
 title('حالات المرور');line(['الحالة','العدد','منها اتحلت','منها لسه'],1);
 const solved=m=>m.r.solved=='اتحلت';
 [...ST,''].forEach(t=>{const l=D.filter(m=>(m.r.status||'')==t);if(l.length){const y=l.filter(solved).length;t==ST[0]||!t?line([t||'من غير حالة',l.length]):line([t,l.length,y,l.length-y])}});
 line(['محتاج لجنة',count(m=>committee(m)=='نعم')]);line(['رقم العداد غير مطابق',count(m=>match(m)=='غير مطابق')]);line(['عليه ملاحظة',count(m=>m.r.obs||m.r.note)]);
 title('أداء الفنيين');line(['الفني','المستهدف','اتفحص','لسه','النسبة'],1);
 TEAM.forEach(t=>{const p=prog(share(t.id));line([techName(t.id),p.all,p.n,p.all-p.n,p.p+'%'])});
 const G=M.filter(m=>m.merged&&m.merged!='محذوف');if(G.length){title('العدادات المكررة اللي اتدمجت');line(['الاسم المدمج','رقمه','اتدمج في','رقمه'],1);G.forEach(b=>{const a=M.find(x=>x.id==b.merged)||{};line([b.name,b.serial,a.name,a.serial])})}}
