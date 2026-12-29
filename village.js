// تقرير «مرور عدادات قرى السنبلاوين»
const VC={head:'FF1F3864',b:'FFDCE6F2',a:'FFFCE4D6',red:'FFD00000'};
const V_CATS=['مصالح','قوي','جهات','كبار'];
const acct=m=>String(m.d['الحساب']??m.d['حساب / مرجع']??'').split('/');
const inRep=m=>!m.merged&&(!isCard(m)||m.r.conv=='كارت');
const newType=m=>({'كارت':'كارت','smart':'سمارت','ديجيتال':'ديجيتال','كبار':'كبار'})[m.r.conv]||'';
const chg=(a,b)=>changed(a,b);
const theft=m=>tamper(m);
const notes=m=>[m.r.status,m.r.obs,m.r.note,m.r.fix].filter(Boolean).join(' | ');
const spareDup=m=>[linked(m).length?'له عداد بديل / مرتبط: '+linked(m).map(x=>x.serial||x.name).join('، '):'',m.r.spare&&m.r.spareNo?'احتياطي: '+m.r.spareNo:'',m.r.dup&&m.r.dup!='مش مكرر'?m.r.dup:sameSerial(m).length?'رقم الشاسيه مكرر':''].filter(Boolean).join(' | ');
const noSerial=m=>!(+m.serial>999);
function drawChart(type,title,labels,series){const c=document.createElement('canvas');c.width=900;c.height=480;const g=c.getContext('2d'),col=['#f4510b','#9aa0a6','#1f3864','#2e7d32','#c00000','#f9a825','#1565c0','#7b1fa2'];
 g.fillStyle='#fff';g.fillRect(0,0,900,480);g.direction='rtl';g.textAlign='center';g.fillStyle='#1f3864';g.font='bold 26px Tahoma';g.fillText(title,450,36);g.font='18px Tahoma';
 if(type=='donut'){const v=series[0].v,sum=v.reduce((a,b)=>a+b,0)||1;let s=-Math.PI/2;v.forEach((n,i)=>{const e=s+n/sum*2*Math.PI;g.beginPath();g.arc(270,265,180,s,e);g.arc(270,265,95,e,s,true);g.fillStyle=col[i%8];g.fill();s=e;g.fillRect(850,90+i*40,22,22);g.fillStyle='#222';g.textAlign='right';g.fillText(`${labels[i]}: ${n} (${Math.round(n*100/sum)}%)`,835,108+i*40)});g.textAlign='center';g.font='bold 40px Tahoma';g.fillText(String(v.reduce((a,b)=>a+b,0)),270,278)}
 else{const max=Math.max(1,...series.flatMap(s=>s.v)),w=780/labels.length;labels.forEach((l,i)=>{const x=870-(i+1)*w;series.forEach((s,j)=>{const bw=w*.7/series.length,h=s.v[i]/max*300,bx=x+w*.15+(series.length-1-j)*bw;g.fillStyle=col[j];g.fillRect(bx,400-h,bw-4,h);g.fillStyle='#222';g.fillText(String(s.v[i]),bx+bw/2,392-h)});g.fillStyle='#222';g.fillText(l,x+w/2,428)});series.forEach((s,j)=>{g.fillStyle=col[j];g.fillRect(860-j*230,450,18,18);g.fillStyle='#222';g.textAlign='right';g.fillText(s.n,850-j*230,466)})}
 return c.toDataURL('image/png')}
function progressBox(){$('#prog')?.remove();const d=document.createElement('div');d.id='prog';d.style.cssText='position:fixed;inset:0;background:#000a;z-index:30;display:flex;align-items:center;justify-content:center;padding:20px';
 d.innerHTML='<div style="background:#fff;border-radius:14px;padding:18px;width:100%;max-width:420px;text-align:center"><p id="pt" style="font-weight:bold">⏳ بجهز التقرير…</p><div class="bar"><i id="pb" style="width:0"></i></div><p id="pn"></p><div id="pa"></div><button id="pc" style="width:100%;margin-top:8px">إغلاق</button></div>';document.body.append(d);$('#pc').onclick=()=>d.remove();return d}
async function villageReport(){const ui=progressBox();try{await buildVillage(ui)}catch(e){console.error(e);if(ui.isConnected){$('#pt').textContent='❌ التقرير ما اتعملش';$('#pn').textContent=e.message}}}
async function buildVillage(ui){const msg=t=>{const e=$('#pt');if(e)e.textContent='⏳ '+t};
 const wb=new ExcelJS.Workbook(),view=[{rightToLeft:true,state:'frozen',ySplit:2,xSplit:2}];
 const D=M.filter(m=>inRep(m)&&done(m)).sort((a,b)=>a.unit.localeCompare(b.unit,'ar')),imgs=new Map();
 const image=async(m,x)=>{const k=m.id+x;if(!imgs.has(k)){const p=await getPhoto(m.id+x);imgs.set(k,p?wb.addImage({base64:p,extension:'jpeg'}):null)}return imgs.get(k)};
 const jobs=D.flatMap(m=>['',':card'].filter(x=>x==''||m.r.conv).map(x=>[m,x]));let done_=0,miss=0;const total=jobs.length;
 await Promise.all(Array.from({length:6},async()=>{while(jobs.length){if(!ui.isConnected)return;const [m,x]=jobs.shift();try{if(!await photoFor(m,x)&&m.r['url'+x]&&m.r['url'+x]!='-')miss++}catch(e){miss++}done_++;msg('بنزل الصور '+done_+' من '+total);const b=$('#pb');if(b)b.style.width=done_*100/total+'%'}}));
 if(!ui.isConnected)return;
 const dash=wb.addWorksheet('الخلاصة',{views:[{rightToLeft:true,showGridLines:false}]});
 // عمود = [العنوان، القيمة، المجموعة: b قبل / a بعد / p صورة، العرض]
 const table=async(name,list,cols,top)=>{const ws=wb.addWorksheet(name,{views:view}),all=[['م',(m,i)=>i+1,'',5],...cols];
  ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'2:2'};ws.columns=all.map(c=>({width:c[3]||15}));ws.addRow([top||name+' — '+list.length+' عداد']).font={bold:true,size:14,color:{argb:VC.head}};
  const h=ws.addRow(all.map(c=>c[0]));headRow(h);h.height=32;all.forEach((c,i)=>{if(c[2]=='a')h.getCell(i+1).fill=fill('FFC55A11');else h.getCell(i+1).fill=fill(VC.head)});
  for(const [n,m] of list.entries()){if(n%25==0)msg(name+'… '+n+' من '+list.length);const r=ws.addRow(all.map(c=>c[2]=='p'?'':c[1](m,n)??''));
   r.eachCell({includeEmpty:true},(cell,i)=>{const g=all[i-1]?.[2];cell.border=box;cell.alignment={vertical:'middle',horizontal:'center',wrapText:true};if(g=='b')cell.fill=fill(VC.b);if(g=='a'){cell.fill=fill(VC.a);if(cell.value!=='')cell.font={bold:true,color:{argb:VC.red}}}if(theft(m)&&i<=2)cell.fill=fill('FFFFC7CE')});
   for(let i=0;i<all.length;i++)if(all[i][2]=='p'){const id=await image(m,all[i][1]);if(id!=null){r.height=90;ws.addImage(id,{tl:{col:i,row:r.number-1},ext:{width:112,height:115}})}}}
  if(list.length)ws.autoFilter={from:{row:2,column:1},to:{row:2,column:all.length}};return ws};
 const name=['اسم المشترك',m=>m.name,'',30],village=['البلد',m=>m.unit,'',18],cat=['الفئة',m=>m.cat,'',10];
 const day=['اليومية',m=>m.d['يومية'],'',9],zone=['المنطقة',m=>m.d['منطقة'],'',9],sub=['الفرعي',m=>acct(m)[1],'',9],account=['رقم الحساب',m=>acct(m)[0],'',11];
 const reads=[['آخر قراءة',m=>m.prev,'',12],['القراءة الحديثة',m=>m.r.reading,'a',14],['فرق القراءة',m=>judge(m).diff,'',11]];
 const note=['ملاحظات نتيجة المرور',notes,'',40],sd=['بديل / مكرر',spareDup,'',26],pic=['صورة العداد','', 'p',17],pic2=['صورة العداد الجديد',':card','p',17];
 const base=[name,village,cat,day,zone,account,sub,['رقم الشاسيه',m=>m.serial,'b',15],['كود المشترك',m=>m.d['كود المشترك'],'b',14]];
 const flagCol=['التصنيف',m=>flags(m).join('، '),'a',22];
 await table('سرقة وتلاعب',D.filter(tamper),[name,village,cat,['رقم الشاسيه',m=>m.serial,'b',15],['الشاسيه على الطبيعة',m=>m.r.serial,'b',15],day,zone,account,sub,flagCol,...reads,pic,note]);
 await table('الملاحظات',D.filter(m=>m.r.note||m.r.obs||m.r.fix),[name,village,cat,['رقم الشاسيه',m=>m.serial,'b',15],flagCol,['الحالة',m=>m.r.status,'',18],['الملاحظة زي ما اتكتبت',m=>[m.r.obs,m.r.note,m.r.fix].filter(Boolean).join(' | '),'',60],pic]);
 await table('كل العدادات',D,[name,village,cat,['اتغير لعداد تاني؟',m=>m.r.conv?'نعم':'لا','',10],
  ['نوع العداد',m=>m.r.type,'b'],['النوع بعد التحويل',newType,'a'],['كود المشترك',m=>m.d['كود المشترك'],'b'],['الكود بعد التعديل',m=>chg(m.d['كود المشترك'],m.r.code),'a'],['رقم الشاسيه',m=>m.serial,'b'],['الشاسيه بعد التعديل',m=>m.r.conv&&m.r.cardNo?m.r.cardNo:chg(m.serial,m.r.serial),'a'],
  day,zone,account,sub,['كود العداد الجديد',m=>m.r.cardCode,'a'],...reads,pic,pic2,note,sd]);
 // فروقات من غير تحويل
 for(const [sheet,sign] of [['فروقات بالزيادة',1],['فروقات بالسالب',-1]]){const L=D.filter(m=>!m.r.conv&&judge(m).diff*sign>0).sort((a,b)=>sign*(judge(b).diff-judge(a).diff)),sum=L.reduce((t,m)=>t+judge(m).c,0);
  const ws=await table(sheet,L,[...base,...reads,['الثابت',m=>m.r.k||1,'',8],['إجمالي ك.و.س',m=>judge(m).c,'a',14],pic,note],`${sheet}: ${L.length} عداد — إجمالي ${Math.round(sum)} ك.و.س`);
  const t=ws.addRow([]);t.getCell(2).value='الإجمالي ك.و.س';t.getCell(14).value=Math.round(sum);[2,14].forEach(i=>{t.getCell(i).font={bold:true,size:14};t.getCell(i).fill=fill('FFFFF2CC')})}
 // المتحولة: قبل وبعد
 const conv=D.filter(m=>m.r.conv);
 await table('العدادات المتحولة',conv,[name,village,['قبل: نوع العداد',m=>m.r.type||m.cat,'b'],['قبل: رقم الشاسيه',m=>m.serial,'b'],['قبل: رقم الحساب',m=>acct(m)[0],'b'],['قبل: اليومية',m=>m.d['يومية'],'b',9],['قبل: المنطقة',m=>m.d['منطقة'],'b',9],['قبل: الفرعي',m=>acct(m)[1],'b',9],['قبل: آخر قراءة',m=>m.prev,'b'],['قبل: الاستهلاك',m=>m.avg,'b'],
  ['بعد: النوع',newType,'a'],['بعد: رقم العداد',m=>m.r.cardNo,'a'],['بعد: الكود',m=>m.r.cardCode,'a'],['بعد: رقم الشريحة',m=>m.r.sim,'a'],['بعد: قراءة / رصيد',m=>m.r.cardBal,'a'],['بعد: قراءة القديم',m=>m.r.reading,'a'],pic,pic2,note]);
 const std=[...base,...reads,pic,note,sd];
 await table('العدادات المغلقة',D.filter(m=>m.r.status=='المكان مغلق'),std);
 await table('لم يستدل عليها',D.filter(m=>m.r.status=='لم يستدل عليه'),std);
 await table('الشاسيه',D.filter(m=>match(m)=='غير مطابق'||noSerial(m)),[...base,['المشكلة',m=>noSerial(m)?'بدون رقم شاسيه صحيح':'غير مطابق','',18],['الشاسيه على الطبيعة',m=>m.r.serial,'a',16],pic,note]);
 // الخلاصة
 msg('بجهز الخلاصة…');const P=M.filter(m=>!m.merged&&!isCard(m)&&V_CATS.includes(m.cat)||(!m.merged&&m.r.conv=='كارت'&&V_CATS.includes(m.cat)));
 const zero=m=>m.avg!==''&&+m.avg===0,pc=(a,b)=>b?Math.round(a*100/b)+'%':'0%',visited=P.filter(done),up=D.filter(m=>!m.r.conv&&judge(m).diff>0),kwh=Math.round(up.reduce((t,m)=>t+judge(m).c,0)),woke=visited.filter(m=>zero(m)&&judge(m).c>0).length,fixed=D.filter(m=>chg(m.serial,m.r.serial)||chg(m.d['كود المشترك'],m.r.code)).length;
 dash.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0};dash.columns=Array(12).fill({width:14});const merge=(r,a,b,v,st)=>{dash.mergeCells(r,a,r,b);Object.assign(dash.getCell(r,a),{value:v,...st})},mid={vertical:'middle',horizontal:'center',wrapText:true};
 const band=(r,t)=>{merge(r,1,12,t,{font:{bold:true,size:14,color:{argb:'FFFFFFFF'}},fill:fill(VC.head),alignment:mid});dash.getRow(r).height=24};
 merge(1,1,12,'مرور عدادات قرى السنبلاوين',{font:{bold:true,size:22,color:{argb:'FFF4510B'}},alignment:mid});dash.getRow(1).height=38;merge(2,1,12,'حتى '+new Date().toLocaleDateString('ar-EG'),{alignment:mid});
 [['تم المرور',visited.length+' من '+P.length,'FFF4510B'],['نسبة الإنجاز',pc(visited.length,P.length),'FF2E7D32'],['ك.و.س ظهرت بالزيادة',kwh,'FF1F3864'],['صفر ظهر عليها استهلاك',woke,'FF1565C0'],['عدادات اتحولت',conv.length,'FF7B1FA2'],['بيانات اتصححت',fixed,'FF555555']].forEach(([t,v,c],i)=>{merge(4,i*2+1,i*2+2,t,{font:{bold:true,color:{argb:'FFFFFFFF'}},fill:fill(c),alignment:mid});merge(5,i*2+1,i*2+2,v,{font:{bold:true,size:22,color:{argb:c}},border:box,alignment:mid})});dash.getRow(5).height=40;
 let r=7;const grid=(head,rows,hot)=>{[head,...rows].forEach((row,n)=>{row.forEach((v,i)=>{const a=i*2+1;merge(r,a,a+1,v,{border:box,alignment:mid,font:{bold:!n||hot,color:{argb:!n?'FFFFFFFF':hot?VC.red:'FF000000'}},fill:fill(!n?(hot?'FFC00000':'FF444F63'):hot?'FFFFC7CE':n%2?'FFF2F2F2':'FFFFFFFF')})});r++});r++};
 band(r++,'إحصائية حسب الفئة (من غير الكارت)');grid(['الفئة','الإجمالي','تم المرور','المتبقي','استهلاك صفر','غير صفر'],[...V_CATS,'الإجمالي'].map(c=>{const l=c=='الإجمالي'?P:P.filter(m=>m.cat==c),d=l.filter(done).length;return[c,l.length,d,l.length-d,l.filter(zero).length,l.length-l.filter(zero).length]}));
 const fc=FLAGS.map(([n])=>[n,D.filter(m=>flags(m).includes(n)).length]);
 band(r++,'حالات مهمة من الاختيارات والملاحظات المكتوبة');grid(['الحالة','عدد العدادات'],fc,true);grid(['إجمالي اشتباه السرقة والتلاعب (من غير تكرار)'],[[D.filter(tamper).length]],true);
 const st=ST.map(s=>[s,D.filter(m=>m.r.status==s).length]).filter(x=>x[1]);
 band(r++,'نتيجة المرور');grid(['الحالة','العدد','النسبة'],st.map(([s,n])=>[s,n,pc(n,D.length)]));
 band(r++,'الرسومات البيانية');const chart=(u)=>{dash.addImage(wb.addImage({base64:u,extension:'png'}),{tl:{col:1,row:r},ext:{width:900,height:480}});r+=26};
 if(fc.some(x=>x[1]))chart(drawChart('donut','السرقة والتلاعب والأعطال',fc.filter(x=>x[1]).map(x=>x[0]),[{v:fc.filter(x=>x[1]).map(x=>x[1])}]));
 chart(drawChart('bar','التقدم حسب الفئة',V_CATS,[{n:'تم المرور',v:V_CATS.map(c=>P.filter(m=>m.cat==c&&done(m)).length)},{n:'المتبقي',v:V_CATS.map(c=>P.filter(m=>m.cat==c&&!done(m)).length)}]));
 const Z=visited.filter(zero);chart(drawChart('donut','عدادات الصفر اللي اتمر عليها',['ظهر عليها استهلاك','اتحولت لعداد تاني','لسه من غير استهلاك'],[{v:[Z.filter(m=>!m.r.conv&&judge(m).c>0).length,Z.filter(m=>m.r.conv).length,Z.filter(m=>!m.r.conv&&!(judge(m).c>0)).length]}]));
 if(st.length){const top=[...st].sort((a,b)=>b[1]-a[1]),few=top.slice(0,7),rest=top.slice(7).reduce((t,x)=>t+x[1],0);if(rest)few.push(['حالات أخرى',rest]);chart(drawChart('donut','توزيع نتائج المرور',few.map(x=>x[0]),[{v:few.map(x=>x[1])}]))}
 msg('بكتب ملف الإكسل…');const blob=new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='مرور عدادات قرى السنبلاوين '+new Date().toISOString().slice(0,10)+'.xlsx';a.textContent='⬇ حمّل الملف';a.className='btn';a.style.cssText='display:block;background:#f4510b;color:#fff;text-decoration:none';
 if(!ui.isConnected)return;$('#pa').append(a);$('#pt').textContent='✅ التقرير جاهز';$('#pn').textContent=D.length+' عداد'+(miss?' | '+miss+' صورة ما نزلتش':'');a.click()}
