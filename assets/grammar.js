'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const data=JSON.parse($('grammar-data').textContent);
 const sources=JSON.parse($('grammar-sources').textContent);
 const q=$('g-query'),cat=$('g-cat'),list=$('g-list'),reader=$('g-reader'),layout=$('g-layout');
 const form=$('notes'),noteLevel=document.querySelector('select[name="level"]');
 const params=new URLSearchParams(location.hash.startsWith('#/grammar?')?location.hash.split('?')[1]:location.search);
 const levels=['','1','2','3','4','5','6','7-9'];
 const label=l=>l?'HSK '+l.replace('-','–'):'Все';
 const node=(tag,text,cls)=>{
  const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;
 };
 const button=(txt,click,cls='g-link')=>{
  const el=node('button',txt,cls);el.type='button';el.onclick=click;return el;
 };
 const zh=(txt,cls)=>{const el=node('p',txt,cls);el.lang='zh';return el};
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s.·*…，,。+—“”()（）/]/g,'');
 const course=JSON.parse($('grammar-course').textContent);
 const topics=[...course.lessons,...data.filter(d=>d.title)];
 const links=new Map(course.lessons.map(t=>[t.id,t]));
 const program=new Map(data.map(d=>[d.level+':'+d.row,d]));
 const topicSearch=topics.map(d=>[...Object.values(d),...(d.rows||[]).map(n=>program.get(d.level+':'+n).raw)].flat(2).map(v=>normalize(String(v))).join('|'));
 const search=data.map(d=>Object.values(d).flat(2).map(v=>normalize(String(v))).join('|'));
 let level=levels.includes(params.get('level'))?params.get('level'):'';
 let mode=params.get('view')==='notes'?'notes':'topics',active=null,lastBookMode='topics';
 const fields=['title','rule','example'].map(k=>form.elements.namedItem(k));
 const draft=()=>fields.some(f=>f.value.length);
 function setNoteLevel(l){
  if(l&&l!==noteLevel.value){noteLevel.value=l;noteLevel.dispatchEvent(new Event('change',{bubbles:true}))}
 }
 const samples=d=>d.examples||[[d.example,d.py,d.ru]];
 function transfer(d){
  // Changing sections must not overwrite a student's unfinished text or its level.
  const status=$('g-status');
  if(draft()){
   status.textContent='В форме есть черновик. Сохраните его или очистите поля, затем вернитесь к теме.';
  }else{
   setNoteLevel(d.level);
   const title=d.form?d.form+' · '+d.title:d.raw.length<=72?d.raw:d.name;
   fields[0].value=title;
   fields[1].value=d.scheme?[d.scheme,d.rule,d.breakdown,d.note,d.nuance,d.error,'Верно для этого примера — '+d.right].join('\n'):d.rule||d.name+'\n'+d.raw;
   fields[2].value=d.title?samples(d).map(([text,py,ru])=>[text.replaceAll('*',''),py,ru].join('\n')).join('\n\n'):'';
   status.textContent=d.scheme?'Правило и три примера перенесены в форму. Проверьте текст перед сохранением.':d.title?'Правило и пример перенесены в форму. Проверьте текст перед сохранением.':'Добавьте свой пример и перевод перед сохранением.';
  }
  show('notes');
  status.tabIndex=-1;status.focus({preventScroll:true});status.scrollIntoView({block:'center'});
 }
 form.addEventListener('reset',()=>{$('g-status').textContent=''});
 function show(next){
  const notes=next==='notes',previous=mode;
  for(const b of $('g-switch').children)b.setAttribute('aria-pressed',String(b.dataset.gView===next));
  $('g-book').hidden=notes;$('g-notes').hidden=!notes;
  document.querySelector('#g-book .g-source').hidden=next!=='all';
  mode=next;
  if(notes){if(!draft())setNoteLevel(level);return}
  if(next!==lastBookMode||!layout.dataset.reading)refresh();
  else if(previous===next&&innerWidth<=780)layout.dataset.reading='false';
  lastBookMode=next;
 }
 function sourceLink(id){
  const source=sources[id];
  if(!source)return null;
  const a=node('a',source.label,'g-page-link');
  a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
 }
 function renderArticle(t,group,ref,paths){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const prose=s=>esc(s).replace(/[\u3400-\u9fff]+/g,x=>'<span lang="zh">'+x+'</span>');
 const num=n=>String(n).padStart(2,'0');
 const level='HSK '+t.level.replace('-','–');
 const sections=['Правило','Примеры','Сравнение','Как выбрать вариант'];
 const icon=(d)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
 const back=`<a class="ga-back" href="${paths.list}">${icon('M20 12H4m7-7-7 7 7 7')}К темам</a>`;
 const adjacent=(offset,caption)=>{
  const v=group[t.order-1+offset];
  return v?`<a data-article="${v.id}" rel="${offset<0?'prev':'next'}" href="${paths.article(v.id)}"><small>${caption}</small><strong>${esc(v.title)}</strong></a>`:'';
 };
 const example=([cn,py,ru],i)=>{
  const zh=cn.split('*').map((piece,j)=>{
   if(j%2===0)return esc(piece);
   const inner='<mark>'+esc(piece)+'</mark>';
   return t.words.includes(piece)?`<a class="ga-word" href="${paths.dictionary}#${encodeURIComponent(piece)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(piece)} в словаре">${inner}</a>`:inner;
  }).join('');
  return `<li class="g-example">
   <div class="ga-index" aria-hidden="true">${num(i+1)}</div>
   <div><p class="g-zh" lang="zh">${zh}</p><p class="g-py" lang="zh-Latn">${esc(py)}</p>
   <p class="g-ru" id="ga-ru-${i}">${esc(ru)}</p>
   <button hidden class="ga-reveal" aria-controls="ga-ru-${i}" aria-expanded="false">Показать перевод</button>
   ${i===t.explained?'<p class="g-breakdown">'+prose(t.breakdown)+'</p>':''}</div></li>`;
 };
 return `<article id="ga" class="wrap ga" data-id="${t.id}" data-level="${t.level}">
  <div class="ga-bar">${back}<span>${level} <i>·</i> Тема ${num(t.order)} из ${group.length}</span>
   <button hidden class="ga-save" aria-pressed="false">${icon('M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z')}<span>В закладки</span></button>
  </div>
  <div class="ga-grid">
   <div class="ga-text">
    <section id="ga-0">
     <h1 tabindex="-1">${esc(t.title)}</h1>
     <p class="ga-form" lang="zh">${esc(t.form)}</p>
     <p class="ga-rule">${prose(t.rule)}</p>
     <p class="ga-scheme">${prose(t.scheme)}</p>
    </section>
    <section id="ga-1">
     <div class="ga-ex-head"><h2>Примеры</h2><div class="ga-switch" hidden>
       <button data-part="py" aria-pressed="true">Пиньинь</button><button data-part="ru" aria-pressed="true">Перевод</button>
     </div></div>
     <ol>${t.examples.map(example).join('')}</ol>
    </section>
    <section id="ga-2"><h2>Сравните</h2><p>${prose(t.note)}</p><p class="g-nuance">${prose(t.nuance)}</p></section>
    <section id="ga-3"><h2>Как выбрать вариант</h2><p>${prose(t.error)}</p>
     <dl class="ga-pair"><div><dt>Здесь не подходит</dt><dd lang="zh">${esc(t.wrong)}</dd></div><div><dt>Подходит</dt><dd lang="zh">${esc(t.right)}</dd></div></dl>
     ${ref?`<a class="g-page-link" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.label)}</a>`:''}
    </section>
    <div class="ga-actions">
     <a class="btn ga-note" href="${paths.note}">Перенести в конспект</a>
     <button class="ga-done" hidden aria-pressed="false">Отметить изученной</button>
    </div>
    <p role="status" class="ga-message"></p>
    <div class="ga-adjacent">${adjacent(-1,'← Предыдущая тема')}${adjacent(1,'Следующая тема →')}</div>
    ${back}
   </div>
   <aside class="ga-aside" aria-label="Разделы статьи">
    <strong>${esc(t.block)}</strong>
    ${sections.map((s,i)=>`<button data-jump="${i}"${i===0?' aria-current="location"':''}>${s}</button>`).join('')}
    <a class="ga-course" href="${paths.course}">Открыть в курсе ${level} →</a>
   </aside>
  </div>
 </article>`;
}
function bindArticle(el,store){
 const $=s=>el.querySelector(s),all=s=>Array.from(el.querySelectorAll(s));
 const key='shifu-hsk'+el.dataset.level+'-reader.v1.',id=el.dataset.id;
 const get=k=>{try{return store.getItem(key+k)}catch{return ''}};
 const set=(k,v)=>{
  try{store.setItem(key+k,v)}catch{$('.ga-message').textContent='Браузер ограничил сохранение. Отметки действуют до закрытия страницы.'}
 };
 set('last',id);
 for(const [cls,name,no,yes] of [['save','saved.','В закладки','В закладках'],['done','done.','Отметить изученной','Изучено · отменить']]){
  const b=$('.ga-'+cls),txt=b.querySelector('span')||b;
  const draw=flag=>{b.setAttribute('aria-pressed',String(flag));txt.textContent=flag?yes:no};
  draw(get(name+id)==='1');b.hidden=false;
  b.onclick=()=>{const flag=b.getAttribute('aria-pressed')!=='true';draw(flag);set(name+id,flag?'1':'')};
 }
 for(const button of all('[data-part]')){
  const name=button.dataset.part;
  const draw=show=>{
   button.setAttribute('aria-pressed',String(show));
   for(const text of all('.g-'+name))text.hidden=!show;
   if(name==='ru')for(const b of all('.ga-reveal')){
    b.hidden=show;b.textContent='Показать перевод';b.setAttribute('aria-expanded','false');
   }
  };
  draw(get(name)!=='off');
  button.onclick=()=>{const show=button.getAttribute('aria-pressed')==='false';draw(show);set(name,show?'':'off')};
 }
 $('.ga-switch').hidden=false;
 for(const b of all('.ga-reveal'))b.onclick=()=>{
  const ru=b.previousElementSibling;
  ru.hidden=!ru.hidden;b.setAttribute('aria-expanded',String(!ru.hidden));
  b.textContent=ru.hidden?'Показать перевод':'Скрыть перевод';
 };
 const menus=all('[data-jump]'),sections=all('section');
 const update=()=>{
  const index=Math.max(0,sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.28).length-1);
  menus.forEach((b,i)=>i===index?b.setAttribute('aria-current','location'):b.removeAttribute('aria-current'));
 };
 for(const b of menus)b.onclick=()=>{
  const section=sections[+b.dataset.jump];
  section.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  const h=section.querySelector('h1,h2');h.tabIndex=-1;h.focus({preventScroll:true});
 };
 window.addEventListener('scroll',update,{passive:true});
 return ()=>window.removeEventListener('scroll',update);
}
// Keep the list and any unsaved note in place while reading. The same URLs also
// serve complete HTML articles on first load, refresh and open in new tab.
const portable=/* portable-grammar */false;
const directory=$('g-book').closest('.page'),main=$('content');
const dirTitle=document.title,rootURL=portable?null:new URL('.',location.href);
const articleURL=id=>portable?'#/grammar?topic='+id:new URL('grammar/'+id+'.html',rootURL).href;
const catalogURL=portable?'#/grammar':new URL('grammar.html',rootURL).href;
const initialURL=params.has('topic')?catalogURL:location.href;
let restoreList=null,release=null,baseTag=null,paused=null,depth=0;
const simpleClick=e=>e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey;
function topicAnchor(t,cls){
 const a=node('a','',cls);a.href=articleURL(t.id);a.dataset.article=t.id;return a;
}
function dismissArticle(){
 release?.();release=null;$('ga')?.remove();baseTag?.remove();baseTag=null;
 directory.hidden=false;document.title=dirTitle;depth=0;
}
function resumeList(){
 dismissArticle();
 if(paused){
  const {shell,y}=paused;paused=null;
  if(shell.showModal)shell.showModal();else shell.setAttribute('open','');
  shell.querySelector('div').shadowRoot.dispatchEvent(new Event('shifu:resume'));
  shell.scrollTop=y;
 }
 if(restoreList){
  restoreList.focus?.focus({preventScroll:true});
  window.scrollTo({top:restoreList.y,behavior:'instant'});
 }
}
function replaceWithList(){
 const url=restoreList?.url||initialURL;
 try{history.replaceState({},'',url)}
 catch{if(portable)location.replace(url)}
}
function leaveForAction(){
 dismissArticle();
 if(paused){paused.shell.remove();paused=null}
 replaceWithList();
}
function displayArticle(t){
 release?.();$('ga')?.remove();
 if(!portable&&!baseTag){
  baseTag=node('base','');baseTag.href=initialURL;document.head.prepend(baseTag);
 }
 directory.hidden=true;
 const list=catalogURL+'?level='+t.level;
 const group=topics.filter(x=>x.level===t.level);
 const paths={list,article:articleURL,dictionary:portable?'https://shifuai.ru/dictionary.html':new URL('dictionary.html',rootURL).href,note:list+'&note='+t.id,course:list+'&course='+t.id};
 main.insertAdjacentHTML('beforeend',renderArticle(t,group,sources[t.id],paths));
 const el=$('ga');
 document.title=t.title+' · '+t.form+' · '+label(t.level)+' · Shifu AI';
 release=bindArticle(el,{getItem:k=>form.readerRead(k),setItem:(k,v)=>form.readerWrite(k,v)});
 el.onclick=e=>{
  const a=e.target.closest('a');if(!a||!simpleClick(e))return;
  if(a.matches('.ga-back')){
   e.preventDefault();
   if(depth)history.go(-depth);
   else{replaceWithList();resumeList()}
  }else if(a.matches('.ga-note')){
   e.preventDefault();leaveForAction();transfer(t);
  }else if(a.matches('.ga-course')){
   e.preventDefault();leaveForAction();openCourse(t.level,t.id);
  }
 };
 el.querySelector('h1').focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'instant'});
}
function enterArticle(e,t,trigger,shell){
 if(!simpleClick(e)||!t)return;
 const next=depth+1;
 const state={grammarArticle:t.id,depth:next};
 try{history.pushState(state,'',articleURL(t.id))}
 catch{
  // Some file viewers allow fragment navigation but forbid changing a file URL via pushState.
  if(!portable)return;
  location.hash=articleURL(t.id);
  try{history.replaceState(state,'')}catch{}
 }
 e.preventDefault();
 if(!depth){
  restoreList={url:initialURL,y:window.scrollY,focus:trigger};
  if(shell){
   paused={shell,y:shell.scrollTop};
   if(shell.close)shell.close();else shell.removeAttribute('open');
  }
 }
 depth=next;displayArticle(t);
}
main.addEventListener('click',e=>{
 const a=e.target.closest('a[data-article]');
 if(!e.defaultPrevented&&a)enterArticle(e,links.get(a.dataset.article),a);
});
function onHistory(e){
 if(!directory.isConnected)return;
 const t=links.get(history.state?.grammarArticle);
 if(t&&$('ga')?.dataset.id===t.id&&depth===history.state.depth)return;
 if(t){depth=history.state.depth;displayArticle(t)}
 else if($('ga'))resumeList();
}
window.addEventListener('popstate',onHistory);
function destroyGrammar(){
 window.removeEventListener('popstate',onHistory);
 release?.();baseTag?.remove();
}
function initArticle(){
 const t=links.get(params.get('topic'));
 if(t){displayArticle(t);return}
 const note=links.get(params.get('note')),fromCourse=links.get(params.get('course'));
 if(note)transfer(note);
 else if(fromCourse)openCourse(fromCourse.level,fromCourse.id);
}

 function selectRow(d,b,user){
  if(active)active.removeAttribute('aria-current');
  active=b;b.setAttribute('aria-current','true');layout.dataset.reading=String(user);
  reader.hidden=false;reader.replaceChildren();
  reader.append(button('← К списку',()=>{layout.dataset.reading='false';b.focus()},'g-link g-back'),
    node('p',label(d.level)+' · '+d.path,'g-meta'),node('h2',d.name),zh(d.raw,'g-zh'));
  const ref=node('div','','g-cite');
  ref.append(node('span',label(d.level)+' · строка '+d.row+' по порядку'),node('span','PDF, стр. '+d.page+' · печ. стр. '+(d.page-3)));
  reader.append(ref,zh(d.zh,'g-meta'),node('h3','Разборы по этой строке','g-subhead'));
  for(const id of d.links){
   const t=links.get(id),a=topicAnchor(t,'g-link g-related');
   a.textContent=t.title;reader.append(a);
  }
  reader.append(button('Перенести в конспект',()=>transfer(d),'btn'));
  if(user&&innerWidth<=780){reader.focus({preventScroll:true});reader.scrollIntoView({block:'start'})}
 }
 function refresh(){
    const ready=!!course.markup[level];
  courseLevelSelect.parentElement.hidden=!!level&&!ready;
  if(ready)courseLevelSelect.value=level;
  const query=normalize(q.value);
  const catalog=mode==='all'?data:topics, index=mode==='all'?search:topicSearch;
  const fits=d=>!level||d.level===level;
  const available=new Set(catalog.filter(fits).flatMap(d=>d.categories||[d.cat]));
  for(const opt of cat.options)opt.disabled=!!opt.value&&!available.has(opt.value);
  if(!available.has(cat.value))cat.value='';
  const group=cat.value;
  const view=catalog.filter((d,i)=>fits(d)&&(!group||(d.categories||[d.cat]).includes(group))&&index[i].includes(query));
  for(const b of $('g-levels').children)b.setAttribute('aria-pressed',String(b.dataset.level===level));
  $('g-clear').hidden=!q.value;
  $('g-count').textContent=(mode==='topics'?'Разборы с примерами':'Строки программы')+' · '+view.length;
  $('g-empty').hidden=!!view.length;
  $('g-reset').textContent=query&&mode==='topics'?'Искать по всему справочнику':'Сбросить фильтры';
  const fragment=document.createDocumentFragment();
  for(const d of view){
   const b=d.id?topicAnchor(d,'g-pick'):button('',()=>selectRow(d,b,true),'g-pick');
   const formula=d.form||d.raw,pattern=node('span',formula.length>64?formula.slice(0,63)+'…':formula);pattern.lang='zh';
   b.append(node('small',label(d.level)+' · '+d.cat),node('strong',d.title||d.name),pattern);
   fragment.append(b);
  }
  list.replaceChildren(fragment);list.scrollTop=0;active=null;reader.hidden=true;layout.dataset.reading='false';
  layout.classList.toggle('g-directory',mode==='topics');
  if(mode==='all'&&view.length)selectRow(view[0],list.firstElementChild,false);
 }
 for(const l of levels){
  const b=button(label(l),()=>{level=l;refresh()},'');b.dataset.level=l;$('g-levels').append(b)
 }
 for(const name of new Set(data.map(d=>d.cat)))cat.add(new Option(name,name));
 for(const b of $('g-switch').children)b.onclick=()=>show(b.dataset.gView);
 q.oninput=refresh;cat.onchange=refresh;
 $('g-clear').onclick=()=>{q.value='';refresh();q.focus()};
 $('g-reset').onclick=()=>{
  level='';cat.value='';
  if(mode==='topics'&&normalize(q.value))show('all');
  else{q.value='';refresh()}
  q.focus();
 };
 // The reader uses a separate DOM and scroll area so the directory and unsaved form remain intact.
function openCourse(courseLevel,initial='topics'){
 const shell=document.createElement('dialog'),host=document.createElement('div');
 shell.id='g-course';shell.setAttribute('aria-label','Курс грамматики '+label(courseLevel));
 host.className='ym-hide-content';shell.append(host);
 const scope=host.attachShadow({mode:'open'});
 scope.innerHTML=course.shared+course.markup[courseLevel].replace('<!--art-->',course.markup.art);
 scope.querySelector('progress').max=course.lessons.filter(t=>t.level===courseLevel).length;
 fillArticles(scope,courseLevel);
 document.body.append(shell);
 const trigger=document.activeElement;
 function exit(toNotes){
  if(shell.open&&shell.close)shell.close();
  shell.remove();
  trigger?.focus({preventScroll:true});
  if(toNotes){
   show('notes');if(!draft())setNoteLevel(courseLevel);
   $('g-notes').scrollIntoView({block:'start'});
  }
 }
 scope.getElementById('exit').onclick=()=>exit(false);
 scope.getElementById('site-notes').onclick=()=>exit(true);
 shell.addEventListener('cancel',e=>{e.preventDefault();exit(false)});
 if(shell.showModal)shell.showModal();else shell.setAttribute('open','');
 const route={hash:'#'+initial},stack=[],events=new EventTarget();
 const history={
  state:null,
  pushState(state,_,hash){stack.push([route.hash,this.state]);route.hash=hash;this.state=state},
  back(){if(!stack.length)return;[route.hash,this.state]=stack.pop();events.dispatchEvent(new Event('popstate'))}
 };
 const viewport={get scrollY(){return shell.scrollTop},scrollTo(x,y){shell.scrollTop=y},
  addEventListener:(...args)=>events.addEventListener(...args)};
 const raf=fn=>window.requestAnimationFrame?window.requestAnimationFrame(()=>{if(shell.isConnected)fn()}):fn();
 const notesPrefix='shifu-hsk'+courseLevel+'-review.v1.';
 function entry(key){return key.startsWith(notesPrefix)&&links.get(key.slice(notesPrefix.length))}
 const storage={
  getItem(key){return form.readerRead(key,entry(key))},
  setItem(key,v){form.readerWrite(key,v,entry(key))},
  removeItem(key){form.readerWrite(key,'',entry(key))}
 };
 function startReader(document,location,history,window,localStorage,requestAnimationFrame){
  (()=>{
'use strict';
const $=(s,el=document)=>el.querySelector(s), all=(s,el=document)=>Array.from(el.querySelectorAll(s));
const paths={
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 pen:'M15 5l4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1zM13 21h8',
 flag:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
 list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
 search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 close:'M6 6l12 12M18 6 6 18',down:'M5 9l7 7 7-7',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',tick:'M4 12l5 5L20 6'
};
const icon=(key,cls='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="'+cls+'"><path d="'+paths[key]+'"/></svg>';
all('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[ёе]\u0308/g,'е').replace(/[\u0300-\u036f\s，。？！、.,?!…·\-]+/g,'');
const safe=s=>s.replace(/[&<>"]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[k]));
const pad=n=>String(n).padStart(2,'0'), count=n=>n+' '+(n%100>=11&&n%100<=14?'тем':n%10===1?'тема':n%10>=2&&n%10<=4?'темы':'тем');
const courseLevel=$('#hero h1 span').textContent.split(' ').pop().replace('–','-');
const pref='shifu-hsk'+courseLevel+'-reader.v1.', noteKey=id=>'shifu-hsk'+courseLevel+'-review.v1.'+id;
function get(k){try{return localStorage.getItem(k)||''}catch{$('#offline').hidden=false;return ''}}
function put(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);return true}catch{$('#offline').hidden=false;return false}}
const titles={topics:'Темы',saved:'Закладки',notes:'Конспекты',program:'Программа'};
const sections=['Все разделы'],topics=all('article').map(el=>{
 const id=el.id,name=el.dataset.section;
 if(!sections.includes(name))sections.push(name);
 const title=$('h1',el).textContent,form=$('.form',el).textContent,order=+el.dataset.order;
 const corpus=norm(all('h1,.form,.scheme,.scheme+p,.ex p,h3:not(details h3),h3+p,.nuance,.pair',el).map(e=>e.textContent).join(' '));
 const lesson=all('h1,.form,.scheme,.scheme+p,.ex p,h3:not(details h3),h3+p,.nuance,.pair',el).map(e=>e.matches('.pair')?[...e.children].map(x=>x.textContent).join(' · '):e.textContent).join('\n');
 return {id,el,title,form,order,corpus,lesson,section:sections.indexOf(name),note:get(noteKey(id)),saved:get(pref+'saved.'+id)==='1',done:get(pref+'done.'+id)==='1'};
});
const byId=new Map(topics.map(t=>[t.id,t])),refs=new Set([...all('#books,#books li[id]').map(e=>e.id)]);
const query=$('#query'),section=$('#section'),status=$('#status'),rows=$('#rows');
const state=()=>({q:'',sec:0,status:'all',y:0,focus:null});
const lists={topics:state(),notes:state(),saved:state(),program:state()};
let tab='topics',active=null,last=byId.get(get(pref+'last')),toastTimer,routeId=0;
let showPy=get(pref+'py')!=='off',showRu=get(pref+'ru')!=='off';
const label=t=>pad(t.order)+' · '+t.title;
function toast(text){$('#toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',2100)}
function progress(){
 const n=topics.filter(t=>t.done).length;
 $('#progress span').textContent='Изучено '+n+' из '+topics.length;
 $('progress').value=n;
 const next=last&&!last.done?last:topics.slice(last?.order||0).find(t=>!t.done)||topics.find(t=>!t.done);
 const target=next||topics[0];
 const verb=!next?'Повторить курс':last||n?'Продолжить':'Начать обучение';
 $('#start').innerHTML='<a class="action" href="#'+target.id+'">'+verb+icon('arrow')+'</a>'+(last||n?'<small>'+safe(label(target))+'</small>':'');
}
function bookmark(t){
 const title=(t.saved?'Убрать из закладок':'Добавить в закладки')+' · '+t.title;
 return '<button class="tool save" data-id="'+t.id+'" aria-label="'+safe(title)+'" title="'+safe(title)+'" aria-pressed="'+t.saved+'">'+icon('flag')+'</button>';
}
function activeFilters(){
 return norm(query.value)!==''||status.value!=='all'||section.value!=='0';
}
function selectChapter(idx){
 section.value=String(idx);renderRows();$('#directory').scrollIntoView({block:'start'});
}
function renderRows(){
 const f=lists[tab];f.q=query.value;f.sec=+section.value;f.status=status.value;
 const q=norm(f.q);
 $('#clear').hidden=!query.value;
 const pool=topics.filter(t=>tab==='notes'?t.note.trim():tab==='saved'?t.saved:true);
 const filtered=pool.filter(t=>(f.status==='all'||(f.status==='done')===t.done)&&
  (!q||t.corpus.includes(q)||String(t.order)===q||pad(t.order)===q||tab==='notes'&&norm(t.note).includes(q)));
 const hits=filtered.filter(t=>!f.sec||t.section===f.sec);
 $('#chapters').innerHTML=sections.map((name,i)=>'<button class="chap" aria-pressed="'+(i===f.sec)+'" data-sec="'+i+'"><span>'+(i?pad(i):icon('list'))+'</span>'+name+'<strong>'+filtered.filter(t=>!i||t.section===i).length+'</strong></button>').join('');
 const subset=activeFilters();
 $('#summary').innerHTML=subset?'<span>Найдено · '+count(hits.length)+'</span><button id="reset" class="text">Сбросить фильтры</button>':'';
 if(!hits.length){
  const [msg,hint]=subset?['Ничего не найдено','Измени запрос или сбрось фильтры.']:tab==='saved'?['Пока нет закладок','Нажми на значок закладки рядом с темой, чтобы вернуться к ней позже.']:['Здесь появятся твои конспекты','Открой тему и нажми на карандаш, чтобы записать пример или добавить весь разбор.'];
  rows.innerHTML='<div class="blank"><h2>'+msg+'</h2><p>'+hint+'</p>'+(subset?'':'<a class="action" href="#topics">Выбрать тему '+icon('arrow')+'</a>')+'</div>';return;
 }
 const ordered=q?[...hits].sort((a,b)=>score(b)-score(a)):hits;
 function score(t){return 4*Number(norm(t.form)===q)+2*Number(norm(t.form).includes(q))+Number(norm(t.title).includes(q))}
 let group=-1;
 rows.innerHTML=ordered.map(t=>{
  let head='';
  if(!q&&t.section!==group){
   group=t.section;
   const members=hits.filter(x=>x.section===group);
   head='<div class="group"><h2>'+sections[group]+'</h2><small>'+count(members.length)+'</small></div>';
  }
  const number=t.done?'<span class="num" aria-label="Изучено">'+icon('tick')+'</span>':'<span class="num">'+pad(t.order)+'</span>';
  const preview=tab==='notes'?'<small>'+safe(t.note.slice(0,160))+'</small>':'';
  return head+'<div class="row"><a class="rowlink" href="#'+t.id+'">'+number+'<div class="rowinfo"><span class="ruTitle">'+safe(t.title)+'</span><span lang="zh-Hans">'+safe(t.form)+'</span>'+preview+'</div>'+icon('right','chev')+'</a>'+bookmark(t)+'</div>';
 }).join('');
}
document.addEventListener('shifu:resume',()=>{
 for(const t of topics){
  t.saved=get(pref+'saved.'+t.id)==='1';t.done=get(pref+'done.'+t.id)==='1';
 }
 last=byId.get(get(pref+'last'));progress();renderRows();
});
function reset(){
 query.value='';section.value='0';status.value='all';renderRows();
}
const mobileLabels=courseLevel!=='1'?sections:['Все разделы','Первые фразы','Вещи и люди','Вопросы','Числа и покупки','Место и время','Просьбы и планы','Время действий','Связь действий'];
sections.forEach((s,i)=>section.add(new Option(mobileLabels[i],String(i))));
query.oninput=section.onchange=status.onchange=renderRows;
$('#clear').onclick=()=>{query.value='';renderRows();query.focus()};
$('#chapters').onclick=e=>{const el=e.target.closest('[data-sec]');if(el)selectChapter(+el.dataset.sec)};
$('#summary').onclick=e=>{if(e.target.closest('#reset'))reset()};
function renderNearby(t){
 $('#nearby div').innerHTML=topics.filter(x=>x.section===t.section).map(x=>
  '<a class="near" href="#'+x.id+'"'+(x===t?' aria-current="page"':'')+'><span>'+pad(x.order)+'</span>'+safe(x.title)+(x.done?icon('tick'):'')+'</a>').join('');
}
function visibility(el,preserve=false){
 all('.py',el).forEach(p=>p.hidden=!showPy);
 $('[data-toggle="py"]',el).setAttribute('aria-pressed',String(showPy));
 if(preserve)return;
 all('.ru',el).forEach(p=>p.hidden=!showRu);
 all('.reveal',el).forEach(p=>{p.hidden=showRu;p.textContent='Показать перевод'});

 $('[data-toggle="ru"]',el).setAttribute('aria-pressed',String(showRu));
}
function completion(t){
 const next=topics[t.order];
 $('.complete',t.el).innerHTML='<button class="minor finish" aria-pressed="'+t.done+'">'+icon('tick')+(t.done?'Изучено · отменить':'Отметить изученной')+'</button>'+
 '<a class="action" href="#'+(next?next.id:'topics')+'">'+(next?'Следующая тема':'К списку тем')+icon('arrow')+'</a>';
}
function display(t){
 const el=t.el;el.hidden=false;
 last=t;put(pref+'last',t.id);progress();renderNearby(t);
 const prev=topics[t.order-2],next=topics[t.order];
 $('#return').href='#'+tab;
 $('#return').innerHTML=icon('back')+(tab==='topics'?'К темам':titles[tab]);
 $('#pager').innerHTML=(prev?'<a href="#'+prev.id+'" aria-label="Назад · '+safe(prev.title)+'">'+icon('left')+'<span>Назад</span></a>':'')+pad(t.order)+' / '+topics.length+(next?'<a href="#'+next.id+'" aria-label="Далее · '+safe(next.title)+'"><span>Далее</span>'+icon('right')+'</a>':'');
 $('.readicons',el).innerHTML='<button class="tool write" title="Открыть конспект" aria-label="Открыть конспект">'+icon('pen')+'</button>'+bookmark(t);
 visibility(el);completion(t);
 const notes=$('.notes',el),box=$('textarea',el),msg=$('small',notes);
 notes.open=tab==='notes';box.value=t.note;
 msg.textContent=t.note?'Запись открыта в этом браузере.':'';
 box.oninput=()=>{
  t.note=box.value;
  const saved=put(noteKey(t.id),t.note);
  msg.textContent=saved?(t.note?'Сохранено в этом браузере.':'Конспект очищен.'):'Скопируй запись до закрытия вкладки.';
 };
 $('.add',el).onclick=()=>{
  if(!box.value.includes(t.lesson)){box.value+=(box.value?'\n\n':'')+t.lesson;box.oninput()}
  else msg.textContent='Разбор уже добавлен.';
  box.focus();
 };
}
function focusNotes(t,edit){
 const notes=$('.notes',t.el);notes.open=true;
 notes.scrollIntoView({block:'start'});if(edit)$('textarea',notes).focus({preventScroll:true});
}
const groupRows=all('#program tbody tr');
function filterMap(){
 let total=0;
 const q=norm($('#findrow').value);
 groupRows.forEach((r,i)=>{
  r.hidden=/^\d{1,3}$/.test(q)?i+1!==Number(q):!norm(r.textContent).includes(q);
  if(!r.hidden)total++;
 });
 $('#mapcount').textContent=total?'Строки программы · '+total+' из '+groupRows.length:'Ничего не найдено. Попробуй другую конструкцию.';
}
$('#findrow').oninput=filterMap;
let source=null;
$('.sourceback').onclick=()=>history.back();
function route(){
 const version=++routeId;currentHash=location.hash;
 const id=location.hash.slice(1),t=byId.get(id),book=refs.has(id);
 const from=tab,wasReading=!!active;
 if(book&&active)source={id:active.id,y:window.scrollY,tab};
 const resumeSource=t&&source?.id===t.id&&from==='program';
 if(resumeSource)tab=source.tab;
 if(!book&&!resumeSource)source=null;
 const exit=$('.sourceback');
 exit.hidden=!(book&&source);
 if(!exit.hidden)exit.innerHTML=icon('back')+'К разбору · '+pad(byId.get(source.id).order);

 if(t&&!resumeSource&&history.state?.origin&&Object.hasOwn(titles,history.state.origin))tab=history.state.origin;
 if(!active&&from===tab&&!resumeSource){lists[tab].y=window.scrollY;lists[tab].focus=t?.id||null}
 if(active)active.el.hidden=true;
 active=t||null;
 if(!t)tab=book?'program':Object.hasOwn(titles,id)?id:'topics';
 const prog=!t&&tab==='program';
 $('#catalog').hidden=!!t||prog;$('#reading').hidden=!t;$('#program').hidden=!prog;
 all('#tabs a').forEach(a=>{if(a.hash==='#'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(t?t.title:tab==='topics'?'Грамматика':titles[tab])+' · HSK '+courseLevel+' · Shifu AI';
 if(t)display(t);
 else if(prog){filterMap();if(book)$('#books').open=true}
 else{
  $('#hero').hidden=tab!=='topics';
  $('#collection').hidden=tab==='topics';$('#collection').textContent=titles[tab];
  const f=lists[tab];query.value=f.q;section.value=String(f.sec);status.value=f.status;
  renderRows();progress();
 }
 const h=t?$('h1',t.el):prog?$('#program h1'):tab==='topics'?$('#hero h1'):$('#collection');
 h.focus({preventScroll:true});
 requestAnimationFrame(()=>{
  if(version!==routeId)return;
  if(book){document.getElementById(id).scrollIntoView({block:'center'});return}
  if(resumeSource){
   const orig=$('details',t.el);orig.open=true;window.scrollTo(0,source.y);
   $('summary',orig).focus({preventScroll:true});return;
  }
  if(t&&tab==='notes'&&!wasReading){focusNotes(t,false);return}
  const back=!t&&wasReading&&tab===from;
  window.scrollTo(0,back?lists[tab].y:0);
  if(back&&lists[tab].focus){
   const link=all(prog?'#program tbody a':'.rowlink').find(a=>a.hash==='#'+lists[tab].focus);
   if(link)link.focus({preventScroll:true});
  }
 });
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 const link=e.target.closest('a[href^="#"]');
 if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
  if(link.hash==='#main'){e.preventDefault();$('#main').focus();return}
  if(link.hash!==location.hash){
   try{
    history.pushState({origin:tab},'',link.hash);
   }catch{return}
   e.preventDefault();route();return;
  }
  e.preventDefault();
  if(refs.has(link.hash.slice(1)))route();
  else window.scrollTo(0,0);
 }
 if(!button)return;
 if(button.id==='progress'){
  if(active||tab!=='topics'){
   lists.topics={...state(),status:'done'};
   $('#tabs a').click();requestAnimationFrame(()=>$('#directory').scrollIntoView());
  }else{query.value='';section.value='0';status.value=status.value==='done'?'all':'done';renderRows();$('#directory').scrollIntoView()}
  return;
 }
 if(button.matches('.save')){
  const t=byId.get(button.dataset.id);t.saved=!t.saved;
  put(pref+'saved.'+t.id,t.saved?'1':'');
  const at=all('.row .save').indexOf(button);
  if(active){button.outerHTML=bookmark(t);$('.save',t.el).focus({preventScroll:true})}
  else{renderRows();const items=all('.row .save');items[Math.min(at,items.length-1)]?.focus({preventScroll:true})}
  toast(t.saved?'Добавлено в закладки':'Убрано из закладок');return;
 }
 if(!active)return;
 const t=active,el=t.el;
 if(button.matches('.finish')){
  t.done=!t.done;put(pref+'done.'+t.id,t.done?'1':'');completion(t);progress();renderNearby(t);
  $('.finish',el).focus({preventScroll:true});toast(t.done?'Тема отмечена как изученная':'Отметка снята');
 }
 if(button.matches('.write'))focusNotes(t,true);
 if(button.dataset.toggle){
  const isPy=button.dataset.toggle==='py';
  if(isPy)showPy=!showPy;else showRu=!showRu;
  put(pref+button.dataset.toggle,(isPy?showPy:showRu)?'':'off');
  visibility(el,isPy);
 }
 if(button.matches('.reveal')){
  const ru=button.previousElementSibling;ru.hidden=!ru.hidden;
  button.textContent=ru.hidden?'Показать перевод':'Скрыть перевод';
 }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
let currentHash=location.hash;
const onHistory=()=>{if(currentHash!==location.hash){currentHash=location.hash;route()}};
window.addEventListener('hashchange',onHistory);
window.addEventListener('popstate',onHistory);
window.addEventListener('pageshow',e=>{if(e.persisted)route()});
route();
})();

 }
 scope.addEventListener('click',e=>{
  const a=e.target.closest('#rows a.rowlink,#start a,#program td a');
  if(!a||!simpleClick(e)||a.closest('#rows')&&scope.querySelector('#tabs [href="#notes"][aria-current]'))return;
  const t=links.get(a.hash.slice(1));
  if(t){enterArticle(e,t,a,shell);if(e.defaultPrevented)e.stopImmediatePropagation()}
 },true);
 startReader(scope,route,history,viewport,storage,raf);
}
const courseLevelSelect=$('g-course-level');
for(const id of levels.slice(1).filter(id=>course.markup[id]))courseLevelSelect.add(new Option(label(id),id));
courseLevelSelect.value=course.markup[level]?level:'1';
courseLevelSelect.parentElement.hidden=false;
$('g-start').onclick=()=>openCourse(courseLevelSelect.value);

// The catalog and all readers use the same lesson data. Student notes are populated separately.
function fillArticles(scope,lvl){
 const lessons=course.lessons.filter(t=>t.level===lvl);
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function example([cn,py,ru]){
  const phrase=esc(cn).replace(/\*([^*]+)\*/g,'<mark>$1</mark>');
  return `<div class="ex"><p lang="zh-Hans">${phrase}</p><p class="py" lang="zh-Latn">${esc(py)}</p><p class="ru">${esc(ru)}</p><button class="reveal" hidden>Показать перевод</button></div>`;
 }
 scope.getElementById('lessons').innerHTML=lessons.map(t=>`
 <article hidden id="${esc(t.id)}" data-order="${t.order}" data-section="${esc(t.block)}">
 <div class="readmeta"><span>${esc(t.block)} · Тема ${String(t.order).padStart(2,'0')} из ${lessons.length}</span><div class="readicons"></div></div>
 <h1 tabindex="-1">${esc(t.title)}</h1><p class="form" lang="zh-Hans">${esc(t.form)}</p>
 <p class="scheme">${esc(t.scheme)}</p><p>${esc(t.rule)}</p>
 <div class="exampletools"><h2>Примеры</h2><div><button data-toggle="py" aria-pressed="true">Пиньинь</button><button data-toggle="ru" aria-pressed="true">Перевод</button></div></div>
 <div class="examples">${t.examples.map(example).join('')}</div>
 <h3>Разбор примера</h3><p class="breakdown">${esc(t.breakdown)}</p>
 <h3>Сравните</h3><p>${esc(t.note)}</p><p class="nuance">${esc(t.nuance)}</p>
 <div class="fix"><h3>Как выбрать вариант</h3><p>${esc(t.error)}</p>
 <div class="pair"><span>В этой ситуации не подходит</span><b lang="zh-Hans">${esc(t.wrong)}</b></div>
 <div class="pair"><span>Подходит</span><b lang="zh-Hans">${esc(t.right)}</b></div></div>
 ${sourceLink(t.id)?.outerHTML||''}
 <details class="notes"><summary>Личный конспект</summary>
 <button class="add" type="button">Добавить разбор в конспект</button>
 <textarea class="ym-disable-keys" rows="7" aria-label="Конспект по теме ${t.order}" placeholder="Запиши своё правило или пример…"></textarea><small role="status"></small></details>
 <div class="complete"></div></article>`).join('');
}

 show(mode);$('g-switch').hidden=false;initArticle();
 /* portable-cleanup */
})();
