/* Money Battle V8.1 — C+ menu artwork and owner-approved T1 impact slash.
 * Scope: only the three home menu actions and their immediate exit overlay only.
 * Does not alter match state, input rules elsewhere, room messages, combat, audio assets,
 * question review, or teacher permissions. The original action is invoked exactly once.
 */
(()=>{
'use strict';
const VERSION='8.3.3',root=document.getElementById('game'),menu=document.getElementById('scr-menu');
if(!root||!menu)return;
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),coarse=matchMedia('(pointer:coarse)');
const MOTION_KEY='mb.menu.motion.v1',MODES=['system','full','gentle'];
let preference='system';
try{const saved=localStorage.getItem(MOTION_KEY);if(MODES.includes(saved))preference=saved}catch(_){}
const gentle=()=>preference==='gentle'||(preference==='system'&&reduced.matches);
function motionPreference(){return preference}
function setMotion(value){
 if(!MODES.includes(value))return preference;
 preference=value;try{localStorage.setItem(MOTION_KEY,value)}catch(_){}
 return preference;
}
const counters={activated:0,committed:0,slashes:0,ignored:0,skipped:0,pressPaints:0,releases:0,hapticRequests:0,cancelled:0};
let job=null,sequence=0,mounted=false,fault=null,lastAction=null,lastHaptic='not-requested',lastPressAudio=null,lastSlashAudio=null,lastSkip=null;
const PRESS=175,COVER=560,TOTAL=1100;
// Original pixel art render, two separate layers so the cap actually moves into its socket.
const W=96,H=96,colors={
 red:{shadow:'#421321',side:['#4d1023','#76162a','#a52030','#c93237','#e0423b'],cap:['#7e1529','#af2132','#d92b36','#f2463d','#ff6550','#ff936b','#ffd5ad'],ring:'#ff795a',symbol:'#fff1ce'},
 blue:{shadow:'#0b224c',side:['#102751','#174071','#185d9a','#247cc1','#349fe4'],cap:['#173f83','#2055a0','#2475c5','#309be8','#62bafa','#93dcff','#cbf6ff'],ring:'#71d6ff',symbol:'#e2f9ff'}
};
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const pixelFont={V:['10001','10001','10001','10001','10001','01010','00100'],S:['01111','10000','10000','01110','00001','00001','11110'],L:['10000','10000','10000','10000','10000','10000','11111'],I:['111','010','010','010','010','010','111'],N:['10001','11001','11001','10101','10011','10011','10001'],K:['10001','10010','10100','11000','10100','10010','10001']};
function stencil(ctx,text,y,fill,shadow){const pats=[...text].map(ch=>pixelFont[ch]);let width=pats.reduce((t,p)=>t+p[0].length+1,0)-1,scale=text==='VS'?3:2,x0=Math.round((W-width*scale)/2);function paint(offset,color){ctx.fillStyle=color;let x=x0;for(const p of pats){p.forEach((r,iy)=>[...r].forEach((v,ix)=>{if(v==='1')ctx.fillRect(x+ix*scale+offset,y+iy*scale+offset,scale,scale)}));x+=(p[0].length+1)*scale}}paint(1,shadow);paint(0,fill);}
function paintLayer(canvas,kind,part){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,W,H);
 const p=colors[kind],pix=ctx.createImageData(W,H);
 const rgb=c=>{const n=parseInt(c.slice(1),16);return [n>>16,(n>>8)&255,n&255]};
 const cache={};function set(x,y,col){if(!col)return;const i=(y*W+x)*4,r=cache[col]??(cache[col]=rgb(col));pix.data.set(r,i);pix.data[i+3]=255;}
 const d=(x,y,cx,cy,rx,ry)=>Math.hypot((x-cx)/rx,(y-cy)/ry);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let c=null;
  if(part==='socket'){
   if(d(x,y,48,53,45,40)<=1)c='#060710';
   let r=d(x,y,48,47,45,41),a=Math.atan2((y-47)/41,(x-48)/45);
   if(r<=1){
    const light=(-Math.cos(a)-Math.sin(a))*.5;
    if(r>.962)c='#0a0e1a';
    else if(r>.908)c=light>.24?'#7e8da5':light>-.02?'#455772':'#27334a';
    else if(r>.842)c=light>.28?'#c1c6c8':light>0?'#8293a9':light>-.36?'#4f627e':'#27374f';
    else if(r>.792)c=light>.30?'#556b87':'#131d2d';
    else if(r>.756)c=(Math.abs(a+1.0)<.75||Math.abs(a-2.1)<.66)?p.ring:'#3f4b60';
    else if(r>.69)c='#080b16';
    else c='#111827';
   }
   // small radial fasteners set into the outer ring, pixel-sharp.
   for(const [cx,cy] of [[21,21],[75,21],[21,74],[75,74]]){if(Math.abs(x-cx)<=2&&Math.abs(y-cy)<=2){c=x===cx&&y===cy?'#151f32':y<cy?'#929caf':'#39495f'}}
  }else {
   let s=d(x,y,48,49,36,32);
   if(s<=1){
    const q=clamp(Math.floor((1-Math.abs(x-38)/42)*p.side.length),0,p.side.length-1);
    c=s>.965?'#100c18':p.side[q];
    if(y>71)c=p.side[Math.max(0,q-2)];
   }
   let r=d(x,y,48,41,36,32),ang=Math.atan2((y-41)/32,(x-48)/36),light=(-Math.cos(ang)-Math.sin(ang))*.5;
   if(r<=1){
    if(r>.97)c='#160d1a';
    else if(r>.91)c=light>.27?p.cap[6]:light>-.08?p.cap[4]:p.side[2];
    else if(r>.86)c=light>.1?p.cap[5]:p.cap[2];
    else{
      const r2=d(x,y,39,30,57,54);
      const idx=clamp(Math.floor((1-r2)*6.2)+1,0,6);
      c=p.cap[idx]; 
      // darken lower rim slightly for perceptual volume and a machined inset groove.
      if(r>.76&&y>48)c=p.cap[Math.max(1,idx-1)];
    }
   }
  }
  set(x,y,c)
 }
 ctx.putImageData(pix,0,0);
 if(part==='cap'){
  // Specular pixel steps — no smooth outlines, same discrete pixel art as the characters.
  ctx.fillStyle=p.cap[6];ctx.fillRect(25,21,11,2);ctx.fillRect(23,23,9,2);ctx.fillRect(21,25,5,2);ctx.fillRect(20,27,3,3);
  ctx.fillStyle=p.cap[5];ctx.fillRect(63,61,7,2);ctx.fillRect(60,63,7,2);
  stencil(ctx,kind==='blue'?'LINK':'VS',kind==='blue'?34:30,p.symbol,p.shadow);
 }
}
const make=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n};
const decor=(tag,cls)=>{const n=make(tag,cls);n.setAttribute('aria-hidden','true');return n};
let overlay;
function mount(){
 if(getComputedStyle(root).getPropertyValue('--mb81-menu-css').trim()!=='1'){fault='menu CSS unavailable; legacy menu retained';return}
 const card=menu.querySelector('.menuCard'),local=card?.querySelector('[data-act=local]'),online=card?.querySelector('[data-act=online]'),teacher=card?.querySelector('[data-act=teacher]');
 if(!local||!online||!teacher)return;
 const original=[local,online,teacher].map(b=>({b,cls:b.className,children:[...b.childNodes],key:b.getAttribute('data-t')}));
 const board=make('div','mb81-console');overlay=decor('div','');overlay.id='mb81-slash';
 overlay.innerHTML='<div class="mb81-shield"></div><div class="mb81-lines"></div><div class="mb81-ring"></div><div class="mb81-flash"></div><div class="mb81-cut"></div>';
 try{
  // Render artwork before moving live button nodes, so a Canvas failure leaves legacy UI.
  const built=[local,online].map((b,i)=>{
   const trigger=decor('span','mb81-trigger'),socket=decor('canvas','mb81-socket'),cap=decor('canvas','mb81-cap'),halo=decor('span','mb81-halo'),burst=decor('span','mb81-burst');
   for(const cv of [socket,cap])cv.width=cv.height=96;
   paintLayer(socket,i?'blue':'red','socket');paintLayer(cap,i?'blue':'red','cap');
   for(const angle of [-160,-130,-100,-70,-40,-13,18,50,83,115,146,174]){const ray=make('i','');ray.style.setProperty('--angle',angle+'deg');burst.append(ray)}
   trigger.append(socket,halo,cap,burst);
   const leds=decor('span','mb81-leds');for(let k=0;k<3;k++)leds.append(make('i',''));
   return {b,trigger,leds,copy:make('span','mb81-copy'),edge:decor('span','mb81-edge'),point:decor('span','mb81-hardpoint')};
  });
  card.insertBefore(board,local);
  for(const x of built){const {b,trigger,leds,copy,edge,point}=x;b.classList.add('mb81-mode');copy.append(...b.childNodes);b.append(edge,point,trigger,copy,leds);board.append(b)}
  // Keep the translation key on a child, otherwise render() replaces decorative children.
  const label=make('span','mb81-label');label.dataset.t=teacher.dataset.t||'modeTeacher';label.textContent=teacher.textContent;
  teacher.removeAttribute('data-t');teacher.classList.add('mb81-teacher');
  teacher.replaceChildren(decor('span','mb81-statusdot'),label,decor('span','mb81-chevron'));
  root.append(overlay);root.classList.add('mb81-menu-ready');mounted=true;
 }catch(e){
  fault=String(e);
  for(const x of original){x.b.className=x.cls;x.b.replaceChildren(...x.children);if(x.key!==null)x.b.setAttribute('data-t',x.key)}
  card.insertBefore(local,teacher);card.insertBefore(online,teacher);board.remove();overlay.remove();root.classList.remove('mb81-menu-ready');
 }
}
function game(){return window.__game}
function usable(){return mounted&&!document.hidden&&overlay&&getComputedStyle(overlay).position==='absolute'}
function delay(j,fn,ms){const id=setTimeout(()=>{if(job===j)fn()},ms);j.timers.push(id)}
// During this short home transition only, advance the CSS animations by rendered
// frames. A stalled phone must not jump from press to a black screen without
// ever showing the spark or shake. No layout read / loop when the menu is idle.
function collectVisual(nodes){
 const all=[];
 for(const n of nodes)for(const a of n?.getAnimations?.()||[]){
  if(!/^mb(?:81|833)-/.test(a.animationName||''))continue;
  try{a.pause();a.currentTime=0;all.push(a)}catch(_){}
 }
 return all;
}
function visualClock(j,duration,animations,tick,finish){
 let ended=false,last=null,elapsed=0,frame=0;
 const complete=(watchdog=false)=>{if(ended||job!==j)return;ended=true;cancelAnimationFrame(frame);finish(watchdog)};
 const draw=now=>{
  if(job!==j||ended)return;
  if(last!==null)elapsed=Math.min(duration,elapsed+Math.min(95,Math.max(0,now-last)));
  last=now;
  for(const a of animations){try{a.currentTime=elapsed}catch(_){}}
  tick(elapsed);
  if(elapsed>=duration)complete();
  else {frame=requestAnimationFrame(draw);j.frame=frame;}
 };
 frame=requestAnimationFrame(draw);j.frame=frame;
 // Fail open if the browser stops delivering frames despite a visible document.
 delay(j,()=>{if(!ended){for(const a of animations)try{a.currentTime=duration}catch(_){};tick(duration,true);complete(true)}},duration+4300);
}
function cleanup(j=job){
 if(!j||job!==j)return;
 j.timers.forEach(clearTimeout);cancelAnimationFrame(j.frame||0);
 j.button?.classList.remove('pressed','fire');menu.classList.remove('mb81-impact-shake');overlay.className='';
 root.classList.remove('mb81-transition-active','mb81-touch','mb81-gentle');job=null;
}
function commit(j){
 if(job!==j||j.committed||!j.perform)return;
 if(game()?.S?.screen!=='menu'){cleanup(j);return}
 j.committed=true;counters.committed++;
 try{j.perform()}catch(e){fault=String(e);console.error('[Money Battle menu action]',e);cleanup(j)}
}
function haptic(j,e){
 if(!j.touch||!e?.isTrusted){lastHaptic='not-requested';return}
 if(typeof navigator.vibrate!=='function'){lastHaptic='unavailable';return}
 // Invoke only in the trusted release event. Android may decline in system silent/DND.
 try{const accepted=navigator.vibrate(j.gentle?18:[28,200,42]);counters.hapticRequests++;lastHaptic=accepted?'requested':'declined'}catch(_){lastHaptic='declined'}
}
function pressSound(j){
 if(j.played||job!==j)return;
 const sfx=game()?.Sfx,started=performance.now();
 const attempt=()=>{
  if(job!==j||j.played)return;
  // The audio gesture listener runs in capture on touchend/pointerup. Wait briefly
  // for AudioContext.resume(), not for a download, and never play the cue twice.
  if(sfx?.openingAudit?.().context!=='running'&&!sfx?.muted?.()&&performance.now()-started<140){delay(j,attempt,24);return}
  j.played=true;
  try{if(sfx?.playHomeUI)lastPressAudio=sfx.playHomeUI('mode',j.touch ? .90 : .75);else{j.play();lastPressAudio='legacy'}}catch(e){fault=String(e)}
 };
 attempt();
}
function cue(j){try{
 const sfx=game()?.Sfx;
 lastSlashAudio=sfx?.playHomeUI?sfx.playHomeUI('shutter',j.touch ? .72 : .52):sfx?.playUI?.('shutter',.52);
}catch(_){}}
function launch(j){
 if(job!==j)return;
 try{
  const r=root.getBoundingClientRect(),hit=(j.button?.querySelector('.mb81-trigger')||j.button)?.getBoundingClientRect();
  const x=hit&&hit.width?hit.left+hit.width/2-r.left:r.width/2,y=hit&&hit.height?hit.top+hit.height/2-r.top:r.height/2;
  overlay.style.setProperty('--cx',Math.min(r.width,Math.max(0,x))+'px');overlay.style.setProperty('--cy',Math.min(r.height,Math.max(0,y))+'px');
  // Keep the input shield active across the transition reset.
  overlay.className='run block press-only';void overlay.offsetWidth;
  overlay.className='run block';
  if(!j.gentle){menu.classList.remove('mb81-impact-shake');void menu.offsetWidth;menu.classList.add('mb81-impact-shake')}
  counters.slashes++;cue(j);
  // Pause only these local CSS animations; other game/idle animations are not touched.
  const animation=collectVisual([...overlay.children,menu]);
  let covered=false,revealed=false;
  visualClock(j,j.gentle?400:TOTAL,animation,(ms,watchdog=false)=>{
   if(!covered&&ms>=(j.gentle?180:COVER)){covered=true;overlay.classList.add('covered');commit(j)}
   if(!watchdog&&!revealed&&ms>=(j.gentle?260:735)){revealed=true;overlay.classList.remove('covered')}
  },watchdog=>watchdog?delay(j,()=>cleanup(j),180):cleanup(j));
 }catch(e){fault=String(e);commit(j);cleanup(j)}
}
function release(j,e){
 if(job!==j||j.released)return;
 j.released=true;j.waitRelease=false;counters.releases++;
 haptic(j,e);pressSound(j);
 j.button.classList.remove('fire');void j.button.offsetWidth;j.button.classList.add('fire');
 const pressAnimations=collectVisual([...j.button.querySelectorAll('.mb81-burst i,.mb81-halo')]);
 let painted=false;
 visualClock(j,j.gentle?130:j.touch?230:PRESS,pressAnimations,()=>{
  if(!painted){painted=true;counters.pressPaints++;}
 },()=>{
  for(const a of pressAnimations)try{a.play()}catch(_){}
  j.button.classList.remove('pressed');launch(j);
 });
}
function activate(b,perform,play,input=null){
 if(!mounted||!b||!menu.contains(b)||!['local','online','teacher'].includes(b.dataset.act)||game()?.S?.screen!=='menu')return false;
 if(job?.home){counters.ignored++;return true}
 if(job)cleanup(job);
 if(!usable()){counters.skipped++;lastSkip=document.hidden?'hidden':'css';return false}
 const touch=input?.pointerType==='touch'||coarse.matches;
 const waitRelease=input?.type==='pointerdown'&&input?.pointerType==='touch';
 const j={id:++sequence,home:true,button:b,perform,play,committed:false,timers:[],frame:0,
  touch,gentle:gentle(),waitRelease,pointerId:input?.pointerId,released:false,played:false};
 job=j;counters.activated++;lastAction=b.dataset.act;lastHaptic='not-requested';lastPressAudio=null;lastSlashAudio=null;lastSkip=null;
 try{
  // The only action on touchstart is visible depression. The trusted touch release
  // unlocks iOS audio and grants Android vibration permission.
  b.classList.remove('fire');void b.offsetWidth;b.classList.add('pressed');
  root.classList.toggle('mb81-touch',touch);root.classList.toggle('mb81-gentle',j.gentle);
  root.classList.add('mb81-transition-active');
  overlay.className='block run press-only';overlay.style.setProperty('--cx','50%');overlay.style.setProperty('--cy','50%');
  if(!j.waitRelease)release(j,input);
  // A lost/cancelled pointer must not leave the menu blocked indefinitely.
  else delay(j,()=>{if(j.waitRelease){counters.cancelled++;cleanup(j)}},4000);
  return true;
 }catch(e){fault=String(e);commit(j);cleanup(j);return true}
}
document.addEventListener('pointerup',e=>{const j=job;if(j?.waitRelease&&e.pointerId===j.pointerId)release(j,e)},true);
document.addEventListener('touchend',e=>{const j=job;if(j?.waitRelease)release(j,e)},{capture:true,passive:true});
document.addEventListener('pointercancel',e=>{const j=job;if(j?.waitRelease&&e.pointerId===j.pointerId){counters.cancelled++;cleanup(j)}},true);
document.addEventListener('touchcancel',()=>{const j=job;if(j?.waitRelease){counters.cancelled++;cleanup(j)}},{capture:true,passive:true});
// Only the direct local home-to-select route already has a full-screen cover.
 // Every later select entry (join, rematch, etc.) uses the original V7.1 wipe.
function ownsHomeSelect(){return !!(job?.home&&job.committed&&lastAction==='local'&&game()?.S?.screen==='select')}
function settle(){if(job){const j=job;if(j.home&&!j.committed&&!j.waitRelease)commit(j);cleanup(j)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()});
reduced.addEventListener?.('change',()=>{if(preference==='system'&&reduced.matches)settle()});
addEventListener('pagehide',()=>cleanup());
mount();
const api=Object.freeze({version:VERSION,activate,ownsHomeSelect,motionPreference,setMotion,audit:()=>({version:VERSION,mounted,palette:'red-blue',transition:'impact-slash',motion:preference,systemReduced:reduced.matches,effectiveMotion:gentle()?'gentle':'full',hapticSupported:typeof navigator.vibrate==='function',lastHaptic,lastPressAudio,lastSlashAudio,lastSkip,active:!!job,lastAction,phase:job?(job.committed?'reveal':overlay?.classList.contains('press-only')?'press':'slash'):'idle',fault,...counters})});
window.MoneyBattleMenu=api;
function attach(){if(game()){game().MenuUI=api;return}setTimeout(attach,80)}
attach();
})();
