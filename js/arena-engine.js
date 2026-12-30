/* Money Battle V7.0 — Pixel Battle Arena
 * Visual layer only. Reads agreed round/roster from __game; never writes gameplay
 * state, patches handlers, blocks intro, changes audio, or sends network messages.
 */
(() => {
 'use strict';
 const VERSION='7.0.0';
 const ASSET_ROOT=new URL('../arenas/',document.currentScript.src);
 const scenes=Object.freeze([
  {id:'money-street',zh:'财富夜市',en:'MONEY STREET',accent:'#ffd56b',floor:.833,align:.80,desc:'灯笼暖光 · 蒸汽 · 夜市街景',match:['ah-chye','penny']},
  {id:'stock-exchange',zh:'金融交易所',en:'STOCK EXCHANGE',accent:'#78f4da',floor:.83,align:.75,desc:'行情灯带 · 行情屏光点 · 金属交易大厅',match:['boss-lim','budget-queen']},
  {id:'skyline-rooftop',zh:'城市天台',en:'SKYLINE ROOFTOP',accent:'#ffd091',floor:.83,align:.65,desc:'晚霞 · 远处城市灯火 · 飞鸟',match:['startup-kid','mr-worker']},
  {id:'cyber-vault',zh:'防骗基地',en:'CYBER VAULT',accent:'#66deff',floor:.83,align:.77,desc:'扫描光束 · 服务器灯 · 电子粒子',match:['scam-buster','boxing-kangaroo']},
  {id:'golden-heaven',zh:'财神殿',en:'GOLDEN HEAVEN',accent:'#ffe581',floor:.83,align:.77,desc:'金光 · 祥云 · 神圣光点',match:['money-god','greedy-bear']},
  {id:'millionaire-empire',zh:'百万帝国',en:'MILLIONAIRE EMPIRE',accent:'#ffe5a3',floor:.83,align:.77,desc:'钻石闪光 · 金色光点 · 奢华都市',match:['mr-million','rich-auntie']}
 ].map(s=>Object.freeze({...s,match:Object.freeze(s.match)})));

 // All participants already receive identical deck + character IDs, including
 // late spectators (net.js sync). No locale, timestamps, RNG, or localStorage.
 function pickFor(deck,chars){
  if(!Array.isArray(deck)||!deck.length||!Array.isArray(chars))return null;
  let h=2166136261;
  for(const v of [JSON.stringify(chars),...deck.map(q=>JSON.stringify([q.id,q.a]))]){
   for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);
   h=Math.imul(h^124,16777619);
  }
  const secret=chars.includes('money-god'),million=chars.includes('mr-million');
  if(secret&&million)return scenes[4+(h>>>0)%2].id;
  if(secret)return 'golden-heaven';
  if(million)return 'millionaire-empire';
  return scenes[(h>>>0)%scenes.length].id;
 }
 const st=document.getElementById('stage'),fight=document.getElementById('scr-fight'),select=document.getElementById('scr-select');
 if(!st||!fight||!select)return;
 const make=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;e.setAttribute('aria-hidden','true');return e};
 const art=make('canvas','mb-arena-base'),floor=make('canvas','mb-arena-floor'),motes=make('canvas','mb-arena-motes'),label=make('div','mb-arena-label');
 const en=make('span','en'),zh=make('span','zh');label.append(en,zh);
 const world=st.querySelector(':scope > .mb-camera-world')||st;
 world.prepend(art,floor,motes);st.prepend(label);
 const ctx=art.getContext('2d'),g=floor.getContext('2d'),ambient=motes.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const portrait=matchMedia('(max-width:820px) and (orientation:portrait)');
 const images=new Map();const MAX_IMAGES=2;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 let current=null,roundRef=null,roundChars='',wanted=null,pending=false,token=0,frame=0,drawn=0,fault=null,preloadFault=null;
 let origin=performance.now(),lastState=0,size={w:0,h:0,ground:0},paintKey='',raf=0,watchId=0,dirty=true,lastFoot='',geometryReads=0;
 const covered=()=>fight.dataset.mb73Result==='1';
 const visible=()=>!fight.hidden&&!document.hidden&&!covered();
 function trim(){for(const id of images.keys()){if(images.size<=MAX_IMAGES)break;if(id!==wanted&&id!==current?.id)images.delete(id)}}
 function get(id){
  if(images.has(id)){const p=images.get(id);images.delete(id);images.set(id,p);return p}
  const p=new Promise((ok,no)=>{
   const im=new Image();im.decoding='async';im.onload=()=>ok(im);im.onerror=()=>no(new Error('Arena image unavailable: '+id));
   im.src=new URL(id+'/stage.webp?v='+VERSION,ASSET_ROOT).href;
  });images.set(id,p);
  p.catch(()=>{if(images.get(id)===p)images.delete(id)});
  trim();return p;
 }
 function crop(c,im,sx,sy,sw,sh,dx,dy,dw,dh,ax=.5,ay=.5){
  if(sw<=0||sh<=0||dw<=0||dh<=0)return;
  const scale=Math.max(dw/sw,dh/sh),cw=dw/scale,ch=dh/scale;
  c.drawImage(im,sx+(sw-cw)*ax,sy+(sh-ch)*ay,cw,ch,dx,dy,dw,dh);
 }
 function hideSurface(){
  delete st.dataset.arena;delete st.dataset.arenaFinisher;delete st.dataset.arenaPaused;
  st.style.removeProperty('--arena-label');label.classList.remove('show');paintKey='';
 }
 function paint(){
  if(!current?.im||!visible()||!ctx||!g||!ambient)return false;
  const footValue=st.style.getPropertyValue('--mb-portrait-foot');
  if(!dirty&&paintKey&&footValue===lastFoot)return true;
  dirty=false;lastFoot=footValue;geometryReads++;const r=st.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(w<2||h<2){dirty=true;return false;}
  const foot=parseFloat(footValue)||Math.round(h*.13);
  const ground=Math.round(Math.min(h*.28,Math.max(h*.13,portrait.matches?foot+10:h*.15)));
  const key=[current.id,w,h,ground].join(':');if(paintKey===key)return true;
  size={w,h,ground};const sky=h-ground;
  art.width=w;art.height=sky;art.style.height=sky+'px';floor.width=w;floor.height=ground;floor.style.height=ground+'px';
  motes.width=Math.ceil(w/2);motes.height=Math.ceil(h/2);
  ctx.imageSmoothingEnabled=false;g.imageSmoothingEnabled=false;
  const im=current.im,sw=im.naturalWidth,sh=im.naturalHeight,split=Math.round(sh*current.floor);
  ctx.fillStyle='#101725';ctx.fillRect(0,0,w,sky);g.fillStyle='#101725';g.fillRect(0,0,w,ground);
  crop(ctx,im,0,0,sw,split,0,0,w,sky,.5,current.align);
  crop(g,im,0,split,sw,sh-split,0,0,w,ground,.5,.08);
  ctx.fillStyle=current.id==='golden-heaven'?'#1a10272c':'#07101f25';ctx.fillRect(0,0,w,sky);
  g.fillStyle='#07101f25';g.fillRect(0,0,w,ground);g.fillStyle='#070d194a';g.fillRect(0,0,w,1);
  paintKey=key;drawn++;st.dataset.arena=current.id;return true;
 }
 function safePaint(){try{return paint()}catch(e){fault=String(e);current=null;hideSurface();return false}}
 // Deterministic decorative particles; no Math.random calls or shared game RNG.
 function rand(i,s=1){const n=Math.sin(i*91.723+s*31.273)*43758.5453;return n-Math.floor(n)}
 const mod=(a,b)=>((a%b)+b)%b;
 function px(ctx,x,y,w,h,color,alpha=1){if(alpha<=0)return;ctx.globalAlpha=clamp(alpha,0,1);ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
 function glint(ctx,x,y,color,power=.8,big=false){px(ctx,x,y,1,1,'#fff8df',power);px(ctx,x-1,y,3,1,color,power*.8);px(ctx,x,y-1,1,3,color,power*.8);if(big){px(ctx,x-2,y,5,1,color,power*.55);px(ctx,x,y-2,1,5,color,power*.55)}}
 function mist(ctx,x,y,color,alpha,r){
  px(ctx,x-2*r,y,4*r,1*r,color,alpha*.52);px(ctx,x-r,y-r,3*r,1*r,color,alpha*.68);px(ctx,x-3*r,y+r,5*r,1*r,color,alpha*.44);px(ctx,x-2*r,y+2*r,2*r,1*r,color,alpha*.28);
 }

 function loop(now){
  raf=0;if(!visible()||!current||!st.dataset.arena)return;
  raf=requestAnimationFrame(loop);
  if(now-lastState<33)return;lastState=now;
  const S=window.__game?.S;
  const paused=!!S?.paused;
  const pausedValue=paused?'1':'0';if(st.dataset.arenaPaused!==pausedValue)st.dataset.arenaPaused=pausedValue;
  const finisher=!!st.querySelector('.fighter[data-pose="special"]');
  const v=finisher?'1':'0';if(st.dataset.arenaFinisher!==v)st.dataset.arenaFinisher=v;
  if(S?.openingCountdownAt!=null||!S?.intro)label.classList.remove('show');
  const c=ambient,w=motes.width,h=motes.height,sky=h-size.ground/2;
  if(!c||paused)return;
  c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
  if(reduced.matches)return;
  const t=(now-origin)/1000,ctx=c;
  let id=current.id;
  if(id==='money-street'){
   for(const side of [.12,.84])for(let i=0;i<6;i++){const p=mod(t*.48+i/6,1),x=w*side+Math.sin(p*6+i)*3;mist(ctx,x,sky*(.90-p*.31),'#e6dacf',(1-p)*.32,1+Math.floor(p*2))}
   for(let i=0;i<22;i++){const x=w*rand(i,2),y=sky*(.07+rand(i,3)*.63),pulse=Math.max(0,Math.sin(t*2.3+i*1.7))**6;glint(ctx,x,y,'#ffc656',pulse*.6,i%7===0)}
  }else if(id==='stock-exchange'){
   for(let i=0;i<24;i++){const x=mod(i*w/22+t*15,w),y=sky*(.13+Math.floor(rand(i,4)*4)*.017),alpha=.23+.26*rand(i,9);px(ctx,x,y,2+(i%4===0?2:0),1,i%6===0?'#d6af54':'#75f2c6',alpha)}
   for(let i=0;i<16;i++){const x=w*(.07+.86*rand(i,1)),y=sky*(.2+.61*rand(i,21)),p=Math.max(0,Math.sin(t*1.8+i*2.3))**12;px(ctx,x,y,2,1,'#7efade',p*.65)}
  }else if(id==='skyline-rooftop'){
   for(let i=0;i<5;i++){const x=mod(rand(i,8)*w+t*(2+i*.28),w+35)-18;mist(ctx,x,sky*(.08+i*.063),'#f5c09b',.22,2+i%2)}
   for(let i=0;i<7;i++){const x=mod(t*12+i*17,w+20)-10,y=sky*.19+Math.sin(i*2+t*3)*3;px(ctx,x,y,2,1,'#211c3c',.8);px(ctx,x-1,y+(Math.sin(t*8+i)>0?-1:1),1,1,'#211c3c',.8);px(ctx,x+2,y+(Math.sin(t*8+i)>0?-1:1),1,1,'#211c3c',.8)}
   for(let i=0;i<22;i++){const p=Math.max(0,Math.sin(i*2+t*.7))**16;px(ctx,w*rand(i,2),sky*(.24+rand(i,5)*.57),1,2,'#fff0ba',p*.55)}
  }else if(id==='cyber-vault'){
   const y=sky*(.12+.66*mod(t*.26,1));px(ctx,w*.23,y,w*.54,1,'#80f6ff',.35);px(ctx,w*.23,y-1,w*.54,1,'#43b9ff',.12);
   for(let i=0;i<34;i++){const x=(i%2===0?.04+.19*rand(i,2):.77+.19*rand(i,2))*w,y=sky*(.12+.77*rand(i,5)),p=Math.max(0,Math.sin(t*4+i*4.1));px(ctx,x,y,2,1,i%5===0?'#c2a7ff':'#69faff',.1+p*.57)}
   for(let i=0;i<7;i++){const x=w*rand(i,9),p=mod(t*.25+rand(i,5),1);px(ctx,x,sky*(1-p),1,2,'#79bafa',(1-p)*.34)}
  }else if(id==='golden-heaven'){
   for(let i=0;i<8;i++){const x=mod(w*rand(i,7)+t*(5+i*.35),w+30)-15,y=sky*(.79+rand(i,4)*.19);mist(ctx,x,y,'#f7d79a',.19+rand(i,3)*.11,2+i%3)}
   for(let i=0;i<28;i++){const p=mod(t*(.14+rand(i,12)*.17)+rand(i,1),1),x=w*rand(i,6)+Math.sin(t+i)*3,y=sky*(.94-p*.86);glint(ctx,x,y,'#ffe27b',Math.sin(p*Math.PI)*(.2+.55*rand(i,3)),i%8===0)}
  }else{
   for(let i=0;i<22;i++){const x=w*(.06+.88*rand(i,3)),y=sky*(.13+.69*rand(i,6)),p=Math.max(0,Math.sin(t*1.6+i*2.1))**15;glint(ctx,x,y,'#ffd58a',p*.9,i%3===0)}
   for(let i=0;i<12;i++){const p=mod(t*.15+rand(i,2),1),x=w*rand(i,14)+Math.sin(i+t)*3,y=sky*(.08+p*.9);px(ctx,x,y,1,1,'#fff1b2',Math.sin(p*Math.PI)*.52)}
  }

  ctx.globalAlpha=1;frame++;
 }
 function runFrames(){if(!raf&&visible()&&current&&st.dataset.arena)raf=requestAnimationFrame(loop)}
 function stopFrames(){if(raf)cancelAnimationFrame(raf);raf=0}
 function clearRound(){
  token++;pending=false;roundRef=null;roundChars='';wanted=null;current=null;stopFrames();hideSurface();
  // Release backing canvases when not in battle; keep at most two decoded assets for rematch.
  for(const c of [art,floor,motes]){c.width=1;c.height=1}
  size={w:0,h:0,ground:0};dirty=true;trim();
 }
 function ids(game){return ['L','R'].map(t=>game.CHARS[game.S.chars[t]]?.id||'')}
 function activate(deck,chars,id){
  const t=++token;roundRef=deck;roundChars=chars.join('|');wanted=id;pending=true;current=null;fault=null;
  stopFrames();hideSurface();
  const s=scenes.find(x=>x.id===id);
  get(id).then(im=>{
   if(t!==token||fight.hidden)return;
   pending=false;current={...s,im};origin=performance.now();lastState=0;
   st.style.setProperty('--arena-label',s.accent);
   en.textContent=s.en;zh.textContent=s.zh;
   const S=window.__game?.S;
   if(safePaint()){
    // A short, non-blocking label during the existing intro; never overlaps 3-2-1.
    if(S?.intro&&S.openingCountdownAt==null){label.classList.remove('show');void label.offsetWidth;label.classList.add('show')}
    runFrames();
   }
   trim();
  }).catch(e=>{if(t!==token)return;pending=false;fault=String(e);current=null;hideSurface();console.warn('[Money Battle Arena]',fault)});
 }
 let warmedDeck=null,warmedChars='';
 function check(){
  const game=window.__game;if(!game?.S||!game.CHARS?.length)return;
  if(!game.Arena)game.Arena=api;
  const S=game.S;
  if(!fight.hidden&&S.screen==='fight'&&S.phase!=='idle'){
   if(covered()){stopFrames();return}
   if(roundRef!==S.order||roundChars!==ids(game).join('|')){
    const chars=ids(game),id=S.match?.arena||pickFor(S.order,chars);if(id&&current?.id===id){roundRef=S.order;roundChars=chars.join('|');safePaint();runFrames()}else if(id)activate(S.order,chars,id);
   }else if(current){safePaint();runFrames()}
  }else{
   if(roundRef||current||pending)clearRound();
   // Kick off exactly one image request during the original preparation window.
   if(!select.hidden&&S.screen==='select'&&S.starting){
    const chars=ids(game),k=chars.join('|');
    if(warmedDeck!==S.order||warmedChars!==k){
     warmedDeck=S.order;warmedChars=k;const id=S.match?.arena||pickFor(S.order,chars);
     if(id){preloadFault=null;get(id).catch(e=>{preloadFault=String(e)})}
    }
   }
  }
 }
 function guardedCheck(){try{check()}catch(e){fault=String(e);clearRound();console.warn('[Money Battle Arena]',fault)}}
 function screenChanged(){
  dirty=true;if(covered())stopFrames();
  guardedCheck();
  if(!fight.hidden||!select.hidden){if(!watchId)watchId=setInterval(guardedCheck,150)}
  else if(watchId){clearInterval(watchId);watchId=0}
 }
 const api=Object.freeze({version:VERSION,scenes,pickFor,
  audit:()=>({version:VERSION,scene:current?.id||null,expected:wanted,pending,fallback:!!wanted&&!st.dataset.arena,
   dimensions:{...size},frame,drawn,active:!!st.dataset.arena,asset:current?.im?[current.im.naturalWidth,current.im.naturalHeight]:null,
   cached:images.size,covered:covered(),drawing:!!raf,geometryReads,reducedMotion:reduced.matches,fault,preloadFault})});
 window.MoneyBattleArena=api;
 let lastVisibility='';const observer=new MutationObserver(()=>{const key=[fight.hidden,select.hidden,covered()].join('|');if(key!==lastVisibility){lastVisibility=key;screenChanged()}});observer.observe(fight,{attributes:true,attributeFilter:['hidden','data-mb73-result']});observer.observe(select,{attributes:true,attributeFilter:['hidden']});
 if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>{dirty=true;if(safePaint())runFrames()});ro.observe(st)}
 addEventListener('resize',()=>{dirty=true;if(safePaint())runFrames()},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFrames();else{guardedCheck();runFrames()}});
 addEventListener('pageshow',screenChanged);
 lastVisibility=[fight.hidden,select.hidden,covered()].join('|');screenChanged();
 // Boot loads roster asynchronously. Attach the optional diagnostic without changing the existing API.
 let n=0;const attachTimer=setInterval(()=>{if(window.__game){if(!window.__game.Arena)window.__game.Arena=api;clearInterval(attachTimer)}else if(++n>=100)clearInterval(attachTimer)},100);
})();
