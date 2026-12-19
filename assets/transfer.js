'use strict';
(()=>{
 const summary=document.querySelector('#summary');
 if(!summary)return;
 const panel=document.createElement('section');
 panel.className='app-transfer ym-hide-content';
 panel.innerHTML=`<h2>Перенос прогресса</h2>
 <p>Сохраните файл в браузере, затем откройте его в разделе «Мой прогресс» в приложении. В файл попадут конспекты, закладки и отметки всех уровней HSK, карточки и задания. История поиска останется в браузере.</p>
 <div class="app-tools"><button type="button" id="save-study">Сохранить файл</button><button type="button" id="load-study">Загрузить файл</button></div>
 <input class="ym-disable-keys" type="file" hidden accept=".json,application/json" aria-label="Файл прогресса Shifu AI">
 <p role="status"></p>`;
 summary.parentNode.append(panel);
 const status=panel.querySelector('[role=status]'),file=panel.querySelector('input');
 const save=panel.querySelector('#save-study'),load=panel.querySelector('#load-study');
 if(location.protocol==='file:'||document.documentElement.hasAttribute('data-app-demo')){
  status.textContent='В макете перенос отключён. Используйте страницу «Мой прогресс» на сайте.';
  save.disabled=load.disabled=true;return;
 }
 const prefix='shifu-study-v2.',readers=['1','2','3','4','5','6','7-9'].map(l=>'reader.shifu-hsk'+l+'-reader.v1.');
 const maxFile=16*1024*1024;
 const format='shifu-study-v2.backup.1';
 const text=v=>typeof v==='string',object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const topic=v=>text(v)&&/^[a-z0-9-]{1,100}$/i.test(v);
 const row=r=>object(r)&&text(r.id)&&r.id.length>0&&text(r.level)&&/^(?:[1-6]|7-9)$/.test(r.level);
 const checks=new Map([
  ['notes',v=>Array.isArray(v)&&v.every(r=>row(r)&&text(r.title)&&text(r.rule)&&text(r.example))],
  ['cards',v=>Array.isArray(v)&&v.every(r=>row(r)&&text(r.han)&&text(r.ru)&&(r.known===undefined||typeof r.known==='boolean'))],
  ['week',v=>Array.isArray(v)&&v.every(i=>text(i)&&/^[0-6]$/.test(i))],
  ['exam',v=>Array.isArray(v)&&v.every(i=>text(i)&&/^[0-4]$/.test(i))],
  ['weekCompleted',v=>typeof v==='boolean']
 ]);
 function allowed(k){
  if(checks.has(k))return checks.get(k);
  const reader=readers.find(prefix=>k.startsWith(prefix));
  if(!reader)return null;
  const part=k.slice(reader.length);
  if(part==='last')return v=>v===''||topic(v);
  if(part==='py'||part==='ru')return v=>v===''||v==='off';
  if(/^(saved|done)\.[a-z0-9-]{1,100}$/i.test(part))return v=>v===''||v==='1';
  return null;
 }
 function snapshot(){
  const data=Object.create(null);
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(!key?.startsWith(prefix))continue;
   const k=key.slice(prefix.length),check=allowed(k);
   if(!check)continue;
   const value=JSON.parse(localStorage.getItem(key));
   if(!check(value))throw Error('storage');
   if(Array.isArray(value)?value.length:value)data[k]=value;
  }
  return data;
 }
 save.onclick=()=>{
  try{
   const data=snapshot();
   if(!Object.keys(data).length){status.textContent='Здесь ещё нет сохранённых записей.';return}
   const blob=new Blob([JSON.stringify({format,data})],{type:'application/json'});
   if(blob.size>maxFile){status.textContent='Размер копии превышает 16 МБ.';return}
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download='Shifu-'+new Date().toISOString().slice(0,10)+'.json';
   panel.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   status.textContent='Сохраните файл на устройстве. Он содержит личные записи. Не отправляйте его другим людям.';
  }catch{status.textContent='Не удалось создать копию. Проверьте доступ к хранилищу браузера.'}
 };
 load.onclick=()=>file.click();
 function merge(data){
  const current=snapshot(),changes=[],written=[];
  let skipped=0;
  for(const [k,v] of Object.entries(data)){
   let next=v;const old=current[k];
   if(Array.isArray(v)){
    next=[...(old||[])];
    const id=x=>object(x)?x.id:x;
    const seen=new Map(next.map(x=>[id(x),x]));
    for(const item of v){
     if(seen.has(id(item))){
      if(JSON.stringify(item)!==JSON.stringify(seen.get(id(item))))skipped++;
     }else{seen.set(id(item),item);next.push(item)}
    }
    if(next.length===(old||[]).length)continue;
   }else if(old!==undefined||!v)continue;
   changes.push([prefix+k,JSON.stringify(next),localStorage.getItem(prefix+k)]);
  }
  const conflicts=skipped?' Совпадений с разным содержимым — '+skipped+'. Оставлены местные версии.':'';
  if(!changes.length){status.textContent='Нет новых записей.'+conflicts;return}
  if(!window.confirm('Добавить данные из файла Shifu AI? Текущие записи останутся на месте.'+conflicts)){status.textContent='Перенос отменён.';return}
  try{
   for(const change of changes){
    const [key,value,original]=change;
    if(localStorage.getItem(key)!==original)throw Error('changed');
    localStorage.setItem(key,value);written.push(change);
   }
  }catch{
   let reverted=true;
   for(const [key,value,original] of written.reverse()){
    try{
     if(localStorage.getItem(key)!==value){reverted=false;continue}
     if(original===null)localStorage.removeItem(key);else localStorage.setItem(key,original);
    }catch{reverted=false}
   }
   status.textContent=reverted?'Перенос отменён. Проверьте свободное место и повторите попытку.':'Часть записей могла сохраниться. Проверьте прогресс перед повторной попыткой.';
   return;
  }
  window.dispatchEvent(new StorageEvent('storage',{key:null}));
  status.textContent='Прогресс добавлен.'+conflicts;
 }
 file.onchange=async()=>{
  const source=file.files[0];if(!source)return;
  file.value='';load.disabled=true;
  try{
   if(source.size>maxFile)throw Error('size');
   const input=JSON.parse(await source.text());
   if(!object(input)||input.format!==format||!object(input.data)||
    !Object.entries(input.data).every(([k,v])=>allowed(k)?.(v)))throw Error('format');
   try{merge(input.data)}catch{status.textContent='Не удалось прочитать данные приложения. Проверьте доступ к хранилищу.'}
  }catch{status.textContent='Выберите файл прогресса Shifu AI в формате JSON до 16 МБ.'}
  finally{load.disabled=false}
 };
})();
