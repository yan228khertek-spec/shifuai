'use strict';
(()=>{
const $=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>Array.from(root.querySelectorAll(s));
const page=document.body.dataset.page, params=new URLSearchParams(location.search);
// Send only fixed event IDs. Never include study content or URL parameters.
function goal(id){
 if(location.origin!=='https://shifuai.ru'||typeof window.ym!=='function')return;
 try{window.ym(115119411,'reachGoal',id)}catch{/* Analytics must not interrupt a lesson. */}
}
if(['schedule','centers','prices'].includes(page)){
 for(const a of all('main a[href="https://www.hmct.ru/exams"],main a[href="https://sinocenter.bgpu.ru/hsk/"]')){
  a.addEventListener('click',()=>goal('exam_center_click'))
 }
}
const menu=$('.menu'),nav=$('#nav');
function setMenu(open){nav.classList.toggle('show',open);menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>setMenu(!nav.classList.contains('show'));
document.addEventListener('click',e=>{if(!e.target.closest('header'))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('show')){setMenu(false);menu.focus()}});
const prefix='shifu-study-v2.';
function fallback(){all('.storage').forEach(n=>n.textContent='Браузер ограничил сохранение. Записи доступны только до закрытия этой страницы.')}
function read(k,def){try{return JSON.parse(localStorage.getItem(prefix+k)??'null')??def}catch{fallback();return def}}
function save(k,v){
 try{localStorage.setItem(prefix+k,JSON.stringify(v));return true}
 catch{fallback();return false}
}
function collection(key){
 const items=read(key,[]);
 return Array.isArray(items)?items:[]
}
function watch(keys,refresh){
 window.addEventListener('storage',event=>{
  if(event.key===null||keys.some(k=>event.key===prefix+k))refresh()
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh()})
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const level=$('select[name="level"]'),city=$('select[name="city"]'),month=$('select[name="month"]');
for(const s of [city,level,month])if(s&&Array.from(s.options).some(o=>o.value===params.get(s.name)))s.value=params.get(s.name);
const offline=location.protocol==='file:';
if(offline) all('a[href="./"]').forEach(a=>a.setAttribute('href','index.html'));
const fresh={words:0,known:0,notes:0,week:0,exam:0};
let totals=offline?{...fresh,...read('total',{})}:{...fresh};
// In file previews some browsers keep different local storage for each HTML file.
// Hand over counters only. Never send the student's text or words in a link.
if(offline&&/^#stats=\d{1,6}(-\d{1,6}){4}$/.test(location.hash)){
 const nums=location.hash.slice(7).split('-').map(Number);
 Object.keys(fresh).forEach((k,i)=>totals[k]=nums[i]);
 save('total',totals)
}
// Only file previews need a separate snapshot. On the site the collections are authoritative.
function stats(patch){
 if(!offline)return;
 Object.assign(totals,patch);
 save('total',totals)
}
function currentProgress(){
 if(offline)return totals;
 const cards=collection('cards');
 return {words:cards.length,known:cards.filter(c=>c.known===true).length,
  notes:collection('notes').length,week:collection('week').length,exam:collection('exam').length}
}
if(offline)document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');
 if(!a||a.hasAttribute('download')||!a.getAttribute('href').match(/^[a-z0-9-]+\.html(?:[?#]|$)/)||!Object.values(totals).some(Boolean))return;
 a.hash='stats='+Object.keys(fresh).map(k=>Number(totals[k])||0).join('-')
});
if(page==='library'){
 const q=$('#find');
 function search(){
  const query=q.value.trim().toLowerCase().replace(/ё/g,'е');
  let n=0;
  for(const group of all('.lib-target')){
   const rows=all('.shelf-item,.file-card',group);
   for(const row of rows){
    const text=(row.textContent+' '+(row.dataset.item||'')+' '+(row.matches('.file-card')?'издание для подготовки':'')).toLowerCase().replace(/ё/g,'е');
    row.hidden=!query.split(/\s+/).every(t=>text.includes(t))
   }
   group.hidden=rows.every(r=>r.hidden);if(!group.hidden)n++;
  }
  $('#none').hidden=n>0
 }
 q.oninput=search;$('#clear').onclick=()=>{q.value='';search();q.focus()};search()
}
if(page==='schedule'){
 function filter(){
  let n=0;
  for(const row of all('.date')){
   row.hidden=!!((city.value&&city.value!==row.dataset.city)||(month.value&&month.value!==row.dataset.month));
   if(!row.hidden)n++
  }
  $('#total').textContent='Сессий: '+n;$('#no-dates').hidden=n!==0
 }
 city.onchange=month.onchange=filter;
 $('#reset-dates').onclick=()=>{city.value=month.value='';filter();city.focus()};filter()
}
if(page==='prices'){
 function recalc(){
  let amount;
  for(const tr of all('[data-rate]')){
   const active=tr.dataset.rate===level.value;tr.classList.toggle('chosen',active);
   for(const cell of all('[data-key]',tr)){
    const target=active&&cell.dataset.key===city.value;
    cell.classList.toggle('hit',target);if(target)amount=cell.textContent;
   }
  }
  $('#rate').textContent=amount||'Уточните в центре';
  $('#rate').classList.toggle('unknown',!amount);
  $('#incl').textContent=amount?(Number(level.value)>2?'Письменный HSK и устный HSKK':'Письменный экзамен'):'Для HSK 7–9 прайс не указан';
  $('#fee-links a').href=amount?'schedule.html?city='+city.value:'centers.html';
  $('#fee-links a').firstChild.textContent=amount?'Выбрать дату':'К центрам'
 }
 city.onchange=level.onchange=recalc;recalc()
}
if(page==='writing'){
 const input=$('#glyphs'),sheet=$('#sheet'),grid=$('#lining'),trace=$('#tracing');
 const rows=14,columns=10,date=$('.worksheet time');
 sheet.style.setProperty('--columns',columns);
 function updateDate(){
  if(!date)return;
  const now=new Date();
  date.dateTime=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  date.textContent=now.toLocaleDateString('ru-RU');
 }
 updateDate();
 window.addEventListener('beforeprint',updateDate);
 function draw(){
  const chars=Array.from(input.value).filter(c=>/\p{Script=Han}/u.test(c));
  // Vector guides stay sharp in PDF and print with backgrounds disabled.
  const diagonals=grid.value==='x'?'M0 0L100 100M0 100L100 0':'';
  const guides=grid.value==='none'?'':`<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 50H100M50 0V100${diagonals}"/></svg>`;
  sheet.innerHTML=Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>`<span class="${c===0?'model':c<3?'ghost':''}">${guides}<i>${!c||(trace.checked&&c<3)?chars[r]||'':''}</i></span>`).join('')).join('');
  $('#count').textContent=chars.length>rows?'На лист попали первые '+rows+' иероглифов.':chars.length+' из '+rows+'. Учитываются только иероглифы.';
 }
 input.oninput=grid.onchange=trace.onchange=draw;$('#clear-grid').onclick=()=>{input.value='';draw();input.focus()};
 $('#print').onclick=()=>{
  if(sheet.textContent.trim())goal('writing_print_open');
  window.print()
 };
 draw()
}
for(const list of all('[data-tasks]')){
 const key=list.dataset.tasks, tasks=all('input',list);
 let completed=false;
 function restore(){
  const prev=collection(key);
  if(key==='week')completed=completed||read('weekCompleted',false)||tasks.every(t=>prev.includes(t.value));
  tasks.forEach(t=>t.checked=prev.includes(t.value));
  update(false)
 }
 function update(changed){
  const now=tasks.filter(t=>t.checked).map(t=>t.value);
  $('progress',list).value=now.length;$('output',list).textContent=now.length+' из '+tasks.length;
  if(changed){
   const stored=save(key,now);
   if(key==='week'&&!completed&&now.length===tasks.length&&!read('weekCompleted',false)){
    completed=true;
    if(stored)save('weekCompleted',true);
    goal('plan_finished')
   }
  }
  stats({[key]:now.length})
 }
 list.onchange=()=>update(true);
 restore();watch([key],restore)
}
if(page==='grammar'){
 const form=$('#notes'),q=$('#note-q'),list=$('#note-list');
 let notes=collection('notes');
 // Course entries share the existing collection. Only edit a dedicated reader record.
 const session=new Map();
 form.readerRead=(key,topic)=>{
  if(topic)return notes.find(n=>n.id==='course:'+topic.id)?.rule||'';
  return session.has(key)?session.get(key):read('reader.'+key,'');
 };
 form.readerWrite=(key,value,topic)=>{
  let stored;
  if(topic){
   const id='course:'+topic.id;
   notes=notes.filter(n=>n.id!==id);
   if(value)notes.unshift({id,level:topic.level,title:topic.form+' · '+topic.title,rule:value,example:''});
   stored=save('notes',notes);render();
  }else{
   session.set(key,value);stored=save('reader.'+key,value);
  }
  if(!stored)throw new Error('Session storage only');
 };
 if(params.get('view')==='notes'&&!params.has('level')&&notes.length&&Array.from(level.options).some(o=>o.value===notes[0]?.level))level.value=notes[0].level;
 watch(['notes'],()=>{notes=collection('notes');render()});
 function render(){
  const view=notes.filter(n=>n.level===level.value&&[n.title,n.rule,n.example].join(' ').toLowerCase().includes(q.value.toLowerCase().trim()));
  list.innerHTML=view.map(n=>`<article class="saved"><div><h3>${esc(n.title)}</h3><p>${esc(n.rule)}</p><p class="eg">${esc(n.example)}</p></div><button type="button" data-remove="${esc(n.id)}">Удалить</button></article>`).join('')||`<div class="empty">${q.value?'Попробуйте другой запрос.':'Добавьте первый конспект этого уровня выше.'}</div>`;
  stats({notes:notes.length})
 }
 level.onchange=()=>{q.value='';render()};q.oninput=render;
 form.onsubmit=e=>{
  e.preventDefault();let item={id:String(Date.now()),level:level.value};
  for(const fld of ['title','rule','example']){
   const control=form.elements.namedItem(fld);item[fld]=control.value.trim();if(!item[fld]){control.focus();return}
  }
  notes.unshift(item);save('notes',notes);form.reset();q.value='';render();list.scrollIntoView({block:'nearest'});
 };
 list.onclick=e=>{
  const b=e.target.closest('[data-remove]');if(!b||!confirm('Удалить эту запись из конспектов?'))return;
  const idx=notes.findIndex(n=>n.id===b.dataset.remove);if(idx<0)return;notes.splice(idx,1);save('notes',notes);render()
 };
 render()
}
const lesson=$('[data-lesson]');
if(lesson){
 const add=$('#add-lesson'),status=$('#lesson-status'),key=lesson.dataset.lesson;
 add.hidden=false;
 add.onclick=()=>{
  const cards=collection('cards'),newCards=[];
  for(const entry of all('.vocab>div',lesson)){
   const han=$('dt',entry).textContent,ru=$('.meaning',entry).textContent;
   if(cards.some(c=>c.level===key&&c.han===han))continue;
   newCards.push({han,ru,level:key,id:'lesson-'+key+'-'+han})
  }
  if(!newCards.length){status.textContent='Все слова уже есть в вашей колоде.';return}
  const combined=cards.concat(newCards);
  if(!save('cards',combined)){
   status.textContent=collection('cards')===combined?'Слова доступны до закрытия вкладки.':'Браузер ограничил сохранение карточек. Проверьте настройки хранилища.';
   return
  }
  stats({words:combined.length,known:combined.filter(c=>c.known).length});
  status.textContent='Добавлено карточек — '+newCards.length+'. Откройте «Мои карточки», чтобы начать повторение.';
  goal('card_saved')
 }
}
if(page==='cards'){
 const form=$('#deck'),stage=$('#study'),list=$('#deck-list'),msg=$('#flash-status');
 let cards=collection('cards'),round=null;
 watch(['cards'],()=>{cards=collection('cards');round=null;msg.textContent='';render()});
 const selection=()=>cards.filter(c=>c.level===level.value);
 function showList(){
  list.innerHTML=selection().map(c=>`<div class="saved"><div><h3 lang="zh">${esc(c.han)}</h3><p>${esc(c.ru)}</p></div><small>${c.known===true?'Вспомнил':c.known===false?'Повторить':'Новое'}</small><button data-delete="${esc(c.id)}">Удалить</button></div>`).join('')||'<p class="empty">Здесь появятся слова из вашей колоды.</p>';
  stats({words:cards.length,known:cards.filter(c=>c.known).length})
 }
 function render(){
  showList();const active=selection(),repeat=active.filter(c=>c.known===false);
  if(round&&round.i<round.items.length){
   const word=round.items[round.i];
   stage.innerHTML=`<p>Карточка ${round.i+1} из ${round.items.length}</p><div class="flash" lang="zh">${esc(word.han)}</div>${round.flipped?`<p class="translation">${esc(word.ru)}</p><div class="actions"><button class="btn" data-pass="yes">Помню</button><button class="link dark" data-pass="no">Повторить</button></div>`:'<button class="btn" data-turn>Показать перевод</button>'}`;
   return
  }
  stage.innerHTML=`<h3>${round?'Результат':'Самопроверка'}</h3><p>${round?'Вспомнили '+round.hits+' из '+round.items.length+'.':active.length?'Вспомните значение каждого слова, затем откройте перевод и оцените свой ответ.':'Начните с одного слова. После добавления карточки здесь можно будет проверить себя.'}</p>${active.length?`<button class="btn" data-run="all">Пройти колоду (${active.length})</button>`:''}${repeat.length?`<button class="link" data-run="hard">Повторить трудные (${repeat.length})</button>`:''}`;
 }
 level.onchange=()=>{round=null;msg.textContent='';render()};
 form.onsubmit=e=>{
  e.preventDefault();const input=form.elements.namedItem('han'),han=input.value.trim(),ru=form.elements.namedItem('ru').value.trim();
  if(!han||!ru){msg.textContent='Заполните оба поля.';return}
  if(selection().some(c=>c.han===han&&c.ru===ru)){msg.textContent='Эта карточка уже добавлена.';return}
  cards.push({han,ru,id:String(Date.now()),level:level.value});const saved=save('cards',cards);
  if(saved)goal('card_saved');
  form.reset();msg.textContent=saved?'Карточка добавлена.':'Карточка доступна только до закрытия страницы.';input.focus();round=null;render()
 };
 list.onclick=e=>{
  const b=e.target.closest('[data-delete]');if(!b||!confirm('Удалить карточку из колоды?'))return;
  const i=cards.findIndex(c=>c.id===b.dataset.delete);if(i<0)return;cards.splice(i,1);save('cards',cards);round=null;render()
 };
 stage.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;const data=button.dataset;
  if(data.run){
   const items=selection().filter(c=>data.run==='all'||c.known===false);
   for(let j=items.length-1;j>0;j--){const i=Math.floor(Math.random()*(j+1));[items[j],items[i]]=[items[i],items[j]]}
   round={items,i:0,hits:0,flipped:false}
  }else if('turn' in data)round.flipped=true;
  else if(data.pass&&round.flipped){
   const ok=data.pass==='yes';round.items[round.i].known=ok;round.hits+=Number(ok);round.i++;round.flipped=false;save('cards',cards);
   if(round.i===round.items.length)goal('deck_finished')
  }
  render();$('button',stage)?.focus({preventScroll:true})
 };
 render()
}
if(page==='progress'){
 function summary(){
  totals=currentProgress();
  $('#summary').innerHTML=[['cards','Карточки слов',totals.known+' из '+totals.words,'отмечено «Помню»'],['grammar','Конспекты',totals.notes,'личных записей по грамматике'],['plan','Неделя китайского',totals.week+' из 7','занятий выполнено'],['materials','День экзамена',totals.exam+' из 5','пунктов проверено']].map(([url,name,n,detail])=>`<a class="feature" href="${url}.html${url==="grammar"?"?view=notes":""}"><h3>${name}</h3><b class="figure">${esc(n)}</b><p>${detail}</p></a>`).join('')
 }
 summary();watch(['cards','notes','week','exam'],summary)
}
})();

