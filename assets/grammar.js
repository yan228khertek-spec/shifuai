'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const data=JSON.parse($('grammar-data').textContent);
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
 const search=data.map(d=>Object.values(d).map(v=>normalize(String(v))).join('|'));
 let level=levels.includes(params.get('level'))?params.get('level'):'';
 let mode=params.get('view')==='notes'?'notes':'topics',active=null,lastBookMode='topics';
 const fields=['title','rule','example'].map(k=>form.elements.namedItem(k));
 const draft=()=>fields.some(f=>f.value.length);
 function setNoteLevel(l){
  if(l&&l!==noteLevel.value){noteLevel.value=l;noteLevel.dispatchEvent(new Event('change',{bubbles:true}))}
 }
 function transfer(d){
  // Changing sections must not overwrite a student's unfinished text or its level.
  const status=$('g-status');
  if(draft()){
   status.textContent='В форме есть черновик. Сохраните его или очистите поля, затем вернитесь к теме.';
  }else{
   setNoteLevel(d.level);
   const title=d.form?d.form+' · '+d.title:d.raw.length<=72?d.raw:d.name;
   fields[0].value=title;
   fields[1].value=d.rule||d.name+'\n'+d.raw;
   fields[2].value=d.title?[d.example.replaceAll('*',''),d.py,d.ru].join('\n'):'';
   status.textContent=d.title?'Правило и пример перенесены в форму. Проверьте текст перед сохранением.':'Добавьте свой пример и перевод перед сохранением.';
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
 function select(d,b,user){
  if(active)active.removeAttribute('aria-current');
  active=b;b.setAttribute('aria-current','true');layout.dataset.reading=String(user);
  reader.hidden=false;reader.replaceChildren();
  reader.append(button('← К списку',()=>{layout.dataset.reading='false';b.focus()},'g-link g-back'),
    node('p',label(d.level)+' · '+d.path,'g-meta'),node('h2',d.title||d.name));
  if(d.title){
   const box=node('div','','g-example'),phrase=zh('','g-zh');
   d.example.split('*').forEach((v,i)=>phrase.append(i%2?node('mark',v):v));
   const translation=node('p',d.ru,'g-ru');
   translation.id='g-translation';
   const toggle=button('Скрыть перевод',()=>{
    translation.hidden=!translation.hidden;
    toggle.textContent=translation.hidden?'Показать перевод':'Скрыть перевод';
    toggle.setAttribute('aria-expanded',String(!translation.hidden));
   });
   toggle.setAttribute('aria-controls',translation.id);toggle.setAttribute('aria-expanded','true');
   const py=node('p',d.py,'g-py');py.lang='zh-Latn';
   box.append(phrase,py,translation,toggle);
   reader.append(node('p',d.rule,'g-rule'),box,node('p',d.note));
  }else reader.append(zh(d.raw,'g-zh'));
  const ref=node('div','','g-cite');
  ref.append(node('span','Программа HSK 3.0'),node('span','PDF, стр. '+d.page+' · печ. стр. '+(d.page-3)));
  reader.append(ref,zh(d.zh,'g-meta'));
  if(d.title)reader.append(zh(d.raw,'g-raw'));
  reader.append(button('Перенести в конспект',()=>transfer(d),'btn'));
  if(user&&innerWidth<=780){reader.focus({preventScroll:true});reader.scrollIntoView({block:'start'})}
 }
 function refresh(){
  const query=normalize(q.value);
  const fits=d=>(mode==='all'||d.title)&&(!level||d.level===level);
  const available=new Set(data.filter(fits).map(d=>d.cat));
  for(const opt of cat.options)opt.disabled=!!opt.value&&!available.has(opt.value);
  if(!available.has(cat.value))cat.value='';
  const group=cat.value;
  const view=data.filter((d,i)=>fits(d)&&(!group||group===d.cat)&&search[i].includes(query));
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
 show(mode);$('g-switch').hidden=false;
})();
