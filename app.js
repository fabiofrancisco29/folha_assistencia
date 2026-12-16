const $=id=>document.getElementById(id),yr=new Date().getFullYear(),key='ra-seq-'+yr;

/* ===== Envio por email (ver apps-script.gs) =====
   MAIL_URL   = URL da implementação do Google Apps Script
   MAIL_TOKEN = a mesma palavra-passe que está no script */
const MAIL_URL='https://script.google.com/macros/s/AKfycbyoYdtacJ_I-Y3_bKIQhfsFUtAeHl8Q5GpcDFKL9H9HFvfE0p_zvuKas-oVMia2kTpNqg/exec',MAIL_TOKEN='QuemNão1990';

function number(){let n=+(localStorage.getItem(key)||0)+1;localStorage.setItem(key,n);return `RA-${yr}-${String(n).padStart(4,'0')}`}let no=number();$('number').value=no;$('reportNo').textContent=no;$('date').value=new Date().toISOString().slice(0,10);

function add(container,fields,title){let d=document.createElement('div');d.className='item';d.innerHTML=`<div class="itemtop"><span>${title}</span><button type="button" class="remove">Remover</button></div>`+fields.map(([k,ph,type])=>`<label>${ph}<input data-k="${k}" type="${type||'text'}" placeholder="${ph}"></label>`).join('');d.querySelector('.remove').onclick=()=>{d.remove();hours()};if(container==='tech')d.querySelector('[data-k=hours]').oninput=hours;$(container).append(d)}
function hours(){let n=[...document.querySelectorAll('#tech [data-k=hours]')].reduce((a,e)=>a+(+e.value||0),0);$('total').textContent=n.toLocaleString('pt-PT')+' h'}

const MAT_FIELDS=[['name','Material'],['model','Marca / modelo'],['serial','N.º de série']],TECH_FIELDS=[['name','Nome do técnico'],['hours','Horas','number']];
const addMat=()=>add('mat',MAT_FIELDS,'Material'),addTech=()=>add('tech',TECH_FIELDS,'Técnico');
$('addMat').onclick=addMat;$('addTech').onclick=addTech;addMat();addTech();

/* ===== Assinatura ===== */
const c=$('sig'),x=c.getContext('2d');let drawing=false,ink=false;function size(){let r=c.getBoundingClientRect(),ratio=devicePixelRatio||1;c.width=r.width*ratio;c.height=r.height*ratio;x.setTransform(ratio,0,0,ratio,0,0);x.lineWidth=2;x.lineCap='round';x.strokeStyle='#152b48'}setTimeout(size,80);window.onresize=size;function pos(e){let r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}c.onpointerdown=e=>{drawing=true;ink=true;c.setPointerCapture(e.pointerId);let p=pos(e);x.beginPath();x.moveTo(...p)};c.onpointermove=e=>{if(drawing){x.lineTo(...pos(e));x.stroke()}};['pointerup','pointercancel'].forEach(v=>c.addEventListener(v,()=>drawing=false));$('clear').onclick=()=>{x.clearRect(0,0,c.width,c.height);ink=false};

/* ===== Fotos e documentos (guardados em IndexedDB, não em localStorage) ===== */
const EMPTY=()=>({photos:[],docs:[]});let files=EMPTY();
const idb=new Promise((res,rej)=>{try{const r=indexedDB.open('ra-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});idb.catch(()=>{});
const fget=k=>idb.then(db=>new Promise(res=>{const q=db.transaction('f').objectStore('f').get(k);q.onsuccess=()=>res(q.result||EMPTY());q.onerror=()=>res(EMPTY())})).catch(()=>EMPTY());
const fset=(k,v)=>idb.then(db=>new Promise((res,rej)=>{const t=db.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)}));
const readURL=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
function compress(file,max=1280,q=.72){return new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);res(cv.toDataURL('image/jpeg',q))};im.onerror=rej;im.src=u})}
const kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function renderFiles(){
  $('photoList').innerHTML='';
  files.photos.forEach((p,i)=>{const d=document.createElement('div');d.className='item';d.innerHTML=`<div class="itemtop"><span>Foto ${i+1}</span><button type="button" class="remove">Remover</button></div><img class="thumb" alt=""><label>Legenda<input placeholder="Legenda"></label>`;d.querySelector('img').src=p.data;const inp=d.querySelector('input');inp.value=p.caption||'';inp.oninput=()=>p.caption=inp.value;d.querySelector('.remove').onclick=()=>{files.photos.splice(i,1);renderFiles()};$('photoList').append(d)});
  $('docList').innerHTML='';
  files.docs.forEach((p,i)=>{const d=document.createElement('div');d.className='item';d.innerHTML=`<div class="itemtop"><span></span><button type="button" class="remove">Remover</button></div>`;d.querySelector('span').textContent=p.name+' ('+kb(p.size||0)+')';d.querySelector('.remove').onclick=()=>{files.docs.splice(i,1);renderFiles()};$('docList').append(d)});
}
$('addPhoto').onclick=()=>$('photoIn').click();
$('photoIn').onchange=async e=>{for(const f of e.target.files){try{files.photos.push({caption:'',data:await compress(f)})}catch(_){alert('Não foi possível ler a imagem '+f.name)}}e.target.value='';renderFiles()};
$('addDoc').onclick=()=>$('docIn').click();
$('docIn').onchange=async e=>{for(const f of e.target.files){if(f.size>5*1048576){alert(f.name+' tem mais de 5 MB e não foi adicionado.');continue}try{files.docs.push({name:f.name,size:f.size,data:await readURL(f)})}catch(_){alert('Não foi possível ler '+f.name)}}e.target.value='';renderFiles()};

/* ===== Dados / guardar / abrir ===== */
const rows=id=>[...$(id).children].map(d=>Object.fromEntries([...d.querySelectorAll('[data-k]')].map(e=>[e.dataset.k,e.value])));
const fill=(row,v)=>Object.entries(v).forEach(([k,val])=>{const e=row.querySelector(`[data-k=${k}]`);if(e)e.value=val});
function data(){let o={};['number','date','location','client','vat','phone','email','fault','work','notes','trips','km','travelNote','signer','responsible'].forEach(k=>o[k]=$(k).value);o.materials=rows('mat');o.technicians=rows('tech');o.signature=ink?c.toDataURL():'';return o}
function saved(){return JSON.parse(localStorage.getItem('ra-reports')||'[]')}
async function save(){let d=data();if(!d.client.trim()){alert('Preenche o nome do cliente.');return false}localStorage.setItem('ra-reports',JSON.stringify([...saved().filter(v=>v.number!==d.number),d]));try{await fset(d.number,files);$('status').textContent='Relatório guardado neste dispositivo.'}catch(e){$('status').textContent='Relatório guardado, mas as fotos e documentos não couberam no dispositivo.'}refresh();return true}
function refresh(){$('saved').innerHTML='';saved().slice().reverse().forEach(d=>{let row=document.createElement('div');row.className='item';let b=document.createElement('b');b.textContent=d.number+' · '+d.client;let open=document.createElement('button');open.className='soft';open.textContent='Abrir';open.onclick=()=>load(d);row.append(b,open);$('saved').append(row)})}
async function load(d){
  Object.keys(d).filter(k=>$(k)&&k!=='number').forEach(k=>$(k).value=d[k]||'');
  $('number').value=d.number;$('reportNo').textContent=d.number;$('mat').innerHTML='';$('tech').innerHTML='';
  /* relatórios antigos: o que era "Equipamento" passa a "Material" */
  let mats=Array.isArray(d.materials)?d.materials:(d.equipment||[]);
  if(typeof d.materials==='string'&&d.materials.trim())mats=mats.concat([{name:d.materials}]);
  mats.forEach(v=>{addMat();fill($('mat').lastChild,v)});
  (d.technicians||[]).forEach(v=>{addTech();fill($('tech').lastChild,v)});
  hours();$('clear').click();
  if(d.signature){let im=new Image();im.onload=()=>x.drawImage(im,0,0,c.clientWidth,c.clientHeight);im.src=d.signature;ink=true}
  files=await fget(d.number);renderFiles();
}
$('save').onclick=save;
$('pdf').onclick=()=>{save();window.print()};
$('refresh').onclick=refresh;refresh();
$('fresh').onclick=()=>{if(!confirm('Criar nova folha?'))return;$('f').reset();$('mat').innerHTML='';$('tech').innerHTML='';files=EMPTY();renderFiles();no=number();$('number').value=no;$('reportNo').textContent=no;$('date').value=new Date().toISOString().slice(0,10);addMat();addTech();$('clear').click()};

/* ===== Enviar por email (PDF + documentos anexados) ===== */
$('mail').onclick=async()=>{
  if(!MAIL_URL.startsWith('http')){alert('Falta colar o URL do Google Apps Script no início do app.js.');return}
  if(!$('client').value.trim()){alert('Preenche o nome do cliente.');return}
  if(!confirm('Enviar a folha por email?'))return;
  await save();$('status').textContent='A enviar...';
  try{await fetch(MAIL_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({token:MAIL_TOKEN,d:data(),files})});$('status').textContent='Pedido de envio feito. Confirma na caixa de email.'}
  catch(e){$('status').textContent='Falha no envio. Verifica a ligação à internet.'}
};

if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
