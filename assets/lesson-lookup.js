'use strict';
(()=>{
 const $=s=>document.querySelector(s);
 const data=$('#lesson-data');
 if(!data)return;
 const {pages,words,segments}=JSON.parse(data.textContent);
 const controller=new AbortController(),signal=controller.signal;
 const dictionary=pages||location.protocol==='file:'?'https://shifuai.ru/dictionary.html':$('#lookup-full').getAttribute('href');
 const page=pages?$('#lesson-page'):$('.lesson'), panel=$('#translation'), context=$('.lookup-sentence');
 let active=null, line=[], frame=0, level;
 const sources=new WeakMap();
 function close(restore=false){
   if(!active)return;
   const old=active;
   active=null;
   old.setAttribute('aria-expanded','false');
   panel.hidden=true;
   if(restore && old.isConnected)old.focus({preventScroll:true});
 }
 function position(){
   if(!active)return;
   const box=active.getBoundingClientRect();
   if((box.bottom<0||box.top>innerHeight)&&!panel.contains(document.activeElement)){close();return}
   if(innerWidth<=660){
     panel.style.left=panel.style.top='';
     return;
   }
   const gap=9, pad=12, h=panel.offsetHeight, w=panel.offsetWidth;
   const above=box.top-gap-h, below=box.bottom+gap;
   const top=below+h<=innerHeight-pad || above<pad && innerHeight-box.bottom>=box.top ? below : above;
   panel.style.left=Math.max(pad,Math.min(box.left+box.width/2-w/2,innerWidth-pad-w))+'px';
   panel.style.top=Math.max(pad,Math.min(top,innerHeight-h-pad))+'px';
 }
 function reposition(){
   if(!active||frame)return;
   frame=requestAnimationFrame(()=>{frame=0;position()});
 }
 function button(word){
   const b=document.createElement('button');
   b.type='button';b.className='lookup-word';b.textContent=word;b.lang='zh';
   return b;
 }
 function makeInteractive(host,parts){
   const text=host.textContent;
   const buttons=parts.map(button);
   for(const b of buttons){
     b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',panel.id);
     b.setAttribute('aria-expanded','false');
     sources.set(b,buttons);
   }
   const rest=text.slice(parts.join('').length);
   if(!text.startsWith(parts.join(''))||/[\u3400-\u9fff]/u.test(rest))throw Error('Sentence changed: '+text);
   host.replaceChildren(...buttons,rest);
 }
 function open(b,keyboard){
   if(active===b){close(true);return}
   if(active)active.setAttribute('aria-expanded','false');
   active=b;line=sources.get(b);active.setAttribute('aria-expanded','true');
   const word=b.textContent, entry=words[word];
   const sense=entry.sentenceEnd && b===line[line.length-1] ? entry.sentenceEnd : entry;
   $('#lookup-name').textContent=word;
   $('#lookup-level').textContent='HSK '+entry.hsk;
   $('#lookup-py').textContent=entry.py;
   $('#lookup-gloss').textContent=sense.meaning;
   $('#lookup-note').textContent=sense.note;
   $('#lookup-full').href=dictionary+'#'+encodeURIComponent(word);
   $('#lookup-full').setAttribute('aria-label','Полная статья «'+word+'» в новой вкладке');
   context.replaceChildren();
   context.hidden=line.length<2;
   if(!context.hidden)line.forEach((source,index)=>{
     const other=button(source.textContent);
     other.dataset.index=String(index);
     if(source===b)other.setAttribute('aria-current','true');
     context.append(other);
   });
   panel.hidden=false;panel.scrollTop=0;position();
   if(innerWidth<=660){
     const r=b.getBoundingClientRect(),top=panel.getBoundingClientRect().top;
     if(r.bottom>top-10||r.top<0)b.scrollIntoView({block:'start',behavior:'instant'});
   }
   if(keyboard)$('.lookup-close').focus({preventScroll:true});
 }
 function render(){
   const id=location.hash.startsWith('#hsk-')?location.hash.slice(5):'1';
   const next=Object.hasOwn(pages,id)?id:'1';
   if(next===level)return;
   close();level=next;
   const lesson=pages[level];
   document.querySelectorAll('.chips a').forEach(a=>{
     if(a.hash==='#hsk-'+level)a.setAttribute('aria-current','page');
     else a.removeAttribute('aria-current');
   });
   // Static markup compiled from the checked-in lessons, never a query or URL value.
   page.innerHTML=lesson.html;
   document.title=lesson.title+' · Shifu AI';
   enhance(lesson.segments);
 }
 function enhance(segments){
   for(const dt of page.querySelectorAll('.vocab dt'))makeInteractive(dt,[dt.textContent]);
   const sentences=page.querySelectorAll('.sentences p[lang="zh"],.practice details>p[lang="zh"]');
   sentences.forEach((p,i)=>makeInteractive(p,segments[i]));
   for(const span of page.querySelectorAll('.practice details span[lang="zh"]')){
     const text=span.textContent;
     const split=[...segments.flat(),...page.querySelectorAll('.vocab dt')].map(x=>x.textContent||x);
     const tokens=[];
     let rest=text;
     while(rest){
       const match=split.filter(x=>rest.startsWith(x)).sort((a,b)=>b.length-a.length)[0];
       if(!match)break;
       tokens.push(match);rest=rest.slice(match.length);
     }
     if(!rest)makeInteractive(span,tokens);
   }
   page.querySelector('details').addEventListener('toggle',e=>{
     if(!e.target.open&&active&&e.target.contains(active))close();
   },{signal});
   if(!pages){
     const tip=document.createElement('p');
     tip.className='lookup-tip';
     tip.textContent='Нажмите на подчёркнутое слово, чтобы увидеть пиньинь и перевод по БКРС.';
     page.querySelector('.vocab').before(tip);
   }
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('.lookup-word');
   if(b&&sources.has(b)){open(b,e.detail===0);return}
   if(b&&context.contains(b)){
     const target=line[Number(b.dataset.index)];
     if(target && target!==active){
       open(target,false);
       context.querySelector('[aria-current]').focus({preventScroll:true});
     }
     return;
   }
   if(e.target.closest('.lookup-close'))close(true);
   else if(!panel.contains(e.target))close();
 },{signal});
 document.addEventListener('focusin',e=>{
   if(active&&e.target!==active&&!panel.contains(e.target))close();
 },{signal});
 document.addEventListener('keydown',e=>{
   if(!active)return;
   if(e.key==='Escape'){e.preventDefault();close(true);return}
   if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&line.length>1){
     e.preventDefault();
     const delta=e.key==='ArrowRight'?1:-1;
     open(line[(line.indexOf(active)+delta+line.length)%line.length],true);
   }
   if(e.key==='Tab'&&panel.contains(e.target)){
     if((e.shiftKey&&e.target===$('.lookup-close'))||(!e.shiftKey&&e.target===$('#lookup-full'))){
       e.preventDefault();close(true);
     }
   }
 },{signal});
 addEventListener('resize',reposition,{signal});
 addEventListener('scroll',reposition,{passive:true,signal});
 document.addEventListener('shifu:leave-lesson',()=>{
   controller.abort();
   if(frame)cancelAnimationFrame(frame);
 },{once:true});
 if(pages){
   addEventListener('hashchange',()=>{if(location.hash!=='#content')render()},{signal});
   render();
 }else enhance(segments);
})();
