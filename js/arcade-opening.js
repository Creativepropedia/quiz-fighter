/* Money Battle V7.1: local-only menu -> select -> VS presentation and announcer.
 * No timers/deck/HP/answers/transport changes. Slow or missing art never blocks the round.
 */
(()=>{
 'use strict';
 const VERSION='7.1.0',root=document.getElementById('game');if(!root)return;
 const ov=document.createElement('div');ov.id='mb71-transition';ov.setAttribute('aria-hidden','true');
 let rays='';for(let i=0;i<24;i++){const x=(i*79)%100,y=(i*43+5)%100;rays+='<i class="mb71-ray" style="--x:'+x+'%;--y:'+y+'%;--len:'+(4+(i*7)%16)+'%;--color:'+(x<50?'#67d3ff68':'#ff9b6268')+'"></i>'}
 ov.innerHTML='<div class="mb71-clash"><div class="mb71-side L"></div><div class="mb71-side R"></div><div class="mb71-diagonal"></div>'+rays+'<div class="mb71-top">MONEY BATTLE</div><div class="mb71-stage"><div class="mb71-actor L"><div class="mb71-sprite"></div></div><div class="mb71-actor R"><div class="mb71-sprite"></div></div></div><img class="mb71-vs" src="arcade/power-vs.png" alt=""><img class="mb71-burst" src="arcade/power-impact.png" alt=""><div class="mb71-title L"><span class="player">P1</span><span class="name"></span><span class="en"></span></div><div class="mb71-title R"><span class="player">P2</span><span class="name"></span><span class="en"></span></div></div><div class="mb71-wipe">'+Array.from({length:6},(_,i)=>'<div class="mb71-band" style="--delay:'+i*.018+'s"></div>').join('')+'</div>';
 root.append(ov);
 const stage=ov.querySelector('.mb71-stage'),box=ov.querySelector('.mb71-clash'),actors=['L','R'].map(s=>ov.querySelector('.mb71-actor.'+s));
 const cache=new Map(),CLASH_AT=760,stageNames=['L','R'];
 let state='',timers=[],generation=0,assets=[null,null],startAt=0,lastScreen=null,lastStarting=false,pickKey='',warmTimer=0,warmToken=0,roundRef=null,readyAt=null,ownedUI=null,revealing=false;
 let impacts=0,clashes=0,readyCues=0,missing=0,fault=null,prepares=0;
 function after(fn,ms){const id=setTimeout(fn,ms);timers.push(id);return id}
 function ownUI(){
   root.classList.add('mb71-own-transition');
   const engine=window.MoneyBattleVFX;
   if(engine?.setUiEnabled&&ownedUI?.engine!==engine){
    ownedUI={engine,prior:engine.status?.().uiEnabled!==false};engine.setUiEnabled(false);
   }
 }
 function releaseUI(){root.classList.remove('mb71-own-transition');if(ownedUI){try{ownedUI.engine.setUiEnabled(ownedUI.prior)}catch(_){}ownedUI=null}}
 function end(){generation++;timers.forEach(clearTimeout);timers=[];state='';revealing=false;ov.className='';root.classList.remove('mb71-covered');box.classList.remove('impact');actors.forEach(a=>{a.classList.remove('strike');a.firstElementChild.style.backgroundImage='none'});assets=[null,null];releaseUI()}
 function load(c,i){
   const act=i===0?'punch':'kick',a=c?.sprite?.actions?.[act];
   if(!a?.file||!a.frames)return Promise.resolve(null);
   const key=c.id+'-'+act;
   if(cache.has(key)){const p=cache.get(key);cache.delete(key);cache.set(key,p);return p}
   const p=(async()=>{try{
    const im=new Image();im.decoding='async';im.src=new URL('characters/'+c.id+'/'+a.file,document.baseURI).href;
    if(im.decode)await im.decode();else await new Promise((resolve,reject)=>{if(im.complete&&im.naturalWidth)resolve();else{im.onload=resolve;im.onerror=reject}});
    return {id:c.id,act,im,n:a.frames,ratio:im.naturalWidth/a.frames/im.naturalHeight};
   }catch(_){cache.delete(key);return null}})();
   cache.set(key,p);while(cache.size>4)cache.delete(cache.keys().next().value);return p;
 }
 function selected(g){return stageNames.map(t=>{const p=pickOf(t);return p?g.CHARS[p.c]:null})}
 function warm(g,initial=false){
   if(g.S.screen!=='select'||g.S.starting)return;
   const roles=selected(g),key=roles.map(c=>c?.id||'').join('|')+'|'+stageNames.map(t=>!!pickOf(t)?.ready).join('|');if(key===pickKey)return;
   pickKey=key;let token=++warmToken;clearTimeout(warmTimer);
   // Wait for settled selection. VS sheets first, then existing asset warmers.
   warmTimer=setTimeout(async()=>{
     if(token!==warmToken||g.S.screen!=='select'||document.hidden)return;
     prepares++;await Promise.all(roles.map(load));if(token!==warmToken||g.S.screen!=='select')return;
     for(const c of [...new Set(roles.filter(Boolean))]){
       if(token!==warmToken||g.S.screen!=='select')break;
       // Only two selected roles, not the whole roster; no blocking gameplay or network.
       const valid=()=>token===warmToken&&g.S.screen==='select'&&!document.hidden;
       await Promise.allSettled([g.Sprite.preload(c,{valid}),g.Sfx.preload(c,{valid})]);
     }
   },initial?850:240);
 }
 // Measure the enclosing, always-sized game surface only on resize. Never force layout
 // of the freshly mounted overlay or hidden selection grid during the impact sequence.
 let rootSize={w:innerWidth,h:innerHeight};
 function layout(){
   if(state!=='clash')return;
   const portrait=matchMedia('(max-width:820px) and (orientation:portrait)').matches;
   const short=matchMedia('(max-height:520px) and (orientation:landscape)').matches;
   const hStage=rootSize.h*(portrait?.45:short?.64:.62);
   assets.forEach((a,i)=>{if(!a)return;const h=Math.min(hStage*.98,rootSize.w*(portrait?.58:.49)/a.ratio),actor=actors[i];actor.style.setProperty('--h',h+'px');actor.style.setProperty('--w',h*a.ratio+'px');actor.style.setProperty('--left',i?'72%':'28%');actor.dataset.ratio=String(a.ratio)});
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(entries=>{const r=entries[0].contentRect;if(r.width>0&&r.height>0){rootSize={w:r.width,h:r.height};layout()}}).observe(root);
 function frame(i,j){const a=assets[i];if(!a)return;const node=actors[i].firstElementChild;node.style.backgroundPositionX=100*j/(a.n-1)+'%';node.dataset.frame=j}
 function scheduleActor(i,token){
   const a=assets[i];if(!a)return;
   const impact=Math.floor(a.n/2), timings=Array.from({length:a.n},(_,k)=>k===0?0:k<=impact?300+460*k/impact:1350+400*(k-impact)/(a.n-1-impact));
   // A late callback computes the right elapsed frame instead of replaying a queue.
   function step(){
    if(token!==generation||state!=='clash')return;
    const elapsed=performance.now()-startAt;let k=0;for(let n=1;n<timings.length;n++)if(elapsed>=timings[n])k=n;
    frame(i,k);if(k<timings.length-1)after(step,Math.max(0,timings[k+1]-elapsed));
   }
   step();
 }
 function mode(g){end();if(window.MoneyBattleMenu?.ownsHomeSelect())return;state='mode';ownUI();ov.className='on mode';g.Sfx.playUI?.('shutter',.52);after(end,780)}
 function clash(g){
   end();ownUI();state='clash';clashes++;startAt=performance.now();const token=generation;
   ov.className='on clash';root.classList.add('mb71-covered');
   const roles=stageNames.map(t=>g.CHARS[g.S.chars[t]]);
   roles.forEach((c,i)=>{
    const title=ov.querySelector('.mb71-title.'+stageNames[i]);
    title.querySelector('.name').textContent=c?.[g.S.lang]?.name||'—';
    title.querySelector('.en').textContent=g.S.lang==='zh'?(c?.en?.name||''):(c?.zh?.name||'');
    actors[i].style.visibility='hidden';
    load(c,i).then(a=>{
     if(token!==generation||state!=='clash')return;if(!a){missing++;return;}
     assets[i]=a;const node=actors[i].firstElementChild;
     node.style.backgroundImage='url("'+a.im.src+'")';node.style.backgroundSize=a.n*100+'% 100%';
     layout();actors[i].style.visibility='visible';scheduleActor(i,token);
    });
   });
   after(()=>{actors.forEach(a=>a.classList.add('strike'))},300);
   // The SAME callback triggers the logo's explosion and one (and only one) bass blast.
   after(()=>{if(token!==generation||state!=='clash'||revealing)return;box.classList.add('impact');impacts++;g.Sfx.playUI?.('vs-boom',.90)},CLASH_AT);
 }
 function reveal(){
   if(state!=='clash'||revealing)return;revealing=true;ov.classList.add('revealing');root.classList.remove('mb71-covered');
   after(end,350);
 }
 function sync(){
   try{
    const g=window.__game;if(!g)return;const s=g.S,screen=s.screen;
    if(screen!==lastScreen){
      if(screen==='select'&&!s.starting){mode(g);pickKey='';warm(g,true);}
      else if(screen==='fight'&&state==='clash')reveal();
      else if(state)end();
      if(screen!=='select'){clearTimeout(warmTimer);warmToken++;pickKey=''}
      lastScreen=screen;lastStarting=false;
    }
    if(screen==='select'){
      if(s.starting&&!lastStarting)clash(g);
      else if(!s.starting&&lastStarting){end();pickKey=''}
      if(!s.starting)warm(g);
      lastStarting=!!s.starting;
    }
    if(state)ownUI(); // if VFX loaded late, suppress only its old UI transition while owned.
    if(screen==='fight'){
      if(roundRef!==s.order){roundRef=s.order;readyAt=null}
      if(s.intro&&s.countdown===0&&s.openingCountdownAt!=null&&readyAt===null&&!s.paused){
       readyAt=true;readyCues++;g.Sfx.playAnnouncer?.('ready');
      }
    }else {roundRef=null;readyAt=null}
   }catch(e){fault=String(e);end()}
 }
 // Menu-polish buttons do not use data-act. No double-play on rows forwarding to existing buttons.
 document.addEventListener('click',e=>{if(e.target.closest?.('#mbm-gear,#mbm-modal button,#mbm-panel [data-k="install"],#mbm-panel [data-k="audio"]')){window.__game?.Sfx.playUI?.('click',.60)}},true);
 addEventListener('resize',()=>{if(typeof ResizeObserver!=='function')rootSize={w:innerWidth,h:innerHeight};layout()},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state){end();lastStarting=!!window.__game?.S.starting}});
 addEventListener('pagehide',()=>{clearTimeout(warmTimer);warmToken++;end()});
 const api=Object.freeze({version:VERSION,sync,audit:()=>({version:VERSION,state,clashes,impacts,readyCues,missing,prepares,cacheSize:cache.size,fault,uiOwned:!!ownedUI,...window.__game?.Sfx.openingAudit?.()})});
 window.MoneyBattleArcade=api;
 function attach(){const g=window.__game;if(!g){setTimeout(attach,80);return}g.ArcadeUI=api;sync();const preload=()=>g.Sfx.primeOpening?.();if(window.requestIdleCallback)requestIdleCallback(preload,{timeout:1200});else setTimeout(preload,600)}
 attach();
})();
