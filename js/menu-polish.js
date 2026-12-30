/* Money Battle V6.1 — 进入画面美化、设置菜单、加到主屏幕教程。
   只加外观和弹窗：不读写分数/血量/题库/联机/音频逻辑。声音和语言设置只是替玩家点原来的按钮。 */
(function(){
 'use strict';
 const doc=document,$=s=>doc.querySelector(s);
 const game=$('#game'),menu=$('#scr-menu');
 if(!game||!menu)return;
 const G=()=>window.__game||{};
 const lang=()=>((G().S&&G().S.lang)||doc.documentElement.lang||'zh')==='en'?'en':'zh';
 const KEY='mb.install.v1';
 const store={get(){try{return localStorage.getItem(KEY)}catch(e){return null}},set(){try{localStorage.setItem(KEY,'1')}catch(e){}}};
 let shownThisLoad=false,deferred=null;

 const T={
  zh:{settings:'设置',lang:'语言',langV:'中文 / EN',sound:'全部声音',audio:'音频设置',install:'📲 加到主屏幕',account:'账号',accountV:'登录 Google（即将推出）',
   title:'加到主屏幕',sub:'像 App 一样全屏玩，没有浏览器地址栏',ios:'iPhone / iPad',android:'Android',pc:'电脑',ok:'知道了，开始玩',native:'一键安装',
   s_ios:['用 Safari 打开这个网页，点「分享」按钮（方框加向上箭头）','往下滑，点「加入主屏幕」','点右上角「添加」，桌面就有图标了'],
   s_android:['用 Chrome 打开，点右上角「⋮」菜单','点「安装应用」或「添加到主屏幕」','确认「安装」，桌面就有图标了'],
   s_pc:['用 Chrome 或 Edge 打开','点地址栏右边的「安装」图标（或菜单里的「安装理财对战」）','点「安装」，之后可以从桌面直接打开'],
   inapp:'你现在用的是 App 内置浏览器，无法安装。请点右上角，选「用浏览器打开」，再按下面步骤操作。',on:'开',off:'关'},
  en:{settings:'Settings',lang:'Language',langV:'中文 / EN',sound:'All sound',audio:'Audio settings',install:'📲 Add to Home Screen',account:'Account',accountV:'Google sign-in (coming soon)',
   title:'Add to Home Screen',sub:'Play full screen like an app, no browser bar',ios:'iPhone / iPad',android:'Android',pc:'Computer',ok:'Got it, let\'s play',native:'Install now',
   s_ios:['Open this page in Safari and tap the Share button (box with an up arrow)','Scroll down and tap "Add to Home Screen"','Tap "Add" at the top right. The icon is now on your home screen'],
   s_android:['Open in Chrome and tap the ⋮ menu at the top right','Tap "Install app" or "Add to Home screen"','Confirm "Install". The icon is now on your home screen'],
   s_pc:['Open in Chrome or Edge','Click the Install icon at the right end of the address bar (or menu → "Install Money Battle")','Click "Install". You can then open it from your desktop'],
   inapp:'You are in an in-app browser, which cannot install games. Tap the top-right menu, choose "Open in browser", then follow the steps below.',on:'On',off:'Off'}
 };
 const UA=navigator.userAgent||'';
 const isIOS=/iPad|iPhone|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const isAndroid=/Android/i.test(UA);
 const inApp=/FBAN|FBAV|Instagram|MicroMessenger|Line\/|WhatsApp|TikTok|Telegram|Snapchat/i.test(UA);
 const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)||navigator.standalone===true;
 const device=isIOS?'ios':isAndroid?'android':'pc';

 /* ============ 背景 ============ */
 function skyline(h,seed,lit){
  let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  let x=0,out='';
  while(x<1200){const w=50+Math.floor(r()*70),bh=Math.floor(h*(.35+r()*.6));
   out+=`<rect x="${x}" y="${h-bh}" width="${w}" height="${bh}" fill="${lit?'#120f2a':'#1a1640'}"/>`;
   if(lit)for(let wy=h-bh+10;wy<h-10;wy+=16)for(let wx=x+8;wx<x+w-10;wx+=14)if(r()>.62)out+=`<rect x="${wx}" y="${wy}" width="6" height="8" fill="${r()>.5?'#f7c95c':'#ffe9a8'}" opacity=".85"/>`;
   x+=w+Math.floor(r()*14);}
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${h}" viewBox="0 0 1200 ${h}">${out}</svg>`;
  return 'url("data:image/svg+xml;utf8,'+encodeURIComponent(svg)+'")';
 }
 function buildBg(){
  const bg=doc.createElement('div');bg.id='mbm-bg';bg.setAttribute('aria-hidden','true');
  bg.innerHTML='<div class="mbm-stars"></div><div class="mbm-moon"></div><div class="mbm-spotL"></div><div class="mbm-spotR"></div><div class="mbm-far"></div><div class="mbm-near"></div><div class="mbm-floor"></div>';
  bg.querySelector('.mbm-far').style.backgroundImage=skyline(220,7,false);
  bg.querySelector('.mbm-near').style.backgroundImage=skyline(180,19,true);
  for(let i=0;i<9;i++){const c=doc.createElement('div');c.className='mbm-coin';
   c.style.cssText=`left:${6+i*10.5}%;bottom:calc(var(--mbm-floor) + 4px);animation-duration:${9+(i*7)%8}s;animation-delay:${-(i*2.3)}s`;bg.appendChild(c);}
  menu.insertBefore(bg,menu.firstChild);
  return bg;
 }

 /* ============ 两侧角色：随机挑 2 个有素材的，只播 idle ============ */
 const BASE=1.16667;
 function addFighter(bg,ch,side){
  return new Promise(res=>{
   const a=ch.sprite&&ch.sprite.actions&&ch.sprite.actions.idle;if(!a||!a.file)return res();
   const img=new Image();
   img.onload=()=>{
    const n=a.frames||6,fw=img.naturalWidth/n,fh=img.naturalHeight;
    const k=((ch.sprite.scale||BASE)/BASE);
    const el=doc.createElement('div');el.className='mbm-ch '+side;
    const g=typeof Sprite!=='undefined'?Sprite.geometry?.(ch,a):null;
    const exact=g&&g.w===fw&&g.h===fh;
    const target='min(275px,35vh)';
    const hpx=exact?'calc('+target+' * '+fh/g.ref+')':Math.min(380,innerHeight*.46)*k+'px';
    const wpx=exact?'calc('+target+' * '+fw/g.ref+')':Math.min(380,innerHeight*.46)*k*fw/fh+'px';
    el.style.cssText=`--mbm-n:${n};--mbm-s:${Math.max(1,n-1)};--mbm-h:${hpx};--mbm-w:${wpx};--mbm-dur:${(a.dur||.85)}s;background-image:url("characters/${ch.id}/${a.file}")`;
    if(exact){el.style.bottom='calc(var(--mbm-floor) - 9px - '+target+' * '+(fh-g.floor)/g.ref+')';el.dataset.mb85Role=ch.id;}
    bg.appendChild(el);res();
   };
   img.onerror=()=>res();
   img.src=`characters/${ch.id}/${a.file}`;
  });
 }
 async function decorate(bg){
  for(let i=0;i<60&&!(G().CHARS&&G().CHARS.length);i++)await new Promise(r=>setTimeout(r,100));
  const pool=(G().CHARS||[]).filter(c=>c.sprite&&c.sprite.actions&&c.sprite.actions.idle);
  if(pool.length<2)return;
  const a=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
  const b=pool[Math.floor(Math.random()*pool.length)];
  await Promise.all([addFighter(bg,a,'L'),addFighter(bg,b,'R')]);
  bg.classList.add('mbm-on');
 }

 /* ============ 设置菜单 ============ */
 let panel,gear,modal;
 const click=sel=>{const b=$(sel);if(b)b.click()};
 function soundText(){const b=$('#muteBtn');return b?b.textContent.replace(/^.*[：:]\s*/,''):''}
 function fillPanel(){
  const t=T[lang()],hasAudio=!!$('#mbAudioMenu'),motion=window.MoneyBattleMenu?.motionPreference?.();
  const motionName=lang()==='zh'?{system:'跟随系统',full:'完整',gentle:'轻量'}:{system:'System',full:'Full',gentle:'Gentle'};
  panel.innerHTML=`<h3>${t.settings}</h3>
   <button class="mbm-item" data-k="lang"><span>${t.lang}</span><span>${t.langV}</span></button>
   <button class="mbm-item" data-k="sound"><span>${t.sound}</span><span>${soundText()}</span></button>
   ${motion?`<button class="mbm-item" data-k="motion"><span>${lang()==='zh'?'首页动效':'Menu effects'}</span><span>${motionName[motion]} ▸</span></button>`:''}
   ${hasAudio?`<button class="mbm-item" data-k="audio"><span>${t.audio}</span><span>▸</span></button>`:''}
   ${standalone?'':`<button class="mbm-item" data-k="install"><span>${t.install}</span><span>▸</span></button>`}
   <button class="mbm-item" disabled><span>${t.account}</span><span>${t.accountV}</span></button>`;
 }
 function togglePanel(force){
  const open=force!==undefined?force:panel.hidden;
  if(open)fillPanel();
  panel.hidden=!open;gear.setAttribute('aria-expanded',String(open));
 }
 function buildSettings(){
  gear=doc.createElement('button');gear.id='mbm-gear';gear.type='button';gear.textContent='⚙';gear.setAttribute('aria-haspopup','true');gear.setAttribute('aria-expanded','false');
  panel=doc.createElement('div');panel.id='mbm-panel';panel.hidden=true;panel.setAttribute('role','menu');
  menu.appendChild(gear);menu.appendChild(panel);
  const upd=()=>{const t=T[lang()];gear.title=t.settings;gear.setAttribute('aria-label',t.settings);if(!panel.hidden)fillPanel()};upd();
  gear.addEventListener('click',e=>{e.stopPropagation();togglePanel()});
  panel.addEventListener('click',e=>{
   e.stopPropagation();const it=e.target.closest('.mbm-item');if(!it||it.disabled)return;
   const k=it.dataset.k;
   if(k==='lang'){click('#langG');setTimeout(fillPanel,0)}
   else if(k==='sound'){click('#muteBtn');setTimeout(fillPanel,0)}
   else if(k==='motion'){const api=window.MoneyBattleMenu,opts=['system','full','gentle'];api?.setMotion(opts[(opts.indexOf(api.motionPreference())+1)%opts.length]);fillPanel()}
   else if(k==='audio'){togglePanel(false);click('#mbAudioMenu')}
   else if(k==='install'){togglePanel(false);openModal()}
  });
  doc.addEventListener('click',e=>{if(!e.isTrusted)return;if(!panel.hidden&&!panel.contains(e.target)&&e.target!==gear)togglePanel(false)});
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'){if(modal)closeModal();else if(!panel.hidden)togglePanel(false)}});
  new MutationObserver(upd).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(()=>{if(modal)fillModal()}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 }

 /* ============ 加到主屏幕教程 ============ */
 let tab=device;
 function fillModal(){
  const t=T[lang()],steps=t['s_'+tab];
  modal.innerHTML=`<div class="hd"><img src="icons/icon-192.png" alt=""><div><h2 id="mbm-ttl">${t.title}</h2><div class="sub2">${t.sub}</div></div></div>
   <div id="mbm-tabs" role="tablist">${['ios','android','pc'].map(k=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===tab}">${t[k]}</button>`).join('')}</div>
   ${steps.map((s,i)=>`<div class="mbm-step"><i>${i+1}</i><div>${s}</div></div>`).join('')}
   <p id="mbm-note">${inApp?t.inapp:''}</p>
   ${deferred&&tab!=='ios'?`<button type="button" id="mbm-native">${t.native}</button>`:''}
   <button type="button" id="mbm-ok">${t.ok}</button>`;
 }
 function openModal(){
  if(modal)return;
  tab=device;
  const dim=doc.createElement('div');dim.id='mbm-dim';
  modal=doc.createElement('div');modal.id='mbm-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','mbm-ttl');
  dim.appendChild(modal);game.appendChild(dim);fillModal();
  dim.addEventListener('click',e=>{
   if(e.target===dim)return closeModal();
   const tb=e.target.closest('[data-tab]');if(tb){tab=tb.dataset.tab;fillModal();return}
   if(e.target.id==='mbm-ok')return closeModal();
   if(e.target.id==='mbm-native'&&deferred){const p=deferred;deferred=null;p.prompt();p.userChoice.finally(()=>{if(modal)fillModal()})}
  });
  const ok=modal.querySelector('#mbm-ok');if(ok)ok.focus();
 }
 function closeModal(){
  const d=$('#mbm-dim');if(d)d.remove();modal=null;store.set();shownThisLoad=true;
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(modal)fillModal()});
 window.addEventListener('appinstalled',()=>{deferred=null;store.set();if(modal)closeModal()});

 /* 第一次进来、用手机或平板、不是已安装的主屏幕版本时，自动弹一次 */
 function maybeAutoShow(){
  if(standalone||device==='pc'||shownThisLoad||store.get())return;
  // V8.1: a mode click has already started leaving the menu; don't pop the tutorial over its transition.
  if(game.classList.contains('mb81-transition-active'))return;
  const S=G().S;if(S&&S.screen!=='menu')return;
  openModal();
 }

 function init(){
  const bg=buildBg();buildSettings();
  game.classList.add('mbm-ready');
  decorate(bg);
  setTimeout(maybeAutoShow,900);
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})();
