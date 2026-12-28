// تبادل البيانات لقراءة صور الواتس: تصدير القاعدة، استيراد النتيجة، ومراجعة 🤖
const untouched=m=>{const r=m.r;return!m.merged&&!done(m)&&!r.status&&!r.serial&&!r.reading&&!r.note&&!r['url']&&!r.newPhoto};
const botList=()=>M.filter(m=>m.r.bot&&!m.merged&&!done(m));
async function exportDb(){await sync();const keys=new Set(await req(store('p').getAllKeys()));
 const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('القاعدة',{views:[{rightToLeft:true,state:'frozen',ySplit:1}]});
 const rows=M.map(m=>({'المعرف':m.id,'محدش جه جنبه':untouched(m)&&!keys.has(m.id)?'نعم':'لا','عنده صورة':keys.has(m.id)||m.r.url&&m.r.url!='-'?'نعم':'لا','آخر من عدّل':m.r.by||m.r.tech||'','تاريخ آخر تعديل':m.r.at?new Date(m.r.at).toISOString():'',...row(m)}));
 ws.columns=Object.keys(rows[0]).map(k=>({header:k,key:k,width:18}));rows.forEach(x=>ws.addRow(x));headRow(ws.getRow(1));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));a.download='قاعدة_للروبوت_'+new Date().toISOString().slice(0,10)+'.xlsx';a.click()}
async function importBot(file,say){say('بزامن الأول…');await sync();
 const z=await JSZip.loadAsync(file),f=z.file('data.json');if(!f)throw Error('الملف ده مش ملف نتيجة الروبوت.');
 const L=JSON.parse(await f.async('string'));let ok=0,skip=0;
 for(const [i,x] of L.entries()){say(`بحدّث ${i+1} من ${L.length}`);const m=M.find(y=>y.id==x.id);
  // اللي اتشتغل عليه قبل كده ما بيتلمسش
  if(!m||!untouched(m)||await getPhoto(m.id)){skip++;continue}
  const ph=x.photo&&z.file(x.photo);if(ph){const data='data:image/jpeg;base64,'+await ph.async('base64');await req(store('p',1).put(data,m.id));m.r.newPhoto=1}
  for(const k of['serial','reading','type','conv'])if(x[k])m.r[k]=String(x[k]);
  Object.assign(m.r,{bot:x.note||'راجع البيانات',by:'الروبوت',draft:1,at:Date.now()});await save(m);ok++}
 say(`اتحدّث ${ok} عداد، واتساب ${skip} كان متشتغل عليه أو مش موجود.`);header($('#title').textContent);sync()}
function botPage(){header('🤖 مراجعة نتيجة الروبوت');const L=botList().sort((a,b)=>a.unit.localeCompare(b.unit,'ar'));
 $('#v').innerHTML=`<div class="tips" style="background:#fff"><button id="db" style="width:100%">⬇ ١) نزّل قاعدة البيانات (Excel)</button><p>٢) ارفع هنا ملف النتيجة (zip):</p><input type="file" id="bf" accept=".zip"><p id="msg"></p></div><p>مستني مراجعتك: ${L.length}. افتح العداد، راجع، ودوس حفظ.</p>`+L.map(m=>btn(m,' | '+esc(m.unit)+' | 🤖 '+esc(m.r.bot))).join('');
 $('#db').onclick=()=>exportDb().catch(e=>alert(e.message));
 $('#bf').onchange=async e=>{const say=t=>{const el=$('#msg');if(el)el.textContent=t};try{await importBot(e.target.files[0],say);const t=$('#msg').textContent;botPage();say(t)}catch(x){say('فشل: '+x.message)}}}
