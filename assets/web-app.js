'use strict';
(()=>{
 const nav=document.querySelector('#nav'),foot=document.querySelector('.foot-grid > div');
 if(!nav||!foot||document.body.dataset.page==='404')return;
 const file=location.protocol==='file:';
 const demo=document.documentElement.hasAttribute('data-app-demo');
 const appIcon=document.querySelector('link[rel=apple-touch-icon]').href;
 const installed=window.matchMedia?.('(display-mode: standalone)');
 if(navigator.standalone||installed?.matches)return;
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/.test(navigator.userAgent);
 const inside=/Instagram|FBAN|FBAV|Telegram|Line\//i.test(navigator.userAgent);
 const panel=document.createElement('dialog');
 panel.className='app-guide';
 panel.setAttribute('aria-labelledby','app-title');
 panel.innerHTML=`<button type="button" class="app-close" aria-label="Закрыть">×</button>
 <div class="app-id"><img alt="" width="56" height="56"><b>Shifu AI</b></div>
 <h2 id="app-title">Установить Shifu AI</h2>
 <p>Открывайте словарь и уроки с главного экрана.</p>
 <div class="app-choices" role="group" aria-label="Устройство">
 <button type="button" data-platform="ios">iPhone</button><button type="button" data-platform="android">Android</button><button type="button" data-platform="desktop">Компьютер</button></div>
 <div class="app-steps" aria-live="polite"></div>
 <button type="button" class="app-native" hidden>Установить</button>
 <div class="app-tip"><b>Уже есть конспекты?</b><p>В отдельном приложении данные браузера могут быть недоступны. Перед установкой сохраните файл в разделе «Мой прогресс» и загрузите его там же в приложении.</p>
 <a href="progress.html">Перейти в «Мой прогресс» →</a></div>`;
 const q=s=>panel.querySelector(s);
 q('img').src=appIcon;if(demo)q('img').dataset.media='apple-touch-icon.png';
 if(demo)q('a').href='#/progress';
 const steps={
  ios:['Откройте shifuai.ru в <b>Safari</b>.','Нажмите <b>«Поделиться»</b> в панели или меню страницы и выберите <b>«На экран „Домой“»</b>.','Если есть переключатель <b>«Открыть как веб-приложение»</b>, включите его. Нажмите <b>«Добавить»</b>.'],
  android:['Откройте shifuai.ru в <b>Chrome</b>.','В меню <b>⋮</b> выберите <b>«Добавить на главный экран»</b> или <b>«Установить приложение»</b>.','Подтвердите установку. Открывайте Shifu AI с главного экрана.'],
  desktop:['В <b>Chrome или Edge</b> откройте shifuai.ru и выберите установку приложения в адресной строке или меню браузера.','В <b>Safari на Mac</b> выберите «Файл» → «Добавить в Dock».']
 };
 if(inside&&ios)steps.ios[0]='В меню встроенного браузера выберите <b>«Открыть в Safari»</b>. Если такого пункта нет, скопируйте адрес и вставьте его в Safari.';
 if(inside&&android)steps.android[0]='Откройте меню встроенного браузера и перейдите в <b>Chrome</b>.';
 let promptEvent=null,back,platform=ios||demo?'ios':android?'android':'desktop';
 const native=q('.app-native');
 function show(which){
  platform=which;
  for(const button of panel.querySelectorAll('[data-platform]')) button.setAttribute('aria-pressed',String(button.dataset.platform===which));
  q('.app-steps').innerHTML='<ol>'+steps[which].map(s=>'<li>'+s+'</li>').join('')+'</ol>';
  native.hidden=!promptEvent||which!==(android?'android':'desktop');
 }
 for(const b of panel.querySelectorAll('[data-platform]'))b.onclick=()=>show(b.dataset.platform);
 document.body.append(panel);
 const triggers=[];
 function launch(button){
  back=button;
  if(button.parentNode===nav){
   const menu=document.querySelector('.menu');
   if(menu.getAttribute('aria-expanded')==='true')menu.click();
   back=menu;
  }
  show(platform);
  if(panel.showModal)panel.showModal();else panel.setAttribute('open','');
  panel.scrollTop=0;q('.app-close').focus();
 }
 function add(parent){
  const b=document.createElement('button');
  b.type='button';b.className='app-trigger';b.setAttribute('aria-haspopup','dialog');
  const img=new Image(28,28);img.src=appIcon;img.alt='';if(demo)img.dataset.media='apple-touch-icon.png';
  b.append(img,'Установить Shifu AI');b.onclick=()=>launch(b);
  parent.append(b);triggers.push(b);
 }
 add(nav);add(foot);
 const progress=document.querySelector('#summary');
 if(progress)add(progress.parentNode.insertBefore(document.createElement('div'),progress.nextSibling));
 function close(){
  if(panel.close)panel.close();else{panel.removeAttribute('open');back?.focus()}
 }
 panel.onclose=()=>back?.focus();
 q('.app-close').onclick=close;
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
 if(demo&&document.body.dataset.page==='index'&&!location.hash)launch(document.querySelector('header .brand'));
 if(file||demo)return;
 function hide(){
  if(panel.open)close();
  panel.remove();triggers.forEach(b=>b.remove());promptEvent=null;
 }
 installed?.addEventListener?.('change',e=>{if(e.matches)hide()});
 window.addEventListener('appinstalled',hide,{once:true});
 window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();promptEvent=e;show(platform);
 });
 native.onclick=async()=>{
  const event=promptEvent;if(!event)return;
  promptEvent=null;native.hidden=true;
  try{await event.prompt();if((await event.userChoice).outcome==='accepted')close()}
  catch{show(platform)}
 };
})();
