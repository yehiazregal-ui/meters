// استيراد شغل الفنيين من الواتس
const clear=s=>String(s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'');
function parseChat(txt){const out=[];let cur;
 for(const line of clear(txt).split(/\r?\n/)){const h=line.match(/^\[?[\d٠-٩]{1,4}[\/.][\d٠-٩]{1,2}[\/.][\d٠-٩]{1,4}[,،]?[^\]\-–]*[\]\-–]\s*(.*)$/);
  if(h){const i=h[1].indexOf(': ');cur=i<0?null:{who:h[1].slice(0,i),text:h[1].slice(i+2)};if(cur)out.push(cur)}else if(cur)cur.text+='\n'+line}
 const items=[];for(const x of out){const f=x.text.match(/[\w\-]+\.(jpe?g|png)/i);
  const text=x.text.replace(/<[^>]*>|[\w\-]+\.(jpe?g|png)(\s*\([^)]*\))?/gi,'').trim(),last=items.at(-1);
  if(f)items.push({who:x.who,img:f[0],text});
  else if(last?.img&&!last.text&&last.who==x.who&&text&&!text.includes('\n'))last.text=text;
  else text.split('\n').filter(t=>t.trim().length>3).forEach(t=>items.push({who:x.who,text:t.trim()}))}
 return items}
function candidates(text){const q=norm(text),nums=q.match(/\d{4,}/g)||[],words=new Set(q.split(/[^\u0621-\u064A]+/).filter(w=>w.length>1));
 return M.map(m=>{if(nums.some(n=>[m.serial,m.r.serial,m.d['كود المشترك']].some(x=>norm(x)==n)))return{m,s:100};
  const w=norm(m.name).split(/\s+/).filter(w=>w.length>1),hit=w.filter(x=>words.has(x)).length;
  return{m,s:hit<2?0:Math.round(95*hit/Math.min(w.length,4))}}).filter(x=>x.s>=45).sort((a,b)=>b.s-a.s||inScope(b.m)-inScope(a.m)).slice(0,6)}
const guess=t=>{const q=norm(t);return[[/لم يستدل/,'لم يستدل عليه'],[/معطل|عطلان|محروق/,'العداد معطل'],[/مغلق|مقفول/,'المكان مغلق'],[/لا يوجد عداد|مفيش عداد/,'لا يوجد عداد'],[/خارج العداد|توصيل مباشر|وصله/,'توصيل خارج العداد'],[/متوفي|صاحب.*غير موجود/,'صاحب العداد غير موجود'],[/تعذر/,'تعذر الوصول']].find(x=>x[0].test(q))?.[1]||''};
let queue=[];
const seenKeys=()=>JSON.parse(localStorage.imported||'[]');
async function readFiles(files){const all=[];
 for(const f of files){if(/\.zip$/i.test(f.name)){const z=await JSZip.loadAsync(f);for(const e of Object.values(z.files))if(!e.dir)all.push({name:e.name.split('/').pop(),get:()=>e.async('blob')})}else all.push({name:f.name,get:async()=>f})}
 const imgs=new Map(all.filter(f=>/\.(jpe?g|png)$/i.test(f.name)).map(f=>[f.name,f])),items=[];
 for(const f of all.filter(f=>/\.txt$/i.test(f.name)))items.push(...parseChat(await(await f.get()).text()));
 const used=new Set(items.map(i=>i.img));for(const n of imgs.keys())if(!used.has(n))items.push({img:n,text:''});
 return items.map(i=>({...i,file:imgs.get(i.img),key:(i.img||'')+'|'+i.text}))}
function addItems(list){const s=new Set(seenKeys());queue=list.filter(i=>!s.has(i.key));drawQueue()}
function importPage(){header('شغل الفنيين');
 $('#v').innerHTML=`<p>اختار ملف المحادثة المصدَّر من الواتس (zip)، أو ملف النص ومعاه الصور كلها مرة واحدة.</p><input type="file" id="files" multiple>
 <details><summary>أو الصق الأسامي والملاحظات (سطر لكل عداد)</summary><textarea id="paste" rows="6"></textarea><button id="pb">طابق الأسامي</button></details><div id="queue"></div>`;
 $('#files').onchange=async e=>{$('#queue').textContent='بقرأ الملفات…';try{addItems(await readFiles([...e.target.files]))}catch(x){$('#queue').textContent='تعذر قراءة الملف: '+x.message}};
 $('#pb').onclick=()=>addItems($('#paste').value.split('\n').map(t=>t.trim()).filter(Boolean).map(t=>({text:t,key:'|'+t})));
 drawQueue()}
function drawQueue(){const box=$('#queue');if(!box)return;box.innerHTML=queue.length?`<p class="res">باقي للمراجعة: ${queue.length}</p>`:'';
 queue.slice(0,15).forEach(it=>{const d=document.createElement('div');d.className='tips';d.style.background='#fff';
  d.innerHTML=`${it.file?'<img class="ph">':'<p>بدون صورة</p>'}<p style="white-space:pre-line">${esc(it.who||'')}: ${esc(it.text||'بدون تعليق')}</p>
  <input class="f" placeholder="دور باسم أو رقم تاني"><select class="m"></select><input class="rd" type="number" step="any" placeholder="القراءة من الصورة">
  <select class="st"><option value="">اختار الحالة</option>${ST.map(s=>`<option ${guess(it.text)==s?'selected':''}>${s}</option>`).join('')}</select>
  <button class="p ok">اعتمد</button> <button class="skip">تخطي</button>`;
  const q=s=>d.querySelector(s),fill=t=>{const c=candidates(t);q('.m').innerHTML='<option value="">'+(c.length?'اختار العداد':'مفيش تطابق، دور بالاسم أو الرقم')+'</option>'+c.map((x,i)=>`<option value="${esc(x.m.id)}" ${i==0&&x.s>=95&&!(c[1]?.s>=x.s)?'selected':''}>${esc(x.m.name)} | ${esc(x.m.unit)} | ${esc(x.m.serial)}${done(x.m)?' (متعمل)':''}</option>`).join('')};
  fill(it.text);q('.f').onchange=e=>fill(e.target.value);
  if(it.file)it.file.get().then(b=>{const u=URL.createObjectURL(b);q('img').src=u;q('img').onclick=()=>q('img').style.maxWidth=q('img').style.maxWidth?'':'250%'});
  const drop=()=>{queue=queue.filter(x=>x!=it);d.remove();if(!d.parentNode&&!box.querySelector('.tips'))drawQueue()};
  q('.skip').onclick=drop;
  q('.ok').onclick=async()=>{const m=M.find(x=>x.id==q('.m').value),st=q('.st').value,rd=q('.rd').value;
   if(!m||!st)return alert('اختار العداد والحالة');
   if(st==ST[0]&&(!it.file||rd===''))return alert('تمت القراءة محتاجة صورة وقراءة');
   if(done(m)&&!confirm('العداد ده متسجل قبل كده. تكتب فوقه؟'))return;
   q('.ok').disabled=true;
   if(it.file){const img=await shrink(await it.file.get());await req(store('p',1).put(img,m.id));m.r.newPhoto=1}
   Object.assign(m.r,{status:st,at:Date.now(),tech:it.who||''});if(rd!=='')m.r.reading=rd;
   if(it.text)m.r.note=[m.r.note,'الفني '+(it.who||'')+': '+it.text].filter(Boolean).join('\n');
   await save(m);localStorage.imported=JSON.stringify([...seenKeys(),it.key]);header('شغل الفنيين');drop()};
  box.append(d)})}
