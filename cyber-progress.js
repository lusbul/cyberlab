(() => {
'use strict';
const BASE = new URL('.', document.currentScript.src), DB='lusbul-cyberlab-progress-v1', TAB=DB+'-active';
const groups=[
 [
  "Вступ (необов’язково)",
  [
   [
    "intro",
    "Вхідний квиток",
    "ticket.html"
   ]
  ]
 ],
 [
  "Цифрові сліди й розвідка",
  [
   [
    "01",
    "Хтось вже залишив сліди",
    "mission01/mission-01.html"
   ],
   [
    "02",
    "OSINT: Інтернет як база доказів",
    "mission02/mission-02.html"
   ],
   [
    "03",
    "Що приховують фото?",
    "mission03/mission-03.html"
   ],
   [
    "04",
    "По той бік екрана",
    "mission04/mission-04.html"
   ]
  ]
 ],
 [
  "Ідентичність і захист даних",
  [
   [
    "05",
    "Що відбувається з паролем?",
    "mission05/mission-05.html"
   ],
   [
    "06",
    "Файл справжній? Хеші та цілісність",
    "mission06/mission-06.html"
   ],
   [
    "07",
    "Чи справді це підписав CyberLab?",
    "mission07/mission-07.html"
   ],
   [
    "08",
    "Перехоплене повідомлення",
    "mission08/mission-08.html"
   ]
  ]
 ],
 [
  "Мережі та браузер",
  [
   [
    "09",
    "Куди пішов пакет?",
    "mission09/mission-09.html"
   ],
   [
    "10",
    "Wireshark: побачити невидиме",
    "mission10/mission-10.html"
   ],
   [
    "11",
    "Які двері залишили відкритими?",
    "mission11/mission-11.html"
   ],
   [
    "12",
    "Чужа сесія: що знає браузер?",
    "mission12/mission-12.html"
   ]
  ]
 ],
 [
  "Аналіз і реагування",
  [
   [
    "13",
    "Зламана форма",
    "mission13/mission-13.html"
   ],
   [
    "14",
    "Python-детектив",
    "mission14/mission-14.html"
   ],
   [
    "15",
    "Центр моніторингу CyberLab",
    "mission15/mission-15.html"
   ],
   [
    "16",
    "Фінальна операція",
    "mission16/mission-16.html"
   ]
  ]
 ]
];
const missions=groups.flatMap(g=>g[1]), required=missions.filter(([id])=>id!=='intro'), valid=new Set(missions.map(([id])=>id));
const path=new Map(missions.map(([id,,p])=>[new URL(p,BASE).pathname,id]));
const nameOf=s=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,60):'';
const goodId=s=>typeof s==='string'&&/^[a-f0-9-]{24,48}$/.test(s);
const iso=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT/.test(s)&&Number.isFinite(Date.parse(s))?new Date(s).toISOString():null;
const now=()=>new Date().toISOString(), blank=()=>({version:1,active:null,profiles:[]});
let warning=false, dirty=false, memory=blank(), activeId=null, notice='', pending=Object.create(null);
function cleanProfile(p){
 if(!p||!goodId(p.id)||!nameOf(p.name))return null;
 const records=Object.create(null);
 for(const id of valid){
  const v=p.records&&Object.hasOwn(p.records,id)?p.records[id]:null;
  if(!v)continue;
  const completed=iso(v.completed), started=iso(v.started)||completed;
  if(started)records[id]={started,completed};
 }
 return {id:p.id,name:nameOf(p.name),records};
}
function read(){
 if(dirty)return memory;
 try{
  const raw=localStorage.getItem(DB);
  if(!raw)return warning?memory:blank();
  const d=JSON.parse(raw);
  if(!d||d.version!==1||!Array.isArray(d.profiles))throw Error();
  const seen=new Set();
  memory={version:1,active:goodId(d.active)?d.active:null,profiles:d.profiles.map(cleanProfile).filter(p=>p&&!seen.has(p.id)&&seen.add(p.id))};
  return memory;
 }catch{warning=true;return memory;}
}
function save(d){memory=d;try{localStorage.setItem(DB,JSON.stringify(d));warning=false;dirty=false;return true;}catch{warning=true;dirty=true;return false;}}
try{ activeId=sessionStorage.getItem(TAB)||read().active; }catch{activeId=read().active;}
function profile(d=read()){return d.profiles.find(p=>p.id===activeId)||null;}
function merge(a,b){
 const out=Object.create(null);
 for(const id of valid){
  const x=a[id],y=b[id];
  if(x||y)out[id]={started:[x?.started,y?.started].filter(Boolean).sort()[0],completed:[x?.completed,y?.completed].filter(Boolean).sort()[0]||null};
 }
 return out;
}
function select(d,p){
 const old=activeId; activeId=p.id; d.active=p.id;
 try{sessionStorage.setItem(TAB,p.id)}catch{}
 if(!old){p.records=merge(p.records,pending);pending=Object.create(null);}
 save(d); redraw();
 if(old!==activeId)document.dispatchEvent(new CustomEvent('cyberlab:profile-change',{detail:{id:p.id,name:p.name,previousId:old}}));
}
function uuid(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}
function record(id,done){
 if(!valid.has(id))return false;
 const d=read(),p=profile(d),records=p?.records||pending;
 const prev=records[id]||{started:now(),completed:null};
 records[id]={started:prev.started,completed:prev.completed||(done?now():null)};
 if(p){save(d); if(done)notice='Кейс '+id+' зараховано.';}
 else if(done){notice='Результат зафіксовано. Створіть або виберіть свій профіль на цій сторінці, щоб зберегти його.';}
 redraw();return Boolean(p)&&!warning;
}
function fromEvent(e){const id=e.detail?.id;return /^\d{2}$/.test(id||'')&&id===document.body?.dataset.cyberCase?id:null;}
const api=Object.freeze({active:()=>{const p=profile();return p?{id:p.id,name:p.name}:null;}});
window.CyberProgress=api;
document.addEventListener('cyberlab:case-start',e=>record(fromEvent(e),false));
document.addEventListener('cyberlab:case-complete',e=>record(fromEvent(e),true));
window.addEventListener('storage',e=>{if(e.key===DB)redraw();});
function checkpoint(id){return id==='16'?'investigation-check':'cyber-checkpoint';}
function count(p){return required.filter(([id])=>p?.records[id]?.completed).length;}
function status(v){return v?.completed?'Зараховано':v?.started?'Розпочато':'Не розпочато';}
function cssStatus(v){return v?.completed?'cybp-done':v?.started?'cybp-started':'cybp-new';}
function E(tag,cls,s){const e=document.createElement(tag);if(cls)e.className=cls;if(s)e.textContent=s;return e;}
function A(s,url,cls=''){const a=E('a',cls,s);a.href=new URL(url,BASE);return a;}
function B(s,fn){const b=E('button','cybp-btn',s);b.type='button';b.addEventListener('click',fn);return b;}
function createPicker(root,d,p){
 const lookup=E('select','cybp-input');
 lookup.setAttribute('aria-label','Профіль на цьому пристрої');
 const empty=E('option','','Оберіть свій профіль');empty.value='';lookup.append(empty);
 for(const row of d.profiles){
  const o=E('option','',row.name+(d.profiles.some(q=>q.id!==row.id&&q.name===row.name)?' · '+row.id.slice(0,5):''));
  o.value=row.id;lookup.append(o);
 }
 lookup.value=p?.id||'';
 const form=E('form','cybp-actions');
 const input=E('input','cybp-input'); input.placeholder='Ім’я або псевдонім';input.maxLength=60;input.required=true;input.autocomplete='off';input.setAttribute('aria-label','Ім’я або псевдонім нового профілю');
 const add=E('button','cybp-btn cybp-primary','Створити профіль');add.type='submit';
 const feedback=E('span','cybp-help');feedback.setAttribute('role','status');
 form.append(input,add,feedback);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const n=nameOf(input.value), latest=read();
  if(!n){feedback.textContent='Введіть ім’я або псевдонім.';return;}
  if(latest.profiles.some(q=>q.name.toLocaleLowerCase('uk')===n.toLocaleLowerCase('uk'))){feedback.textContent='Такий профіль уже є. Виберіть його зі списку або додайте до імені відмінну позначку.';return;}
  const q={id:uuid(),name:n,records:Object.create(null)};latest.profiles.push(q);
  notice='Профіль «'+n+'» створено.';select(latest,q);
 });
 const actions=E('div','cybp-actions');
 if(d.profiles.length){
  actions.append(lookup,B('Вибрати',()=>{
   const latest=read(),q=latest.profiles.find(row=>row.id===lookup.value);
   if(q){notice='Активний профіль: '+q.name+'.';select(latest,q);}
   else feedback.textContent='Спочатку виберіть свій профіль зі списку.';
  }));
  root.append(actions);
 }
 root.append(form,E('p','cybp-help','Профіль зберігається лише у цьому браузері. Це не вхід в обліковий запис.'));
}
function backup(p){
 const b=new Blob([JSON.stringify({format:'lusbul-cyberlab-progress',version:1,profile:p},null,2)],{type:'application/json'}),u=URL.createObjectURL(b);
 const a=E('a');a.href=u;a.download='cyberlab-progress.json';a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
async function restore(file,feedback){
 try{
  if(!file||file.size>128000)throw Error();
  const v=JSON.parse(await file.text());if(v?.format!=='lusbul-cyberlab-progress'||v.version!==1)throw Error();
  const q=cleanProfile(v.profile);if(!q)throw Error();
  const d=read(),p=d.profiles.find(row=>row.id===q.id);
  if(p){p.records=merge(p.records,q.records);notice='Додано прогрес із файлу до профілю «'+p.name+'».';select(d,p);}
  else {d.profiles.push(q);notice='Відновлено профіль «'+q.name+'».';select(d,q);}
 }catch{feedback.textContent='Не вдалося відкрити файл. Виберіть JSON, завантажений зі сторінки «Мій прогрес».';}
}
let hud=null,dash=null,mounted=false;
function redraw(){
 if(!mounted)return;
 const d=read(),p=profile(d),done=count(p),total=required.length;
 if(hud){
  const opened=hud.querySelector('details')?.open,focus=hud.contains(document.activeElement);
  const oldAction=document.activeElement?.dataset?.cybpFocus;
  const top=E('div','cybp-actions cybp-hud-top'),label=E('strong','',p?p.name+' · '+done+' / '+total:'Збережіть свій прогрес');
  const jump=A('Мій прогрес','progress/','cybp-btn');jump.dataset.cybpFocus='dashboard';top.append(label,jump);
  const id=document.body.dataset.cyberCase;
  if(valid.has(id)&&id!=='intro'){
   const go=E('a','cybp-btn cybp-primary','До практичного кейсу');go.href='#'+checkpoint(id);top.append(go);
  }
  const target=document.getElementById('crypto-checkpoint')||document.getElementById('laboratory');
  if(target){const act=E('a','cybp-btn','До перевірки дією ↓');act.href='#'+target.id;top.append(act);}

  const pick=E('details','cybp-picker'),summary=E('summary','',p?'Змінити профіль':'Створити або вибрати профіль');
  summary.dataset.cybpFocus='summary';pick.open=Boolean(opened)||(!p&&Object.values(pending).some(m=>m.completed));
  pick.append(summary);createPicker(pick,d,p);
  const feedback=E('p','cybp-help',warning?'Не вдається зберегти дані. Не закривайте вкладку, перш ніж завантажите копію.':notice);
  feedback.setAttribute('role','status');feedback.hidden=!feedback.textContent;
  hud.replaceChildren(top,pick,feedback);
  if(focus&&oldAction)hud.querySelector('[data-cybp-focus="'+oldAction+'"]')?.focus();
 }
 if(dash){
  const picker=E('section','cybp-box'), heading=E('h2','','Місцевий профіль');
  picker.append(heading);
  if(p)picker.append(E('p','cybp-current','Активний профіль: '+p.name));
  createPicker(picker,d,p);
  const tools=E('div','cybp-actions');
  if(p)tools.append(B('Завантажити копію прогресу',()=>backup(profile())));
  const imp=E('input','cybp-input');imp.type='file';imp.accept='.json,application/json';imp.hidden=true;
  const feedback=E('p','cybp-help',warning?'Збереження в браузері недоступне. Завантажте копію, поки вкладка відкрита.':notice);feedback.setAttribute('role','status');
  imp.addEventListener('change',()=>{if(imp.files[0])restore(imp.files[0],feedback);});
  tools.append(B('Відновити з файлу',()=>imp.click()),imp);
  picker.append(tools,feedback,E('p','cybp-help','Файл містить ім’я профілю і стан кейсів. Зберігайте його для перенесення на інший пристрій.'));
  const overview=E('section','cybp-box'), line=E('p','cybp-score',done+' із '+total+' кейсів зараховано'),bar=E('progress','cybp-bar');
  bar.value=done;bar.max=total;bar.setAttribute('aria-label','Зараховано обов’язкових кейсів');overview.append(line,bar);
  const next=required.find(([id])=>p?.records[id]?.started&&!p.records[id].completed)||required.find(([id])=>!p?.records[id]?.completed);
  if(next)overview.append(A('Продовжити: '+next[0]+' · '+next[1],next[2]+'#'+checkpoint(next[0]),'cybp-btn cybp-primary'));
  const fin=E('section','cybp-box'); fin.append(E('h2','','Сертифікат'));
  const complete=p&&done===total;
  if(complete){
   fin.append(E('p','','Усі обов’язкові кейси зараховано. У вікні друку виберіть «Зберегти як PDF».'),
    B('Надрукувати або зберегти PDF',()=>{if(count(profile())===total){document.body.classList.add('cybp-printing');window.addEventListener('afterprint',()=>document.body.classList.remove('cybp-printing'),{once:true});window.print();}}));
  }else{fin.append(E('p','cybp-help','Сертифікат відкриється після зарахування всіх '+total+' кейсів. Вступ не обов’язковий.'));}
  const list=E('div','cybp-groups');
  for(const [name,items] of groups){
   const section=E('section','cybp-box'),ul=E('ul','cybp-list');section.append(E('h2','',name),ul);
   for(const [id,n,url] of items){const v=p?.records[id],li=E('li');li.append(A((id==='intro'?'':id+' · ')+n,url),E('span','cybp-badge '+cssStatus(v),id==='intro'?'Необов’язково':status(v)));ul.append(li);}
   list.append(section);
  }
  dash.replaceChildren(picker,overview,fin,list);
  const old=document.getElementById('cybp-certificate');if(old)old.remove();
  if(complete){
   const d=required.map(([id])=>p.records[id].completed).sort().at(-1);
   const cert=E('section','cybp-certificate');cert.id='cybp-certificate';
   cert.append(E('p','cybp-cert-label','СЕРТИФІКАТ ПРОХОДЖЕННЯ'),E('h1','','CyberLab · курс із кібербезпеки'),E('p','','Цим підтверджено, що'),E('p','cybp-cert-name',p.name),E('p','','завершив(-ла) усі '+total+' обов’язкові кейси.'),E('p','','Дата завершення: '+new Date(d).toLocaleDateString('uk-UA',{timeZone:'UTC'})),E('p','cybp-cert-note','Навчальна відзнака · результати з локального профілю'));
   document.body.append(cert);
  }
 }
 for(const item of document.querySelectorAll('.topic, .mission')){
  const id=[...item.querySelectorAll('a[href]')].map(a=>path.get(new URL(a.href,BASE).pathname)).find(Boolean);
  if(!id)continue;
  const v=p?.records[id],existing=item.querySelector('.cybp-topic-status'),badge=existing||E('small');
  badge.className='cybp-topic-status cybp-badge '+cssStatus(v);badge.textContent=status(v);
  if(!existing)(item.querySelector('.topic-copy')||item).append(badge);
 }
}
function mount(){
 if(mounted)return;mounted=true;
 if(!document.querySelector('link[data-cybp-style]')){const l=E('link');l.rel='stylesheet';l.href=new URL('cyber-progress.css',BASE);l.dataset.cybpStyle='';document.head.append(l);}
 dash=document.querySelector('[data-cyber-progress-dashboard]');
 if(!dash){hud=E('aside','cybp-hud');hud.setAttribute('aria-label','Мій прогрес');const host=document.querySelector('[data-cyber-progress-mount]')||document.querySelector('main')||document.body;if(host.hasAttribute('data-cyber-progress-mount'))host.append(hud);else if(host===document.body&&document.body.querySelector('header'))document.body.querySelector('header').after(hud);else host.prepend(hud);}
 redraw();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true}); else mount();
})();

