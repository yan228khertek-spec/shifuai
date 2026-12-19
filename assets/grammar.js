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
   fields[1].value=d.scheme?[d.scheme,d.rule,d.note,d.error,'Верно для этого примера — '+d.right,label(d.level)+' · PDF, '+d.locations].join('\n'):d.rule||d.name+'\n'+d.raw;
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
  mode=next;
  if(notes){if(!draft())setNoteLevel(level);return}
  if(next!==lastBookMode||!active)refresh();
  else if(previous===next&&innerWidth<=780)layout.dataset.reading='false';
  lastBookMode=next;
 }
 function externalLink(url,title){
  const a=node('a',title,'g-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
 }
 function sourceList(d){
  const sections=node('details','','g-books');
  sections.append(node('summary','Источники правила'));
  const refs=sources.topics[d.id];
  for(const key of new Set(refs.map(r=>r.book))){
   const book=sources.books[key];
   sections.append(node('p',book.citation,'g-biblio'));
   for(const r of refs.filter(item=>item.book===key)){
    const item=node('div','','g-locator');
    item.append(node('strong',r.topic),node('p',r.location));
    if(book.url&&!r.pdfPage)item.append(externalLink(book.url,'Открыть источник ↗'));
    if(r.pdfPage)item.append(externalLink(book.url+'open/download?type=pdf#page='+r.pdfPage,'Открыть учебник на английском (PDF)'));
    sections.append(item);
   }
  }
  return sections;
 }
 const reading=$('g-reading');
 for(const book of sources.reading){
  reading.append(node('p',book.citation),externalLink(book.url,'Об издании на сайте ВКН'));
 }
 function select(d,b,user){
  if(active)active.removeAttribute('aria-current');
  active=b;b.setAttribute('aria-current','true');layout.dataset.reading=String(user);
  reader.hidden=false;reader.replaceChildren();
  reader.append(button('← К списку',()=>{layout.dataset.reading='false';b.focus()},'g-link g-back'),
    node('p',label(d.level)+' · '+d.path,'g-meta'),node('h2',d.title||d.name));
  if(d.title){
   if(d.scheme)reader.append(node('p',d.scheme,'g-scheme'));
   reader.append(node('p',d.rule,'g-rule'));
   for(const [i,[text,phonetic,meaning]] of samples(d).entries()){
    const box=node('div','','g-example'),phrase=zh('','g-zh');
    text.split('*').forEach((v,i)=>phrase.append(i%2?node('mark',v):v));
    const translation=node('p',meaning,'g-ru');
    translation.id='g-translation-'+i;
    const toggle=button('Скрыть перевод',()=>{
     translation.hidden=!translation.hidden;
     toggle.textContent=translation.hidden?'Показать перевод':'Скрыть перевод';
     toggle.setAttribute('aria-expanded',String(!translation.hidden));
    });
    toggle.setAttribute('aria-controls',translation.id);toggle.setAttribute('aria-expanded','true');
    const py=node('p',phonetic,'g-py');py.lang='zh-Latn';
    box.append(phrase,py,translation,toggle);
    reader.append(box);
   }
   if(d.scheme)reader.append(node('h3','Сравните','g-subhead'));
   reader.append(node('p',d.note));
   if(d.error){
    const fix=node('div','','g-fix');
    fix.append(node('h3','Типичная ошибка','g-subhead'),node('p',d.error));
    for(const [label,value] of [['Здесь не подходит',d.wrong],['Подходит',d.right]]){
     const line=node('p','','g-pair'),part=node('span',value);part.lang='zh';
     line.append(node('strong',label),part);fix.append(line);
    }
    reader.append(fix);
   }
  }else reader.append(zh(d.raw,'g-zh'));
  const ref=node('div','','g-cite');
  ref.append(node('span',d.locations?label(d.level)+' · '+d.locations:d.row?label(d.level)+' · строка '+d.row+' по порядку':'Программа HSK 3.0'),node('span','PDF, стр. '+d.page+' · печ. стр. '+(d.page-3)));
  reader.append(ref,zh(d.zh,'g-meta'));
  if(d.title)reader.append(zh(d.raw,'g-raw'));
  if(d.id)reader.append(sourceList(d));
  if(d.id)reader.append(button('Открыть в курсе '+label(d.level)+' →',()=>openCourse(d.level,d.id)));
  if(d.links){
   reader.append(node('h3','Разборы по этой строке','g-subhead'));
   for(const id of d.links)reader.append(button(links.get(id).title,()=>select(links.get(id),b,true),'g-link g-related'));
  }
  reader.append(button('Перенести в конспект',()=>transfer(d),'btn'));
  if(d.scheme)reader.append(button('← К списку',()=>{layout.dataset.reading='false';b.focus()},'g-link g-back g-end'));
  if(user&&innerWidth<=780){reader.focus({preventScroll:true});reader.scrollIntoView({block:'start'})}
 }
 function refresh(){
    const ready=!!course.markup[level];
  courseLevelSelect.parentElement.hidden=!!level&&!ready;
  if(ready)courseLevelSelect.value=level;
  reading.hidden=level!==''&&level!=='1';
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
   const b=button('',()=>select(d,b,true),'g-pick');
   const formula=d.form||d.raw,pattern=node('span',formula.length>64?formula.slice(0,63)+'…':formula);pattern.lang='zh';
   b.append(node('small',label(d.level)+' · '+d.cat),node('strong',d.title||d.name),pattern);
   fragment.append(b);
  }
  list.replaceChildren(fragment);list.scrollTop=0;active=null;reader.hidden=true;layout.dataset.reading='false';
  if(view.length)select(view[0],list.firstElementChild,false);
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
 const corpus=norm(all('h1,.form,.scheme,.scheme+p,.ex p,h3,h3+p,.pair',el).map(e=>e.textContent).join(' '));
 const lesson=all('h1,.form,.scheme,.scheme+p,.ex p,h3,h3+p,.pair',el).map(e=>e.matches('.pair')?[...e.children].map(x=>x.textContent).join(' · '):e.textContent).join('\n');
 return {id,el,title,form,order,corpus,lesson,section:sections.indexOf(name),note:get(noteKey(id)),saved:get(pref+'saved.'+id)==='1',done:get(pref+'done.'+id)==='1'};
});
const byId=new Map(topics.map(t=>[t.id,t])),refs=new Set(['books',...all('#books li[id]').map(e=>e.id)]);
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
 const rows=data.filter(r=>r.level===lvl);
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const bookLabels={program:'Программа HSK 3.0',k1:'Кондрашевский и др.',zh2010:'Задоенко и Хуан Шуин',zhou1:'Zhou I',zhou2:'Zhou II',che:'Che и Bodomo',xia:'Xia',yip:'Yip и Rimmington',bkrs:'БКРС'};
 function example([cn,py,ru]){
  const phrase=esc(cn).replace(/\*([^*]+)\*/g,'<mark>$1</mark>');
  return `<div class="ex"><p lang="zh-Hans">${phrase}</p><p class="py" lang="zh-Latn">${esc(py)}</p><p class="ru">${esc(ru)}</p><button class="reveal" hidden>Показать перевод</button></div>`;
 }
 function rowRef(n){
  const r=rows[n-1];
  return `<li>№ ${n} · с. ${r.page} PDF · <span lang="zh-Hans">${esc(r.zh)}${r.zh.endsWith(r.raw)?'':' · '+esc(r.raw)}</span></li>`;
 }
 function reference(r){
  return `<li><a href="#${esc(r.book)}">${esc(bookLabels[r.book])}</a> · ${esc(r.location)}<br><small>${esc(r.topic)}</small></li>`;
 }
 scope.getElementById('lessons').innerHTML=lessons.map(t=>`
 <article hidden id="${esc(t.id)}" data-order="${t.order}" data-section="${esc(t.block)}">
 <div class="readmeta"><span>${esc(t.block)} · Тема ${String(t.order).padStart(2,'0')} из ${lessons.length}</span><div class="readicons"></div></div>
 <h1 tabindex="-1">${esc(t.title)}</h1><p class="form" lang="zh-Hans">${esc(t.form)}</p>
 <p class="scheme">${esc(t.scheme)}</p><p>${esc(t.rule)}</p>
 <div class="exampletools"><h2>Примеры</h2><div><button data-toggle="py" aria-pressed="true">Пиньинь</button><button data-toggle="ru" aria-pressed="true">Перевод</button></div></div>
 <div class="examples">${t.examples.map(example).join('')}</div>
 <h3>Сравните</h3><p>${esc(t.note)}</p>
 <div class="fix"><h3>Типичная ошибка</h3><p>${esc(t.error)}</p>
 <div class="pair"><span>В этой ситуации не подходит</span><b lang="zh-Hans">${esc(t.wrong)}</b></div>
 <div class="pair"><span>Подходит</span><b lang="zh-Hans">${esc(t.right)}</b></div></div>
 <details><summary>Источники и строки программы</summary><ul>${sources.topics[t.id].map(reference).join('')}</ul>
 <h3>Программа ${label(lvl)}</h3><ul>${t.rows.map(rowRef).join('')}</ul></details>
 <details class="notes"><summary>Личный конспект</summary>
 <button class="add" type="button">Добавить разбор в конспект</button>
 <textarea class="ym-disable-keys" rows="7" aria-label="Конспект по теме ${t.order}" placeholder="Запиши своё правило или пример…"></textarea><small role="status"></small></details>
 <div class="complete"></div></article>`).join('');
}

 show(mode);$('g-switch').hidden=false;
})();
