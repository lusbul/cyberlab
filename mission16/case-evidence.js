(() => {
'use strict';
const board=document.getElementById('case-board'), feedback=document.getElementById('case-feedback');
if(!board||!feedback)return;
const E=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const push=(n,...xs)=>{n.append(...xs);return n};
const B=(label,fn,cls='',action='')=>{const b=E('button',label,cls);b.type='button';if(action)b.dataset.action=action;b.addEventListener('click',fn);return b};
const focus=(action)=>board.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
const log=(text,ok=true)=>{feedback.className=ok?'good':'bad';feedback.textContent=text};
const order=(length)=>Array.from({length},(_,i)=>(i+1)+'. Позиція');
const cases=[
 {
 title:'Від подій до хронології',
 help:'Розмістіть події від найранішої до найпізнішої. Всі позначки стосуються одного інциденту; +03:00 випереджає UTC на три години.',
 slots:order(5),
 entries:[
 ['Лист отримано','19 жовтня · 01:48:00 +03:00 · suspicious.eml'],
 ['У журналі зафіксовано успішний вхід','18 жовтня · 23:17:36 UTC · auth.log'],
 ['Запит експорту оброблено','19 жовтня · 02:18:09 +03:00 · web.log'],
 ['Зафіксовано вихід із сесії','18 жовтня · 23:20:00 UTC · auth.log'],
 ['Сесію повторно прийнято','19 жовтня · 02:22:11 +03:00 · session.json']
 ],
 bad:'Звірте часові пояси й дати. Для переходу від UTC до +03:00 додайте три години; дата може змінитися.',
 pass:'Правильний порядок: лист → вхід → запит експорту → вихід → повторне прийняття сесії. Раніше не означає «було причиною».'
 },
 {
 title:'Факт потребує правильного джерела',
 help:'Перемістіть одне джерело до кожного твердження. Одну зайву картку залиште в наборі. Відкрийте відповідну папку вище, якщо потрібен повний запис.',
 slots:['Після виходу сервер ще прийняв навчальну сесію','Оригінал і отримана копія конфігурації різняться за вмістом','Підозрілий лист існував, але це не доказ переходу за посиланням','Мережевий журнал показує обсяг, але не вміст передавання'],
 entries:[
 ['session.json','Час виходу та пізніший запис про повторне прийняття тієї самої сесії.'],
 ['hash-reference.txt','Два різні SHA-256 для оригіналу й копії.'],
 ['suspicious.eml','Збережена копія навчального листа.'],
 ['network.log','Запис із кількістю переданих байтів.'],
 ['photo-notes.txt','Час з метаданих фотографії; точність не підтверджена.']
 ],
 bad:'Перевірте, чи джерело прямо містить потрібне спостереження. Фото не замінює журналу, лист не доводить переходу, а хеш не пояснює причини зміни.',
 pass:'Ви відокремили підтверджені факти від припущень. Жоден із цих записів сам по собі не встановлює особу або факт витоку.'
 },
 {
 title:'Складіть короткий план реагування',
 help:'Заповніть етапи навчального плану: спочатку зберегти та повідомити, потім обмежити ризик, насамкінець підтвердити виправлення. Одну небезпечну дію залиште поза планом.',
 slots:['Зафіксувати та повідомити','Обмежити ризик','Перевірити та задокументувати'],
 entries:[
 ['Зберегти журнали й повідомити відповідальних','Зберігаємо оригінали і записуємо час, не робимо висновків про особу.'],
 ['Інвалідувати уражені сесії на сервері','Дія погодженої групи реагування, щоб зменшити поточний ризик.'],
 ['Перевірити виправлення в навчальному середовищі','Уточнюємо факти, записуємо обмеження і результат перевірки.'],
 ['Видалити оригінальні журнали','Після цього неможливо незалежно перевірити події.']
 ],
 bad:'План має зберегти можливість перевірки: не видаляйте докази. Спершу фіксуємо спостереження, потім обмежуємо ризик і перевіряємо результат.',
 pass:'Справа 016: дошку доказів перевірено. Тепер можете зберегти фінальний звіт. Це результат однієї місії, не всього курсу.'
 }
];
function shuffled(len){
 const a=Array.from({length:len},(_,i)=>i);
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 if(a.every((x,i)=>x===i))a.reverse();
 return a;
}
let level=0, selected=null, slots=[], deck=[], passed=false, completed=false, emitted=false;
function init(){selected=null;passed=false;const c=cases[level];slots=Array(c.slots.length).fill(null);deck=shuffled(c.entries.length);log('');render();}
function move(card,slot){
 if(!Number.isInteger(card)||!deck.includes(card)||passed)return;
 if(slot!==-1&&(!Number.isInteger(slot)||slot<0||slot>=slots.length))return;
 const old=slots.indexOf(card);
 if(slot===old){selected=null;render('card-'+card);log('Картка вже на цій позиції.');return;}
 if(old>=0)slots[old]=null;
 if(slot>=0)slots[slot]=card;
 selected=null;render(slot>=0?'card-'+card:'source-card-'+card);
 log(slot>=0?'Картку розміщено. Якщо позиція була зайнята, попередня картка повернулася до набору.':'Картку повернуто до набору.');
}
function bindDrop(div,slot){
 div.addEventListener('dragover',ev=>{if(!passed){ev.preventDefault();div.classList.add('case-hover');}});
 div.addEventListener('dragleave',()=>div.classList.remove('case-hover'));
 div.addEventListener('drop',ev=>{
  ev.preventDefault();div.classList.remove('case-hover');
  const token=ev.dataTransfer?.getData('text/plain')||'';
  if(/^case016:\d+$/.test(token))move(Number(token.slice(8)),slot);
 });
}
function cardBtn(i,source){
 const [title,detail]=cases[level].entries[i];
 const action=(source?'source-card-':'card-')+i;
 const b=B('',()=>{
  selected=selected===i?null:i;render(action);
  log(selected===null?'Вибір скасовано.':'Картку вибрано. Натисніть кнопку потрібної позиції.');
 },'case-card',action);
 b.disabled=passed;
 b.setAttribute('aria-pressed',String(i===selected));
 b.draggable=!passed;
 b.addEventListener('dragstart',ev=>{if(!passed&&ev.dataTransfer){ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain','case016:'+i);}});
 return push(b,E('strong',title),E('small',detail));
}
function render(target=''){
 const c=cases[level]; board.replaceChildren(E('p','Етап '+(level+1)+' з '+cases.length,'case-progress'),E('h3',c.title),E('p',c.help,'case-note'));
 const source=E('section','','case-slot');source.setAttribute('aria-label','Набір карток');bindDrop(source,-1);source.append(E('h4','Набір карток'));
 const pool=E('div','','case-items');
 deck.filter(i=>!slots.includes(i)).forEach(i=>pool.append(cardBtn(i,true)));
 if(!pool.children.length)pool.append(E('p','Усі картки розміщені.','case-empty'));
 source.append(pool);
 if(!passed&&selected!==null&&slots.includes(selected)){
  source.append(B('Повернути вибрану картку до набору',()=>move(selected,-1),'case-drop','remove'));
 }
 const zones=E('div','','case-items');
 c.slots.forEach((title,k)=>{
  const z=E('section','','case-slot');z.setAttribute('aria-label',title);bindDrop(z,k);z.append(E('h4',title));
  if(!passed){
   const b=B('Розмістити вибрану картку',()=>move(selected,k),'case-drop','slot-'+k);
   b.setAttribute('aria-label','Розмістити вибрану картку: '+title);
   b.disabled=selected===null;z.append(b);
  }
  if(slots[k]!==null)z.append(cardBtn(slots[k],false));else z.append(E('p','Поки порожньо','case-empty'));
  zones.append(z);
 });
 board.append(source,zones);
 if(!passed){
  board.append(B('Перевірити етап',()=>{
   if(slots.includes(null)){log('Заповніть усі позиції цього етапу.',false);return;}
   if(!slots.every((x,i)=>x===i)){log(c.bad,false);return;}
   passed=true;selected=null;
   if(level===cases.length-1){
    completed=true;render('report');
    if(!emitted){
     emitted=true;
     document.dispatchEvent(new CustomEvent('cyberlab:case-complete',{detail:{id:'16'}}));
    }
   }else render('next');
   log(c.pass);
  },'','check'));
 }else if(!completed){
  board.append(B('Наступний етап →',()=>{level++;init();focus('source-card-'+deck[0]);},'','next'));
 }else{
  const a=E('a','Перейти до звіту →','btn');a.href='#report';a.dataset.action='report';
  board.append(a);
 }
 if(target)focus(target);
}

let started=false;
function markStart(){if(started)return;started=true;document.dispatchEvent(new CustomEvent('cyberlab:case-start',{detail:{id:'16'}}));}
board.addEventListener('click',markStart,true);
board.addEventListener('dragstart',markStart,true);
document.addEventListener('cyberlab:profile-change',ev=>{if(!ev.detail?.previousId)return;level=0;started=false;completed=false;emitted=false;init();});

init();
})();
