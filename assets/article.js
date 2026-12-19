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
(()=>{
 const el=document.getElementById('ga');
 const store={
  getItem:key=>JSON.parse(localStorage.getItem('shifu-study-v2.reader.'+key)||'null'),
  setItem:(key,value)=>localStorage.setItem('shifu-study-v2.reader.'+key,JSON.stringify(value))
 };
 bindArticle(el,store);
})();
