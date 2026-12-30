/* V8.2 Arcade Character Select. Presentation-only adapter for the ORIGINAL
   select renderer. No changes to selection permissions, pick/ready, progress,
   timers, combat, audio events, room/network protocol or classroom review. */
(() => {
 'use strict';
 const VERSION='8.2.0', screen=document.getElementById('scr-select'), main=document.getElementById('selmain');
 if(!screen || !main || typeof renderSelect!=='function')return;
 const legacy=renderSelect, text=(n,v)=>{if(n&&n.textContent!==String(v))n.textContent=v};
 const side=['L','R'];let tabs=null, active='L', mode=null, previous={}, fault=null, mounted=false, sparkCount=0, swaps=0;
 // Shared fit against the entire roster; only a preview-box resize runs this.
 const selectionEnvelope={up:1.255903,half:0.609862};
 let previewObserver=null,previewHeight=0,previewWatching=false,lastFitKey="";
 function fitPreview(){
  if(!screen.classList.contains('mb82')||S.screen!=='select')return;
  const boxes=side.map(t=>document.querySelector('#sel-'+t+' .pv').getBoundingClientRect());
  if(boxes.some(b=>b.width<1||b.height<1))return;
  const h=Math.max(1,Math.floor(Math.min(...boxes.map(b=>Math.min((b.height-2)/selectionEnvelope.up,(b.width-6)/(2*selectionEnvelope.half))))));
  if(h!==previewHeight){previewHeight=h;main.style.setProperty('--mb85-select-h',h+'px')}
 }
 function watchPreview(){
  if(previewWatching)return;previewWatching=true;
  addEventListener('resize',fitPreview,{passive:true});
  if(typeof ResizeObserver==='function'){
   previewObserver=new ResizeObserver(fitPreview);
   for(const t of side)previewObserver.observe(document.querySelector('#sel-'+t+' .pv'));
  }
 }
 const cssReady=()=>getComputedStyle(screen).getPropertyValue('--mb82-css').trim()==='1';
 function setActive(t){
  active=t;main.dataset.mb82Active=t;
  if(tabs)for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mb82Tab===t));
 }
 function decorate(){
  if(tabs)return;
  tabs=document.createElement('div');tabs.className='mb82-tabs';tabs.setAttribute('role','group');
  for(const t of side){
   const b=document.createElement('button');b.type='button';b.dataset.mb82Tab=t;b.className='mb82-tab '+t;
   b.addEventListener('click',()=>{
    if(S.screen!=='select'||S.online||S.spectator)return;
    setActive(t);try{Sfx.playUI?.('click',.60)}catch(_){}
   });
   tabs.append(b);
  }
  main.append(tabs);
  for(const t of side){
   const el=document.getElementById('sel-'+t);
   const status=document.createElement('span');status.className='mb82-status';el.querySelector('.selname').append(status);
   const flare=document.createElement('span');flare.className='mb82-flare';flare.setAttribute('aria-hidden','true');
   for(let i=0;i<8;i++){const p=document.createElement('i');p.style.setProperty('--angle',i*45+'deg');flare.append(p)}
   el.querySelector('.selprev').append(flare);
   const stamp=document.createElement('span');stamp.className='mb82-stamp';stamp.setAttribute('aria-hidden','true');stamp.textContent='LOCKED IN';el.querySelector('.selprev').append(stamp);
  }
  const mid=document.getElementById('selmid');if(mid){const img=document.createElement('img');img.className='mb82-vs';img.src='arcade/power-vs.png';img.alt='VS';img.draggable=false;mid.append(img)}
 }
 function sync(){
  if(!cssReady()||!document.getElementById('sel-L')||!document.getElementById('sel-R'))return;
  decorate();
  const g=window.__game;if(!g)return;
  const nextMode=S.spectator?'teacher':S.online?(S.me==='R'?'onlineR':'onlineL'):'local';
  if(mode!==nextMode){mode=nextMode;previous={};setActive(mode==='onlineR'?'R':'L')}
  const picks=Object.fromEntries(side.map(t=>[t,pickOf(t)]));
  const last={...previous};
  if(mode==='local'&&last.L?.ready&&last.R?.ready&&!picks.L?.ready&&!picks.R?.ready)setActive('L');
  if(mode==='local'&&picks[active]?.ready&&!last[active]?.ready&&!picks[active==='L'?'R':'L']?.ready)setActive(active==='L'?'R':'L');
  main.dataset.mb82Mode=mode;main.dataset.mb82Starting=S.starting?'1':'0';
  tabs.setAttribute('aria-label',S.lang==='zh'?'选择玩家':'Select player');
  for(const t of side){
   const el=document.getElementById('sel-'+t),p=picks[t],pv=el.querySelector('.pv'),status=el.querySelector('.mb82-status'),btn=el.querySelector('.rdy');
   const zh=S.lang==='zh', selected=p?String(p.c):'';
   const alt=t==='R'&&!!p&&!!picks.L&&p.c===picks.L.c;
   text(status,(!p?(zh?'等待加入':'WAITING'):p.ready?(zh?'已确认':'READY'):(zh?'选角中':'SELECTING'))+(alt?(zh?' · 异色':' · ALT'):''));
   const tab=tabs.querySelector('[data-mb82-tab="'+t+'"]');
   text(tab,'P'+(t==='L'?1:2)+' · '+(p?.ready?(zh?'已确认':'READY'):(zh?'选择角色':'SELECT')));
   // Existing preview renderer constructs every pose. In character select only,
   // keep precisely the original active idle layer and its animation variables.
   // Battle and VS have their own independent sprite mounts/preload routines.
   if(pv.dataset.mb82Last!==selected){
    pv.dataset.mb82Last=selected;
    pv.querySelectorAll('.sprw .act:not(.on)').forEach(n=>n.remove());
    if(last[t]&&last[t].c!==p?.c){swaps++;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)el.querySelector('.selprev').animate?.([{opacity:.72},{opacity:1}],{duration:120,easing:'steps(3,end)'})}
   }
   btn.setAttribute('aria-pressed',String(!!p?.ready));
   el.querySelectorAll('.tile').forEach(b=>{const v=String(b.classList.contains('on'));if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)});
   if(p?.ready&&!last[t]?.ready&&last[t]){
    sparkCount++;const flare=el.querySelector('.mb82-flare');flare.classList.remove('fire');
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){flare.classList.add('fire');setTimeout(()=>flare.classList.remove('fire'),340)}
   }
   previous[t]=p?{c:p.c,ready:!!p.ready}:null;
  }
  screen.classList.add('mb82');mounted=true;watchPreview();
  // The existing selection changes can resize the preview row immediately.
  // Fit on an actual layout-key change, not on the render/heartbeat cadence.
  const fitKey=[mode,active,S.lang,...side.map(t=>picks[t]?picks[t].c+':'+!!picks[t].ready:'waiting')].join('|');
  if(fitKey!==lastFitKey){lastFitKey=fitKey;fitPreview()}
  if(!g.SelectUI)g.SelectUI=api;
 }
 function fallback(e){fault=String(e?.message||e);screen.classList.remove('mb82');console.warn('[Money Battle V8.2] legacy select kept:',fault)}
 const api=Object.freeze({version:VERSION,audit:()=>({version:VERSION,sizingVersion:'8.5.0',previewHeight,mounted,mode,active,roster:window.__game?.CHARS?.length||0,sameCharacter:!!document.querySelector('#sel-R.alt'),activeIdleLayers:main.querySelectorAll('.pv .act.on').length,inactivePreviewLayers:main.querySelectorAll('.pv .act:not(.on)').length,swaps,sparkCount,fault})});
 // Preserve the exact legacy renderer and action ordering. Optional cosmetics
 // run after it, synchronously, without a timer, network request or gate.
 renderSelect=function(){const result=legacy.apply(this,arguments);if(!fault)try{sync()}catch(e){fallback(e)}return result};
 // Expose diagnostics even before selection; bounded wait for async boot.
 function attach(n=0){if(window.__game){window.__game.SelectUI=api;if(S.screen==='select')try{sync()}catch(e){fallback(e)}}else if(n<150)setTimeout(()=>attach(n+1),100)}
 attach();
})();
