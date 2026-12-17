'use strict';
(()=>{
const q=document.getElementById('dict-query'),main=document.getElementById('dict-output');
const dict=document.getElementById('dict-embedded')?JSON.parse(document.getElementById('dict-embedded').textContent):null;
const form=q.form, hint=document.getElementById('dict-status');
const base='assets/dictionary/260901/';
// All shards and their range table must come from the same build.
const revision=document.currentScript?.src ? new URL(document.currentScript.src).search : '';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function link(w){const el=node('a',w);el.href='#'+encodeURIComponent(w);el.lang='zh';return el}
const clean=s=>s.replace(/(?<!\\)\[\/?(?:m\d*|p|i|c(?: [^\]]+)?|ex|b|\*|ref)\]/g,'').replace(/\\([\[\]])/g,'$1').trim();
function format(el,s){
  // Use text nodes even for malformed dictionary markup. No HTML from the dump.
  const pattern=/(?<!\\)\[ref\]([^\[]+?)\[\/ref\]|(?<!\\)\[(\/?)(b|i|p|c|ex|\*|m\d*)(?: [^\]]+)?\]/g;
  const active=new Set();
  let last=0;
  function put(t){
    if(!t)return;
    const str=t.replace(/\\([\[\]])/g,'$1');
    if(active.has('b'))el.append(node('b',str));
    else if(active.has('i')||active.has('p')||active.has('c'))el.append(node('i',str));
    else el.append(str);
  }
  for(const m of s.matchAll(pattern)){
    put(s.slice(last,m.index));last=m.index+m[0].length;
    if(m[1]){const word=m[1].trim();el.append(!dict||Object.hasOwn(dict,word)?link(word):word)}
    else if(m[2])active.delete(m[3]);else active.add(m[3]);
  }
  put(s.slice(last));
}
function article(word,raw,extras,number,total,uses=[]){
  const box=node('article'),aside=node('aside'),section=node('section');
  const [head,pinyin='',...body]=raw.split(/\r?\n/);
  const title=node('h2',head.trim(),Array.from(word).length>3?'long':'');title.lang='zh';
  aside.append(title);
  if(Array.from(word).length===1)aside.append(node('small','U+'+word.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')));
  const py=clean(pinyin);
  aside.append(!py||/^[-_]+$/.test(py)?node('p','Чтение в БКРС не указано','note'):node('p',py,'py'));
  if(extras.length)aside.append(node('p','В тексте статьи также встречается '+extras.join(', '),'note'));
  for(const [,,reading,level] of uses){
    const tag=node('div',undefined,'hsk');
    tag.append(node('b','HSK '+level.replace('-','–')),node('strong',reading));
    aside.append(tag);
  }
  if(Array.from(word).length>1){
    const sub=node('div',undefined,'dict-characters');sub.append(node('small','По знакам'));
    for(const ch of new Set(word))if(!dict||Object.hasOwn(dict,ch))sub.append(link(ch));
    if(sub.childElementCount>1)aside.append(sub);
  }
  section.append(node('h3',total>1?'Статья '+number+' из '+total:'Все значения'));
  const source=body.join('\n').trim();
  if(!clean(source)||/^[-_]+$/.test(clean(source)))section.append(node('p','В этой выгрузке БКРС нет толкования.'));
  else{
    let example=false;
    for(const part of source.split(/\[m\d+\]|\[\/m\]/)){
      if(part.includes('[ex]'))example=true;
      const text=clean(part);
      if(text){
        const heading=part.includes('[b]')&&/^[IVX]+(?:\s|$)/.test(text);
        const line=node('div',undefined,'row'+(example?' example':heading?' section':''));
        format(line,part);section.append(line);
      }
      if(part.includes('[/ex]'))example=false;
    }
  }
  box.append(aside,section);return box;
}

// Same key rules as search.py. Stored aliases retain the original reading and source.
const accents='\u0304\u0301\u030c\u0300';
const withoutTone=s=>s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize('NFC');
function accent(_,s,d){
  if(d==='0'||d==='5')return s;
  let i=s.indexOf('a');
  if(i<0)i=s.indexOf('e');
  if(i<0)i=s.indexOf('ou');
  if(i<0)i=Math.max(...[...'iouüê'].map(c=>s.lastIndexOf(c)));
  if(i<0){
    if(!/^(m|n|ng|hm|hng)$/.test(s))return _;
    i=Math.max(s.indexOf('m'),s.indexOf('n'));
  }
  return (s.slice(0,i+1)+accents[Number(d)-1]+s.slice(i+1)).normalize('NFC');
}
function pyKey(query){
  const s=query.toLowerCase().normalize('NFC').replace(/u:|v/g,'ü').replace(/[\s'’ʼ‘‐‑-]+/g,'');
  const key=s.replace(/([a-züê]+)([0-5])/g,accent);
  if(!/^\p{L}+$/u.test(key))return null;
  return [key,/\d/.test(s)||key!==withoutTone(key)?0:1];
}
const ru=s=>(s.toLowerCase().replace(/ё/g,'е').match(/[а-я]+/g)||[]).join(' ');
function definitions(raw){
  return raw.slice(raw.indexOf('\n',raw.indexOf('\n')+1)+1)
    .replace(/\[ex\][\s\S]*?\[\/ex\]/g,' ').replace(/\[p\][\s\S]*?\[\/p\]/g,' ')
    .split(/\[\/m\]|\n/).map(clean).filter(x=>/[а-яё]/i.test(x));
}
let index;
function searchRows(input){
  const needle=ru(input);
  const phonetic=needle?null:pyKey(input);
  if(!needle&&!phonetic)return [];
  if(!index){
    index=[];
    for(const [word,articles] of Object.entries(dict)){
      for(const [raw,,uses=[],keys=[]] of articles){
        index.push({word,raw,keys,level:Number(uses[0]?.[3][0]||99)});
      }
    }
  }
  const result=[];
  for(const row of index){
    let shown=[],phrase='',rank=0;
    if(needle){
      if(!row.translations)row.translations=definitions(row.raw).map(s=>[s,ru(s)]);
      const found=row.translations.find(t=>(' '+t[1]+' ').includes(' '+needle+' '));
      if(!found)continue;
      phrase=found[0];
      const leading=found===row.translations[0];
      const starts=(' '+found[1]+' ').startsWith(' '+needle+' ');
      rank=leading&&starts?0:leading?1:2;
      shown=row.keys.filter(a=>a[3]==='bkrs').map(a=>a[2]);
    }else{
      const matches=row.keys.filter(k=>k[phonetic[1]]===phonetic[0]);
      if(!matches.length)continue;
      shown=matches.map(k=>k[2]+(k[3]==='hsk'?' (силлабус)':''));
      rank=matches.every(k=>k[3]==='body')?1:0;
      // Never attach the first translation of a different reading to a polyphone.
      if(row.keys.length===1)phrase=definitions(row.raw)[0]||'';
    }
    result.push({word:row.word,level:row.level,rank,shown:shown.join(' / '),phrase});
  }
  result.sort((a,b)=>(a.level===99)-(b.level===99)||a.rank-b.rank||a.level-b.level||
                    (needle?a.phrase.length-b.phrase.length:a.word.length-b.word.length));
  const seen=new Set();
  return result.filter(x=>!seen.has(x.word)&&seen.add(x.word));
}
function excerpt(text,query){
  const needle=ru(query);
  const words=[...text.toLowerCase().replace(/ё/g,'е').matchAll(/[а-я]+/g)];
  const token=needle?(' '+words.map(w=>w[0]).join(' ')+' ').indexOf(' '+needle+' '):-1;
  let start=0,end=0;
  if(token>=0){
    const count=token?ru(text).slice(0,token).trim().split(' ').length:0;
    start=words[count].index;
    const last=words[count+needle.split(' ').length-1];
    end=last.index+last[0].length;
  }
  const el=node('span',undefined,'translation');
  const from=Math.max(0,start-58),to=Math.max(148,end+65);
  el.append((from?'…':'')+text.slice(from,start));
  if(end)el.append(node('mark',text.slice(start,end)));
  el.append(text.slice(end,to)+(text.length>to?'…':''));
  return el;
}

const cache=new Map();
let serial=0, previous='';
const obsolete=Symbol('stale request');

// Remember intentional searches only. Loading a link, navigating back or
// opening a result must never put a deleted query back in the list.
const recentPanel=document.querySelector('.dict-history');
const recentList=recentPanel.querySelector('ol'), clearRecent=recentPanel.querySelector('.dict-clear');
const recentKey='shifu-dictionary.recent.v1', recentLimit=20;
let recent=[], temporary=false;
function uniqueQueries(values){
  const seen=new Set(), items=[];
  for(const value of values){
    if(typeof value!=='string'||value.length>256)continue;
    const term=value.trim();
    const key=term.normalize('NFC').toLowerCase().replace(/\s+/g,' ');
    if(!key||seen.has(key))continue;
    seen.add(key);items.push(term);
    if(items.length===recentLimit)break;
  }
  return items;
}
function readRecent(){
  if(temporary)return recent;
  let raw;
  try{raw=localStorage.getItem(recentKey)}
  catch{temporary=true;return recent}
  try{
    const values=JSON.parse(raw);
    return Array.isArray(values)?uniqueQueries(values):[];
  }catch{return []}
}
function saveRecent(values){
  recent=uniqueQueries(values);
  try{
    if(recent.length)localStorage.setItem(recentKey,JSON.stringify(recent));
    else localStorage.removeItem(recentKey);
    temporary=false;
  }catch{temporary=true}
  renderRecent();
}
function renderRecent(){
  clearRecent.hidden=!recent.length;
  recentPanel.querySelector('p').textContent=!recent.length?'Вы ещё ничего не искали.':
    temporary?'История доступна до закрытия страницы.':'Последние 20 запросов в этом браузере';
  recentList.replaceChildren();
  recent.forEach((term,index)=>{
    const item=node('li'), replay=node('button',term,'dict-replay'), remove=node('button','×','dict-remove');
    replay.type=remove.type='button';
    if(/\p{Script=Han}/u.test(term))replay.lang='zh';
    replay.onclick=()=>{searchFor(term);recentPanel.querySelector('summary').focus({preventScroll:true})};
    remove.setAttribute('aria-label','Удалить «'+term+'» из истории');
    remove.onclick=()=>{
      saveRecent(readRecent().filter(value=>value!==term));
      const buttons=recentList.querySelectorAll('.dict-remove');
      (buttons[Math.min(index,buttons.length-1)]||recentPanel.querySelector('summary')).focus();
    };
    item.append(replay,remove);recentList.append(item);
  });
}
function syncRecent(){
  recent=readRecent();renderRecent();
}
clearRecent.onclick=()=>{
  if(!window.confirm('Очистить всю историю поиска в словаре?'))return;
  saveRecent([]);recentPanel.querySelector('summary').focus();
};
recentPanel.addEventListener('keydown',event=>{
  if(event.key==='Escape'){recentPanel.open=false;recentPanel.querySelector('summary').focus()}
});
window.addEventListener('storage',e=>{if(e.key===null||e.key===recentKey)syncRecent()});
window.addEventListener('pageshow',e=>{if(e.persisted)syncRecent()});
syncRecent();

function script(url){
  return new Promise((ok,fail)=>{
    const s=document.createElement('script');
    const done=()=>{clearTimeout(timer);s.remove()};
    const error=()=>{done();fail(new Error('Не удалось загрузить часть словаря.'))};
    const timer=setTimeout(error,20000);
    s.onload=()=>{done();ok(s.dataset.payload)};
    s.onerror=error;
    s.src=base+url+'.js'+revision;document.head.append(s);
  });
}
function cached(name,load){
  if(!cache.has(name)){
    if(cache.size>=10)cache.delete(cache.keys().next().value);
    cache.set(name,load().catch(e=>{cache.delete(name);throw e}));
  }
  return cache.get(name);
}
async function ranges(){
  if(!window.SHIFU_RANGES)await cached('ranges',()=>script('ranges'));
  return window.SHIFU_RANGES;
}
function shard(kind,id){
  return cached(kind+id,async()=>{
    const data=await script(kind+id);
    const zip=Uint8Array.from(atob(data),b=>b.charCodeAt(0));
    const stream=new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).json();
  });
}
// Python sorts by Unicode code point. JS string ordering differs above U+FFFF.
function compare(a,b){
  if(a===b)return 0;
  for(let i=0;i<Math.min(a.length,b.length);){
    const x=a.codePointAt(i),y=b.codePointAt(i);
    if(x!==y)return x-y;
    i+=x>65535?2:1;
  }
  return a.length-b.length;
}
async function* slices(kind,key,job){
  const index=(await ranges())[kind];
  let lo=0,hi=index.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(compare(index[mid][1],key)<0)lo=mid+1;else hi=mid}
  while(lo<index.length&&compare(index[lo][0],key)<=0){
    if(job!==serial)throw obsolete;
    const part=await shard(kind,lo++);
    if(job!==serial)throw obsolete;
    yield part.filter(x=>x[0]===key);
  }
}
async function lookupWord(word,job){
  if(dict)return Object.hasOwn(dict,word)?dict[word]:[];
  const rows=[];
  for await(const chunk of slices('a',word,job))for(const item of chunk)rows.push(item.slice(1));
  return rows;
}

async function* matches(query,job){
  if(dict){yield* searchRows(query);return}
  const needle=ru(query);
  if(needle){
    const token=needle.split(' ').sort((a,b)=>b.length-a.length)[0];
    const seen=new Set();
    for await(const chunk of slices('r',token,job)){
      for(const [,word,shown,blocks] of chunk){
        if(seen.has(word))continue;
        const phrase=blocks.find(b=>(' '+ru(b)+' ').includes(' '+needle+' '));
        if(phrase){seen.add(word);yield {word,shown,phrase}}
      }
    }
    return;
  }
  const pair=pyKey(query);
  if(!pair)return;
  const [key,column]=pair;
  const byWord=new Map();
  for await(const chunk of slices('p',withoutTone(key),job)){
    for(const [simple,word,marked,label,origin,phrase] of chunk){
      if(column===0&&marked!==key)continue;
      if(!byWord.has(word))byWord.set(word,{word,shown:'',phrase});
      const row=byWord.get(word);
      row.shown+=(row.shown?' / ':'')+label+(origin==='hsk'?' (силлабус)':'');
    }
  }
  yield* byWord.values();
}

function notFound(query){
  const box=node('section',undefined,'dict-empty');
  box.append(node('h2',dict?'В этой пробной версии совпадений нет':'Совпадений нет'));
  if(/\p{Script=Han}/u.test(query)&&Array.from(query).length>1){
    box.append(node('p','Поищите отдельные иероглифы.'));
    for(const ch of new Set(query))if(/\p{Script=Han}/u.test(ch))box.append(link(ch));
  }else box.append(node('p','Попробуйте пиньинь без тонов или русское слово в начальной форме.'));
  main.replaceChildren(box);
}
function failed(query,job,e){
  if(job!==serial||e===obsolete)return;
  hint.textContent='';
  const box=node('section',undefined,'dict-empty');
  box.append(node('h2','Словарь не загрузился'),node('p',
    typeof DecompressionStream==='undefined'?'Обновите браузер, чтобы открыть сжатые статьи.':
    location.protocol==='file:'&&!dict?'Откройте dictionary.html из распакованной папки вместе с каталогом assets.':'Повторите запрос или проверьте соединение.'));
  const b=node('button','Повторить','link');
  b.onclick=()=>{cache.clear();show(query)};
  box.append(b);main.replaceChildren(box);
}

async function renderList(query,job){
  const iterator=matches(query,job), list=node('section',undefined,'dict-results');
  const title=node('h2','Результаты поиска'), more=node('button','Показать ещё','btn light');
  list.append(title);
  let next=await iterator.next();
  if(job!==serial)return;
  if(next.done){notFound(query);return}
  previous=query;
  main.replaceChildren(list);
  async function add(){
    more.disabled=true;more.textContent='Загрузка…';
    for(let count=0;count<20&&!next.done;count++){
      if(job!==serial)return;
      const hit=next.value,a=link(hit.word);
      a.removeAttribute('lang');a.className='dict-hit';
      const term=node('span',hit.word,'dict-term');term.lang='zh';
      a.replaceChildren(term,node('span',hit.shown,'dict-sound'),excerpt(hit.phrase,query),node('span','↗','dict-open'));
      list.append(a);
      next=await iterator.next();
    }
    if(job!==serial)return;
    if(next.done)more.remove();
    else{more.disabled=false;more.textContent='Показать ещё';list.append(more)}
  }
  more.onclick=()=>add().catch(e=>failed(query,job,e));
  await add();
}

async function show(query){
  const job=++serial,word=query||'提前';
  q.value=query;
  document.title=query?word+' · Китайско-русский словарь Shifu AI':'Китайско-русский словарь · Shifu AI';
  main.setAttribute('aria-busy','true');main.replaceChildren();
  const timer=setTimeout(()=>{if(job===serial)hint.textContent='Ищем…'},140);
  try{
    if(word.length>256){notFound(word);return}
    let rows=[];
    const direct=/\p{Script=Han}/u.test(word)||(!ru(word)&&!pyKey(word));
    if(direct||dict&&Object.hasOwn(dict,word))rows=await lookupWord(word,job);
    if(job!==serial)return;
    if(!rows.length&&!direct){
      previous='';
      await renderList(word,job);
      if(job===serial&&main.querySelector('.dict-empty')&&!dict){
        rows=await lookupWord(word,job);
        if(job!==serial)return;
        if(rows.length)main.replaceChildren();
      }
      if(!rows.length)return;
    }
    if(!rows.length){notFound(word);return}
    if(previous&&previous!==word){
      const back=link(previous);back.className='back';back.removeAttribute('lang');
      back.textContent='← К результатам «'+previous+'»';main.append(back);
    }
    rows.forEach(([raw,extras,uses],i)=>main.append(article(word,raw,extras,i+1,rows.length,uses)));
  }catch(e){failed(query,job,e)}
  finally{clearTimeout(timer);if(job===serial){main.removeAttribute('aria-busy');hint.textContent=''}}
}
function route(){
  let query='';
  try{query=decodeURIComponent(location.hash.slice(1)).trim()}catch{}
  if(query==='content'||query.startsWith('stats='))query='';
  show(query);
}
function searchFor(word){
  if(!word)return;
  recentPanel.open=false;
  saveRecent([word,...readRecent()]);
  recentList.scrollTop=0;
  previous='';q.blur();
  if(location.hash.slice(1)===encodeURIComponent(word))show(word);
  else location.hash=encodeURIComponent(word);
}
form.onsubmit=e=>{e.preventDefault();searchFor(q.value.trim())};
window.addEventListener('hashchange',()=>{
  if(location.hash==='#content')return;
  route();
  if(form.getBoundingClientRect().top<0)form.scrollIntoView({block:'start',behavior:'instant'});
});
route();
})();
