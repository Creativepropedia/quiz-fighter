// Money Battle V5.1 — additive visual-only bridge. V3.3 combat/audio behavior below stays intact.
// Optional assets are loaded in the background; the old spark is used if VFX is unavailable.
// No index.html, audio.js, game.js, net.js, roster or sprite changes.
(() => {
  try {
    if(typeof window==='undefined'||!document.head) return;
    const version='5.1';
    const url=p=>new URL(p+'?v='+((p==='js/vfx-engine.js'||p==='js/vfx-fallback.js')?(p==='js/vfx-engine.js'?'8.7.0':'8.7.0'):version),document.baseURI).href;
    const load=(path,done)=>{
      const n=document.createElement('script');n.src=url(path);n.async=true;
      if(done){n.onload=done;n.onerror=done;}
      document.head.appendChild(n);
    };
    const css=document.createElement('link');css.rel='stylesheet';css.href=url('css/vfx.css');document.head.appendChild(css);
    // If presets fail, the engine can still display a generic impact. Never block boot.
    load('effects/presets.js',()=>load('js/vfx-fallback.js',()=>load('js/vfx-engine.js')));
  } catch (_) { /* old V3.3 effects stay available */ }
})();
function emitCombatVfx(kind, from, to, hit, duration, cinematic=false) {
  try {
    const engine=typeof window!=='undefined'&&window.MoneyBattleVFX;
    if(!engine?.emit)return false;
    const dir=from==='L'?1:-1;
    const exact=Number.isFinite(hit.contactX)&&Number.isFinite(hit.contactY);
    const anchor={...hit,x:exact?hit.contactX:hit.x-dir*hit.w*.18,y:exact?hit.contactY:hit.y,exactContact:exact,ground:hit.ground??(hit.y+hit.h*.62)};
    return !!engine.emit(stage(),{kind,character:CHARS[S.chars[from]],dir,hit:anchor,
      attacker:point(from,.38),duration,cinematic,paused:()=>!!S.paused||S.screen!=='fight'});
  } catch (_) { return false; }
}
function emitTravelVfx(kind, from, start, dx, duration, cinematic=false) {
  try {
    const engine=typeof window!=='undefined'&&window.MoneyBattleVFX;
    if(!engine?.emit)return false;
    const chest={...start,y:start.y-start.h*.12,ground:start.y+start.h*.50};
    return !!engine.emit(stage(),{kind,character:CHARS[S.chars[from]],dir:from==='L'?1:-1,
      attacker:chest,hit:{...chest,x:chest.x+dx},duration,cinematic,paused:()=>!!S.paused||S.screen!=='fight'});
  } catch (_) {return false;}
}
function secretVfxRole(c) {return ['money-god','mr-million'].includes(String(c?.id||'').toLowerCase().trim().replace(/[ ._]+/g,'-'));}
function clearCombatVfx() {
  try { if(typeof window!=='undefined')window.MoneyBattleVFX?.clear(); } catch (_) {}
}
// ---------- 格斗动画 ----------
function pose(t, p, durationMs=0) { clearImpactHold(t); const f = fighter(t); poseEpoch[t]++; f.dataset.pose = p; Sprite.show(f, p, durationMs); signatureStrike(t,p,f); try { window.MoneyBattleAura?.pose(); } catch (_) {} }
function point(t, fy, bounds=null) { const s = bounds||stage().getBoundingClientRect(), r = cameraWorldRect(fighter(t),s); return { x:r.left - s.left + r.width / 2, y:r.top - s.top + r.height * fy, w:r.width, h:r.height }; }
function shake(px) {
  // Respect reduced-motion preference; camera-only transformation, no pose/time changes.
  try {if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;} catch(_){}
  // Only the camera's amplitude is responsive; preserve its original duration and attack poses.
  try {if(window.matchMedia?.('(max-width: 820px), (max-height: 520px)').matches){const r=stage().getBoundingClientRect();px=Math.min(px,Math.max(4,Math.min(8,r.width*.02,r.height*.04)));}} catch(_){}
  stage().animate([0, 1, 2, 3, 4, 5].map(i => ({ transform:i === 5 ? 'none' : `translate(${(i % 2 ? -1 : 1) * px}px,${(i % 3 - 1) * px * .6}px)` })), { duration:240, easing:'linear' }); }
function fx(cls, x, y, content, ms) {
  const n = document.createElement('div'); n.className = 'fx ' + cls;
  if (x !== null) { n.style.left = x + 'px'; n.style.top = y + 'px'; }
  if (content) n.innerHTML = content;
  // World impacts follow the same transform as both fighters. Text stays fixed.
  const host=n.classList.contains('spark')?(cameraWorld()||stage()):stage();
  host.appendChild(n); later(ms, () => n.remove()); return n;
}
function announce(content, cls) { fx('announce ' + (cls || ''), null, null, content, cls ? 1700 : 900); }
function clearEffects(keepCombat=false) {
  if(!keepCombat)try { window.MoneyBattleAura?.clear(); } catch (_) {}
  cameraStop();
  window.MoneyBattleRoundUI?.reset?.();
  if(!keepCombat) resetCombatTimeline();
  stage().classList.remove('mb72-hitstop');
  stopFinisherFlight();
  for(const anim of finisherStripAnims.splice(0))try{anim.cancel()}catch(_){}
  if(finisherTrace.last && !['completed','cancelled'].includes(finisherTrace.last.phase))finisherTrace.last.phase='cancelled';
  clearCombatVfx();
  S.fxTimers.forEach(clearTimeout); S.fxTimers = [];
  S.visualUntil = 0; S.koUntil = 0; S.koWinner = null;
  $$('.fx').forEach(n => n.remove());
  for (const t of TEAMS) { const f = fighter(t); f.getAnimations().forEach(a => a.cancel()); f.style.transform=''; pose(t, 'guard'); }
  stage().getAnimations().forEach(a => a.cancel());
}
const DASH_MS = 170;
// Cosmetic timeline only: no network messages, HP, answer clocks or result rules.
// V8.4.4: longer airborne arc, faster grounded settling. No new per-frame work.
const FINISHER = Object.freeze({finalHold:260, retreat:250, poseHold:65, flightScale:2.03, fallScale:1.08, recoveryRate:1.65,bannerMs:1100,koCueHold:1600});
// Measured from the unchanged 12 seven-cell down.png sheets. Conservative alpha
// envelope [left, right, highest airborne pixel] in source-cell coordinates.
// It lets narrow phones use transparent padding without shrinking any character.
// Custom/unknown sheets use the full action box instead.
const FINISHER_BOUNDS=Object.freeze({
 'ah-chye':[.004,.768,.077], 'boss-lim':[.013,.831,.247],
 'boxing-kangaroo':[.007,.899,.184], 'budget-queen':[.006,.902,.199],
 'greedy-bear':[.007,.847,.324], 'money-god':[.010,.877,.252],
 'mr-million':[.012,.832,.223], 'mr-worker':[.006,.832,.270],
 'penny':[.007,.840,.056], 'rich-auntie':[.006,.842,.226],
 'scam-buster':[.014,.861,.086], 'startup-kid':[.014,.826,.178]
});
let finisherFlightCleanup=null;
function stopFinisherFlight(){if(finisherFlightCleanup){finisherFlightCleanup();finisherFlightCleanup=null;}}
// Original release frames, normalized contact position, wind-up playback rate, impact hold.
// The role profiles change presentation only, not damage or KO eligibility.
const SPECIAL_CONTACT=Object.freeze({
 'ah-chye':[7,.86,.46,2.6,150], 'boss-lim':[7,.94,.46,2.5,180],
 'boxing-kangaroo':[7,.64,.20,2.8,155], 'budget-queen':[8,.93,.54,2.8,155],
 'greedy-bear':[8,.91,.86,2.5,190], 'money-god':[8,.91,.83,2.4,220],
 'mr-million':[8,.97,.46,2.4,230], 'mr-worker':[9,.685,.158,3.0,155],
 'penny':[8,.93,.50,2.8,145], 'rich-auntie':[7,.85,.53,2.6,165],
 'scam-buster':[7,.90,.38,2.6,165], 'startup-kid':[8,.774,.256,2.8,155]
});
const finisherTrace = {starts:0,completions:0,last:null};
const finisherStripAnims=[];
window.MoneyBattleFinisher = Object.freeze({
  audit:()=>({version:'8.4.4',cueVersion:'8.8.0',starts:finisherTrace.starts,completions:finisherTrace.completions,
    ...finisherTrace.last,hitStopActive:stage().classList.contains('mb72-hitstop')})
});
// V8.4.0: retain V8.3.4 independent lanes; add tightly bounded local impact choreography.
// All HP/answer/round authority remains with game.js; only presentation is scheduled here.
// Frames (1-based), forward reach and contact height measured from the existing 24 strips.
// Coordinates are relative to the actual action box, not the idle hitbox.
const CONTACT = Object.freeze({
 'ah-chye':[[3,.933,.491],[4,.684,.363]], 'penny':[[3,.892,.467],[4,.609,.318]],
 'boss-lim':[[3,.874,.455],[4,.799,.560]], 'budget-queen':[[3,.891,.461],[4,.627,.307]],
 'scam-buster':[[3,.842,.390],[4,.935,.473]], 'startup-kid':[[3,.896,.446],[4,.785,.363]],
 'rich-auntie':[[3,.898,.525],[4,.845,.557]], 'boxing-kangaroo':[[3,.920,.491],[4,.723,.595]],
 'greedy-bear':[[3,.940,.411],[4,.898,.504]], 'mr-worker':[[3,.887,.452],[4,.623,.479]],
 'money-god':[[4,.921,.589],[4,.713,.619]], 'mr-million':[[3,.815,.464],[4,.874,.506]]
});
const poseEpoch={L:0,R:0}, combatQueue=[], movement={L:null,R:null}, pendingDamage={L:0,R:0};
const lanes={L:null,R:null}, reaction={L:null,R:null}, deferredMiss={L:null,R:null};
const combatTasks=new Set();
let combatActive=null, exchange=null, combatSequence=0, exchangeSequence=0;
const COUNTER_HURT_MS=100, TRADE_FRAME_MS=44, LATE_COUNTER_MS=120;
const impactHolds={L:null,R:null};
let normalCamera=null;
// Cosmetic weight only. All correct answers still use the exact same configured damage.
const WEIGHT=Object.freeze({
  'ah-chye':[1,1], 'penny':[.87,.90], 'boss-lim':[1.15,1.12],
  'budget-queen':[.89,.94], 'scam-buster':[1.02,1.03], 'startup-kid':[.91,.93],
  'rich-auntie':[1.02,1], 'boxing-kangaroo':[1.14,1.04], 'greedy-bear':[1.22,1.24],
  'mr-worker':[.96,1], 'money-god':[1.12,1.08], 'mr-million':[1.17,1.10]
});
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
function reducedCombatMotion(){try{return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}catch(_){return false}}
// V8.6 Signature Motion — all 12 visual profiles. Durations, endpoints, contact
// frames, damage, recoil and the established KO flight still belong to V8.5.
// Each profile uses 5 monotone travel keyframes on the existing transform track.
// The four approved preview profiles retain their curves; the other eight are
// calibrated to their original motion/pose character. No added render loop.
// Travel: [time fraction, distance fraction]; pose: anticipation exponent,
// contact window factor, recovery exponent. Hop is a small visual dash only.
const SIGNATURE_MOTION=Object.freeze({
 'ah-chye':{style:'rapid-strike',dash:[[0,0],[.20,.30],[.49,.77],[.79,.96],[1,1]],retreat:[[0,0],[.17,.32],[.52,.82],[.86,.99],[1,1]],pre:.95,burst:.68,settle:1.18,hop:0},
 'penny':{style:'light-footwork',dash:[[0,0],[.15,.24],[.43,.70],[.71,.95],[1,1]],retreat:[[0,0],[.13,.36],[.45,.77],[.77,.97],[1,1]],pre:1.20,burst:.70,settle:1.40,hop:0},
 'boss-lim':{style:'planted-power',dash:[[0,0],[.27,.08],[.54,.48],[.82,.88],[1,1]],retreat:[[0,0],[.23,.12],[.55,.51],[.87,.92],[1,1]],pre:.66,burst:.89,settle:.88,hop:0},
 'budget-queen':{style:'fluid-martial-arts',dash:[[0,0],[.22,.18],[.52,.63],[.80,.96],[1,1]],retreat:[[0,0],[.20,.21],[.51,.64],[.81,.95],[1,1]],pre:1.10,burst:.74,settle:1.20,hop:0},
 'scam-buster':{style:'tactical-burst',dash:[[0,0],[.18,.24],[.42,.69],[.70,.96],[1,1]],retreat:[[0,0],[.16,.21],[.43,.81],[.73,.99],[1,1]],pre:.88,burst:.61,settle:.92,hop:0},
 'startup-kid':{style:'quick-hustle',dash:[[0,0],[.18,.09],[.42,.56],[.72,.90],[1,1]],retreat:[[0,0],[.18,.17],[.44,.73],[.74,.95],[1,1]],pre:1.35,burst:.66,settle:1.31,hop:0},
 'rich-auntie':{style:'confident-swing',dash:[[0,0],[.25,.12],[.56,.64],[.83,.95],[1,1]],retreat:[[0,0],[.25,.17],[.59,.70],[.85,.95],[1,1]],pre:.70,burst:.87,settle:1.05,hop:0},
 'boxing-kangaroo':{style:'spring-loaded',dash:[[0,0],[.19,.09],[.43,.52],[.70,.89],[1,1]],retreat:[[0,0],[.24,.10],[.55,.64],[.82,.95],[1,1]],pre:1.31,burst:.76,settle:1.24,hop:.045},
 'greedy-bear':{style:'heavy-surge',dash:[[0,0],[.27,.05],[.56,.37],[.82,.86],[1,1]],retreat:[[0,0],[.24,.08],[.59,.62],[.91,.98],[1,1]],pre:.53,burst:.90,settle:.80,hop:0},
 'mr-worker':{style:'frustration-release',dash:[[0,0],[.24,.07],[.48,.40],[.78,.95],[1,1]],retreat:[[0,0],[.24,.16],[.55,.77],[.88,.98],[1,1]],pre:.50,burst:.79,settle:.70,hop:0},
 'money-god':{style:'divine-glide',dash:[[0,0],[.25,.16],[.55,.48],[.80,.86],[1,1]],retreat:[[0,0],[.23,.15],[.57,.55],[.84,.91],[1,1]],pre:.80,burst:.86,settle:1.55,hop:0},
 'mr-million':{style:'boss-pressure',dash:[[0,0],[.25,.08],[.53,.43],[.80,.93],[1,1]],retreat:[[0,0],[.18,.13],[.57,.65],[.85,.94],[1,1]],pre:.62,burst:.91,settle:1.40,hop:0}
});
const signatureKeyCache=new Map(); // at most 36 cached lists; no sprite image copies
const signatureStats={poses:0,travel:0,fallbacks:0,hops:0,lastPose:null,lastTravel:null};
const signatureMotionQuery=(()=>{try{return window.matchMedia?.('(prefers-reduced-motion: reduce)')}catch(_){return null}})();
function signatureEnabled(){return !signatureMotionQuery?.matches}
function signatureFrames(role,poseName,n){
  const p=SIGNATURE_MOTION[role];
  const expected=poseName==='jab'?5:poseName==='kick'?6:poseName==='special'?10:0;
  if(!p||n!==expected)return null; // future custom sheet falls back to its original animation
  const info=poseName==='special'?SPECIAL_CONTACT[role]:CONTACT[role]?.[poseName==='jab'?0:1];
  const contact=(info?.[0]||0)-1;
  if(contact<1||contact>=n-1)return null;
  const cacheKey=role+':'+poseName;
  if(signatureKeyCache.has(cacheKey))return signatureKeyCache.get(cacheKey);
  const center=(contact+.5)/n;
  const begin=Math.max(.10,center-(.5/n)*p.burst),end=Math.min(.95,center+.5/n);
  const keys=Array.from({length:n},(_,i)=>({
    offset:i<contact?begin*(i/contact)**p.pre:i===contact?begin:end+(1-end)*((i-contact-1)/(n-contact-1))**p.settle,
    transform:'translateX('+(-i/n*100)+'%)',easing:'steps(1,end)'
  }));
  keys.push({...keys[keys.length-1],offset:1});
  // Exact unchanged impact clock is inside the same contact cell. Guard against
  // non-monotone or invalid profiles; do not modify an animation in that case.
  if(!(keys[contact].offset<center&&keys[contact+1].offset>center)||
     keys.some((k,i)=>!Number.isFinite(k.offset)||k.offset<0||k.offset>1||(i&&k.offset<=keys[i-1].offset)))return null;
  signatureKeyCache.set(cacheKey,keys);return keys;
}
function signatureStrike(t,p,f){
  if(!signatureEnabled()||!['jab','kick','special'].includes(p))return;
  try{
    const c=CHARS[S.chars[t]],action=c?.sprite?.actions?.[c?.sprite?.poses?.[p]];
    const keys=signatureFrames(c?.id,p,action?.frames);
    if(!keys)return;
    // Edit the existing CSSAnimation effect, not a second animation. Its duration,
    // currentTime, playbackRate, pause state and contact scheduler stay unchanged.
    const effect=f.querySelector('.act.on .sprs')?.getAnimations()[0]?.effect;
    if(!effect||typeof effect.setKeyframes!=='function'||typeof effect.updateTiming!=='function')return;
    const originalEasing=effect.getTiming().easing;
    try{effect.updateTiming({easing:'linear'});effect.setKeyframes(keys)}
    catch(_){try{effect.updateTiming({easing:originalEasing})}catch(_){}signatureStats.fallbacks++;return;}
    signatureStats.poses++;signatureStats.lastPose={role:c.id,action:p,frames:action.frames,keys:keys.length};
  }catch(_){signatureStats.fallbacks++}
}
function signatureTravel(t,from,dest,kind,ms,height=0,fromY=0,allowHop=true){
  // No new geometry read. The caller already has actor height and the current
  // transform, so the optional 5px max hop is bounded without another reflow.
  const p=SIGNATURE_MOTION[CHARS[S.chars[t]]?.id];
  if(!p||!signatureEnabled()||!p[kind]||Math.abs(dest-from)<3||!Number.isFinite(from)||!Number.isFinite(dest))return null;
  const hop=allowHop&&kind==='dash'&&ms>=130&&p.hop?Math.min(Math.max(0,height)*p.hop,5):0;
  const curve=p[kind],keys=curve.map(([time,pos],i)=>({
    offset:time,
    transform:'translate('+((dest-from)*pos+from)+'px,'+(fromY*(1-time)-hop*Math.sin(Math.PI*time))+'px)',
    easing:i===curve.length-2?'cubic-bezier(.2,.65,.6,1)':'linear'
  }));
  if(!fromY)keys[0].transform='translateX('+from+'px)';
  keys[keys.length-1].transform='translateX('+dest+'px)';
  signatureStats.travel++;if(hop)signatureStats.hops++;
  signatureStats.lastTravel={role:CHARS[S.chars[t]].id,kind,duration:ms,keys:keys.length,hop};
  return keys;
}
window.MoneyBattleSignature=Object.freeze({
  audit:()=>({version:'8.6.0',enabled:signatureEnabled(),roles:Object.keys(SIGNATURE_MOTION).length,
    actions:Object.keys(SIGNATURE_MOTION).length*3,cachedPoses:signatureKeyCache.size,addedMotionLoops:0,newAssets:0,
    ...signatureStats,profiles:Object.entries(SIGNATURE_MOTION).map(([id,p])=>({id,style:p.style}))})
});

function impactProfile(job){
  const kick=job.action==='kick',strength=WEIGHT[CHARS[S.chars[job.from]].id]?.[0]||1;
  const mass=WEIGHT[CHARS[S.chars[job.to]].id]?.[1]||1,rm=reducedCombatMotion();
  return {kind:kick?'kick':'punch',weight:strength,mass,
    stop:Math.round(rm?(kick?26:20):limit((kick?48:34)*strength,28,60)),
    recoil:rm?0:(kick?.19:.115)*strength/mass,
    slideMs:Math.round((kick?125:92)*Math.min(strength,1.15)),
    camera:rm?0:(kick?8.7:5.2)*strength,
    cameraMs:kick?155:110};
}
function clearImpactHold(t){
  const h=impactHolds[t];if(!h)return;
  cancelTask(h.task);impactHolds[t]=null;
  // A new pose owns its own CSS animation. Never resume another pose's hold.
}
function holdImpactPose(t,ms,frameTime){
  clearImpactHold(t);
  const a=fighter(t).querySelector('.act.on .sprs')?.getAnimations()[0];
  if(!a||ms<=0)return;
  const h=impactHolds[t]={animation:a,epoch:poseEpoch[t],task:null};
  a.pause();if(Number.isFinite(frameTime))a.currentTime=frameTime;
  h.task=combatDelay(ms,()=>{
    if(impactHolds[t]!==h)return;impactHolds[t]=null;
    if(h.epoch===poseEpoch[t]&&a.playState==='paused'&&!S.paused)a.play();
  });
}
// V8.7 Dynamic Combat Camera: the original stage and HUD stay fixed. Only one
// native transform track on a world plane; no additional render loop or canvas.
let cameraTrack=null,cameraBase=null,cameraObserver=null;
const cameraStats={shots:0,punch:0,kick:0,trade:0,charge:0,finisher:0,landing:0,peak:1,resizeResets:0,fault:null,last:null};
function cameraWorld(){const e=document.getElementById('mb-camera-world');return e?.parentElement===stage()?e:null;}
function cameraEnabled(){return !!cameraWorld()?.animate&&!reducedCombatMotion();}
function cameraStop(){
  if(cameraTrack){cameraTrack.onfinish=null;cameraTrack.cancel();cameraTrack=null;}
  cameraBase=null;cameraObserver?.disconnect();
  window.removeEventListener('resize',cameraResize);
}
function cameraResize(){if(cameraTrack){cameraStats.resizeResets++;cameraStop();}}
function cameraWatch(){
  window.addEventListener('resize',cameraResize,{passive:true});
  if(typeof ResizeObserver==='function'){
    if(!cameraObserver)cameraObserver=new ResizeObserver(()=>{
      if(!cameraTrack||!cameraBase)return;
      const r=stage().getBoundingClientRect();
      if(Math.abs(r.width-cameraBase.sw)>.5||Math.abs(r.height-cameraBase.sh)>.5)cameraResize();
    });
    cameraObserver.observe(stage());
  }
}
// The original stage client rect never transforms. Recover the pre-camera
// coordinates for all actual combat geometry, including interrupted counters.
function cameraWorldRect(el,bounds=null){
  const r=el.getBoundingClientRect();
  if(!cameraTrack||!cameraBase)return r;
  const w=cameraWorld();if(!w||!w.contains(el))return r;
  const st=bounds||stage().getBoundingClientRect(),raw=w.getBoundingClientRect(),base=cameraBase;
  const uw=st.width-base.dx,uh=st.height-base.dy;
  if(!(uw>0&&uh>0&&raw.width>0&&raw.height>0))return r;
  const sx=raw.width/uw,sy=raw.height/uh,left=st.left+base.x+(r.left-raw.left)/sx,top=st.top+base.y+(r.top-raw.top)/sy;
  const width=r.width/sx,height=r.height/sy;
  return {left,top,right:left+width,bottom:top+height,width,height};
}
function cameraContext(){
  if(!cameraEnabled())return null;
  const world=cameraWorld(),st=stage().getBoundingClientRect();
  if(!cameraTrack||!cameraBase){
    const raw=world.getBoundingClientRect();
    if(!(raw.width>0&&raw.height>0&&st.width>0&&st.height>0))return null;
    cameraBase={x:raw.left-st.left,y:raw.top-st.top,dx:st.width-raw.width,dy:st.height-raw.height,sw:st.width,sh:st.height};
  }
  const base=cameraBase,w=st.width-base.dx,h=st.height-base.dy;
  if(!(w>0&&h>0))return null;
  return {st,w,h,x:st.left+base.x,y:st.top+base.y,bx:base.x,by:base.y,mobile:window.matchMedia?.('(max-width:820px), (max-height:520px)').matches};
}
function cameraPose(){
  const el=cameraWorld(),t=el?getComputedStyle(el).transform:'none';
  if(t==='none'||!t)return {scale:1,x:0,y:0};
  const m=new DOMMatrixReadOnly(t);return {scale:m.a,x:m.e,y:m.f};
}
function cameraBox(t,cx,poseName=null,home=false){
  const c=CHARS[S.chars[t]],f=fighter(t),p=cameraWorldRect(f,cx.st),pose=poseName||f.dataset.pose;
  const a=c?.sprite?.actions?.[c?.sprite?.poses?.[pose]||pose||'idle'];
  const g=Sprite.geometry(c,a);
  let x=p.left-cx.x+p.width*.5,y=p.bottom-cx.y;
  if(home)x-=offsetX(t);
  if(!g)return {l:p.left-cx.x,r:p.right-cx.x,t:p.top-cx.y,b:p.bottom-cx.y};
  const scale=p.height*.8/g.ref,sign=t==='L'?1:-1,lo=sign*(g.lo-g.x)*scale,hi=sign*(g.hi-g.x)*scale;
  return {l:x+Math.min(lo,hi),r:x+Math.max(lo,hi),t:y+(g.top-g.floor)*scale,b:y+Math.max(0,g.h-g.floor)*scale};
}
function cameraUnion(...boxes){return {l:Math.min(...boxes.map(b=>b.l)),r:Math.max(...boxes.map(b=>b.r)),t:Math.min(...boxes.map(b=>b.t)),b:Math.max(...boxes.map(b=>b.b))};}
function cameraMoveBox(b,x=0,y=0){return {l:b.l+x,r:b.r+x,t:b.t+y,b:b.b+y};}
function cameraPad(b,p=3){return {l:b.l-p,r:b.r+p,t:b.t-p,b:b.b+p};}
const cameraWide={scale:1,x:0,y:0};
function cameraFrame(w,h,wanted,focus,box,impulse=0){
  const safe={l:limit(box.l,0,w),r:limit(box.r,0,w),t:limit(box.t,0,h),b:limit(box.b,0,h)};
  const max=Math.min(w/Math.max(1,safe.r-safe.l),h/Math.max(1,safe.b-safe.t)),s=Math.max(1,Math.min(wanted,max));
  const xMin=Math.max(w-w*s,-safe.l*s),xMax=Math.min(0,w-safe.r*s);
  const yMin=Math.max(h-h*s,-safe.t*s),yMax=Math.min(0,h-safe.b*s);
  if(xMin>xMax+.001||yMin>yMax+.001)return cameraWide;
  return {scale:s,x:limit(w*.5-focus.x*s+impulse,xMin,xMax),y:limit(h*.48-focus.y*s,yMin,yMax)};
}
function cameraPlay(kind,frames,ms,hold=false){
  if(!cameraEnabled()||!cameraBase)return false;
  const el=cameraWorld(),current=cameraPose();
  if(cameraTrack){cameraTrack.onfinish=null;cameraTrack.cancel();cameraTrack=null;}
  if(normalCamera){normalCamera.cancel();normalCamera=null;}
  const tx=k=>'translate('+k.x+'px,'+k.y+'px) scale('+k.scale+')';
  const keys=[{offset:0,transform:tx(current),easing:'cubic-bezier(.19,.76,.3,1)'},...frames.map(k=>({offset:k.at,transform:tx(k),easing:k.ease||'cubic-bezier(.22,.65,.34,1)'}))];
  const a=el.animate(keys,{duration:ms,fill:'forwards',easing:'linear'});
  cameraTrack=a;cameraWatch();
  const peak=Math.max(current.scale,...frames.map(k=>k.scale));cameraStats.shots++;cameraStats[kind]++;
  cameraStats.peak=Math.max(cameraStats.peak,peak);cameraStats.last={kind,ms,peak:+peak.toFixed(3),keys:keys.length};
  a.onfinish=()=>{if(cameraTrack===a&&!hold)cameraStop();};
  return true;
}
// Any unexpected geometry/animation error falls back to the original camera,
// never to a broken attack. Keep just one bounded audit record, not a shot log.
function cameraSafe(fn){try{return fn()||false}catch(e){cameraStats.fault=String(e);cameraStop();return false}}
function cameraEnvelope(cx,includeHome=true){
  const a=cameraBox('L',cx),b=cameraBox('R',cx);
  return cameraPad(includeHome?cameraUnion(a,b,cameraBox('L',cx,'guard',true),cameraBox('R',cx,'guard',true)):cameraUnion(a,b),3);
}
function cameraNormal(profile,dir,b,trade=false){return cameraSafe(()=>{
  const cx=cameraContext();if(!cx||!b)return false;
  const {w,h,mobile}=cx,target=dir>0?'R':'L',victim=cameraBox(target,cx);
  const env=cameraUnion(cameraEnvelope(cx,true),cameraPad(cameraMoveBox(victim,dir*w*.035),3));
  const focus={x:trade?w*.5:b.contactX-cx.bx,y:limit(b.contactY-cx.by,h*.24,h*.72)};
  const scale=trade?(mobile?1.07:1.11):profile.kind==='kick'?(mobile?1.075:1.13):(mobile?1.05:1.09);
  const shot=cameraFrame(w,h,scale,focus,env,dir*(mobile?1.3:2.3)),rebound=cameraFrame(w,h,1+(shot.scale-1)*.42,focus,env,-dir*.8);
  return cameraPlay(trade?'trade':profile.kind,[{...shot,at:.14},{...shot,at:.23,ease:'ease-out'},{...rebound,at:.50},{...cameraWide,at:1}],trade?345:profile.kind==='kick'?330:245);
});}
function cameraCharge(job,ms){return cameraSafe(()=>{
  const cx=cameraContext();if(!cx)return false;
  const {w,h,mobile}=cx,a=point(job.from,.45,cx.st),b=point(job.to,.45,cx.st);
  const focus={x:(a.x+b.x)*.5-cx.bx,y:(a.y+b.y)*.5-cx.by};
  const shot=cameraFrame(w,h,mobile?1.085:1.15,focus,cameraEnvelope(cx,false),0);
  return cameraPlay('charge',[{...shot,at:1}],ms,true);
});}
function cameraFinisher(job,b,flight,hitStop,launchMs,boss){return cameraSafe(()=>{
  const cx=cameraContext();if(!cx)return false;
  const {w,h,mobile}=cx,dir=job.from==='L'?1:-1,a=cameraBox(job.from,cx),v=cameraBox(job.to,cx);
  const focus={x:b.contactX-cx.bx,y:limit(b.contactY-cx.by,h*.22,h*.73)};
  // Same original V8.4.4 flight path: preserve both character silhouettes,
  // anticipate the existing airborne arc and pull back by its apex.
  const d=flight.distance||0,lift=flight.lift||0;
  const initial=cameraPad(cameraUnion(a,v,cameraMoveBox(v,d*.20,-lift*.32)),3);
  const mid=cameraPad(cameraUnion(a,v,cameraMoveBox(v,d*.78,-lift)),3);
  const impact=cameraFrame(w,h,mobile?(boss?1.105:1.085):(boss?1.185:1.15),focus,initial,dir*2);
  const floating=cameraFrame(w,h,mobile?1.025:1.045,{x:focus.x+d*.45,y:focus.y-lift*.4},mid,0);
  const ms=Math.max(260,hitStop+launchMs*.46),first=Math.min(.16,Math.max(.035,hitStop*.4/ms)),release=Math.max(first+.04,hitStop/ms);
  const drift=Math.max(release+.04,(hitStop+launchMs*.19)/ms);
  return cameraPlay('finisher',[{...impact,at:first},{...impact,at:release},{...floating,at:drift},{...cameraWide,at:1}],ms);
});}
function cameraLanding(dir){return cameraSafe(()=>{
  const cx=cameraContext();if(!cx)return false;
  const {w,h}=cx,k=cameraFrame(w,h,1.028,{x:w*.5,y:h*.70},cameraEnvelope(cx,true),-dir*1.3);
  return cameraPlay('landing',[{...k,at:.12},{...cameraWide,at:1}],190);
});}
window.MoneyBattleCamera=Object.freeze({
  audit:()=>({version:'8.7.0',enabled:cameraEnabled(),roles:Object.keys(SIGNATURE_MOTION).length,
    active:!!cameraTrack,pose:cameraPose(),tracks:cameraTrack?1:0,addedMotionLoops:0,newCanvases:0,newAssets:0,...cameraStats})
});

function normalShake(profile,dir,b,trade=false){
  if(profile.camera<=0)return;
  if(cameraNormal(profile,dir,b,trade))return;
  const r=stage().getBoundingClientRect(),mobile=window.matchMedia?.('(max-width:820px), (max-height:520px)').matches;
  const px=Math.min(profile.camera,Math.max(2,Math.min(mobile?8:12,r.width*.023,r.height*.05)));
  if(normalCamera)normalCamera.cancel();
  const tx=(x,y)=>'translate('+Math.round(x*px)+'px,'+Math.round(y*px)+'px)';
  const a=normalCamera=stage().animate([
    {transform:tx(dir,0),offset:0},{transform:tx(-dir*.62,-.28),offset:.25},
    {transform:tx(dir*.34,.16),offset:.53},{transform:tx(-dir*.12,0),offset:.75},
    {transform:'none',offset:1}
  ],{duration:profile.cameraMs,easing:'linear'});
  a.onfinish=()=>{if(normalCamera===a)normalCamera=null;};
}

const newCombatStats=()=>({queued:0,contacts:0,completed:0,peakQueue:0,exchanges:0,peakActive:0,counters:0,lightHits:0,heavyHits:0,hitStops:0,recoilStarts:0,closeStarts:0,lastImpact:null,last:null});
let combatStats=newCombatStats();
function visibleHP(t){return Math.max(0,Math.min(CONFIG.HP,S.hp[t]+pendingDamage[t]));}
function cancelTask(task){if(!task)return;clearTimeout(task.id);combatTasks.delete(task);}
function combatDelay(ms,fn){
  const task={left:Math.max(0,ms),id:null,fn};combatTasks.add(task);armCombatTimer(task);return task;
}
function armCombatTimer(task){
  if(!combatTasks.has(task)||task.id!=null||S.paused)return;
  task.due=performance.now()+task.left;
  task.id=setTimeout(()=>{if(!combatTasks.delete(task))return;task.id=null;task.fn();},task.left);
}
function pauseCombat(){
  for(const task of combatTasks)if(task.id!=null){clearTimeout(task.id);task.left=Math.max(0,task.due-performance.now());task.id=null;}
}
function resumeCombat(){for(const task of combatTasks)armCombatTimer(task);pumpCombat();}
function cancelMove(t){
  const from=offsetX(t),m=movement[t];
  if(m){m.animation.onfinish=null;m.animation.cancel();movement[t]=null;}
  fighter(t).style.transform=from?'translateX('+from+'px)':'';
  return from;
}
function resetCombatTimeline(){
  for(const task of combatTasks)clearTimeout(task.id);combatTasks.clear();combatActive=null;exchange=null;combatQueue.length=0;
  if(normalCamera){normalCamera.cancel();normalCamera=null;}
  for(const t of TEAMS){
    if(movement[t]){movement[t].animation.onfinish=null;movement[t].animation.cancel();movement[t]=null;}
    lanes[t]=null;reaction[t]=null;impactHolds[t]=null;pendingDamage[t]=0;deferredMiss[t]=null;
  }
  combatStats=newCombatStats();
}
function combatBusy(){return !!(combatActive||exchange||combatQueue.length||lanes.L||lanes.R||movement.L||movement.R||reaction.L||reaction.R);}
function offsetX(t){
  const transform=getComputedStyle(fighter(t)).transform;
  return transform==='none'?0:new DOMMatrixReadOnly(transform).m41;
}
function homePoint(t,fy,bounds){const p=point(t,fy,bounds);p.x-=offsetX(t);return p;}
function moveCombat(t,dest,ms,easing,done,kind='dash',height=0){
  const f=fighter(t),transform=getComputedStyle(f).transform,position=transform==='none'?null:new DOMMatrixReadOnly(transform);
  const from=position?.m41||0,fromY=position?.m42||0,old=movement[t];
  if(old){old.animation.onfinish=null;old.animation.cancel();}
  // An exchange can interrupt a spring-loaded dash. Continue from its existing
  // vertical offset and settle to the original floor before contact (no teleport).
  const first=fromY?'translate('+from+'px,'+fromY+'px)':'translateX('+from+'px)';
  f.style.transform=first;
  const signature=signatureTravel(t,from,dest,kind,ms,height,fromY,!exchange);
  const animation=f.animate(signature||[{transform:first},{transform:'translateX('+dest+'px)'}],{duration:ms,easing:signature?'linear':easing,fill:'forwards'});
  const record=movement[t]={animation,dest,kind};
  animation.onfinish=()=>{
    if(movement[t]!==record)return;
    f.style.transform=dest?'translateX('+dest+'px)':'';animation.onfinish=null;animation.cancel();movement[t]=null;
    done?.();
  };
  if(S.paused){animation.pause();S.pausedAnims.push(animation);}
}
// Choose the same punch/kick for each confirmed answer on all peers without extra packets.
function attackKind(t){
  let hash=2166136261;const key=[S.match?.id,S.match?.attempt,t,S.teams[t].answered].join(':');
  for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
  hash^=hash>>>16;hash=Math.imul(hash,0x85ebca6b);hash^=hash>>>13;
  return (hash>>>0)%2?'jab':'kick';
}
function contactInfo(job){
  const c=CHARS[S.chars[job.from]],a=c.sprite?.actions?.[c.sprite?.poses?.[job.action]];
  const info=CONTACT[c.id]?.[job.action==='jab'?0:1]||[job.action==='jab'?3:4,.85,.45];
  return {frame:Math.min(info[0],a?.frames||5),frames:a?.frames||5,reach:info[1],height:info[2],ms:Sprite.duration(c,job.action)||650};
}
function strikeBox(job){
  const f=fighter(job.from),p=cameraWorldRect(f),layer=f.querySelector('.act[data-p~="'+job.action+'"]');
  if(!layer)return {width:p.width,height:p.height,top:p.top,left:p.left,actorCenter:p.left+p.width*.5};
  // Measure this existing strip even when hidden; no canvas or new image decoding.
  const hidden=!layer.classList.contains('on');
  if(hidden){layer.style.visibility='hidden';layer.style.display='block';}
  const r=cameraWorldRect(layer);
  if(hidden){layer.style.display='';layer.style.visibility='';}
  return {width:r.width||p.width,height:r.height||p.height,top:r.height?r.top:p.top,left:r.width?r.left:p.left,actorCenter:p.left+p.width*.5};
}
function gapFor(job,b){
  const box=strikeBox(job),dir=job.from==='L'?1:-1;
  const tip=box.left+box.width*(dir>0?job.info.reach:1-job.info.reach);
  const reach=dir*(tip-box.actorCenter);
  return Math.max(b.w*.27,reach+b.w*.18);
}
function singleGeometry(job,planned=false){
  const bounds=stage().getBoundingClientRect(),a=homePoint(job.from,.5,bounds),b=point(job.to,.5,bounds),dir=job.from==='L'?1:-1;
  // Predict the end of a short recoil/retreat instead of chasing an obsolete coordinate.
  if(planned&&movement[job.to])b.x+=movement[job.to].dest-offsetX(job.to);
  const target=b.x-dir*gapFor(job,b);
  const dest=dir*Math.max(0,dir*(target-a.x));
  return {bounds,dir,dest,actorHeight:a.h};
}
function pairGeometry(pair){
  const bounds=stage().getBoundingClientRect(),l=homePoint('L',.5,bounds),r=homePoint('R',.5,bounds);
  const actualL=point('L',.5,bounds),actualR=point('R',.5,bounds);
  const gl=gapFor(pair.jobs.L,r),gr=gapFor(pair.jobs.R,l);
  // A long-reaching punch must not force the shorter kick to hit empty air.
  // Keep both in contact range (small torso tolerance), while retaining left/right order.
  const gap=Math.max(0,Math.min(r.x-l.x,(gl+gr)/2,gl+r.w*.04,gr+l.w*.04));
  const left=Math.max(l.x,Math.min(r.x-gap,(actualL.x+actualR.x-gap)/2));
  return {L:left-l.x,R:left+gap-r.x};
}
function setOffset(t,dest){fighter(t).style.transform=Math.abs(dest)>.01?'translateX('+dest+'px)':'';}
function strikeAnimation(job){return fighter(job.from).querySelector('.act.on .sprs')?.getAnimations()[0];}
function strikeTime(job){return job.info.ms*(job.info.frame-.5)/job.info.frames;}
function freezeStrike(job){
  const a=strikeAnimation(job);if(a){a.pause();a.currentTime=strikeTime(job);}
}
function registerContact(job,paint=true,stamp=Date.now()){
  if(job.contact)return;
  job.contact=true;pendingDamage[job.to]=Math.max(0,pendingDamage[job.to]-job.damage);
  combatStats.contacts++;job.phase='impact';job.impactAt=stamp;
  try { window.MoneyBattleAura?.contact(job.from,job.streak,job.answer); } catch (_) {}
  if(paint)renderHP();
}
function jobCombo(job){
  const n=fx('combo '+job.from,null,null,'<b>'+CHARS[S.chars[job.from]][S.lang].move+'!</b>',850);
  n.dataset.combatStreak=String(job.streak);n.dataset.combatAnswer=String(job.answer);n.dataset.combatKo=job.ko?'1':'0';
}
function jobNumber(job,b,dir){
  const n=fx('num',b.x+dir*b.w*.25,b.y-b.h*.08,'−'+job.damage,900);n.dataset.combatKo=job.ko?'1':'0';
}
function finishCombatJob(job){
  if(job.ko){
    if(combatActive!==job)return;
    combatActive=null;
  }else{
    if(lanes[job.from]!==job)return;
    cancelTask(job.task);lanes[job.from]=null;
  }
  combatStats.completed++;job.phase='completed';pumpCombat();
}
function retire(t){
  if(lanes[t]||reaction[t]||combatActive)return;
  pose(t,'guard');
  // A recovering target stays put if a counter is already approaching it.
  // This avoids a last-frame teleport when the counter reaches contact.
  const incoming=lanes[other(t)];if(incoming&&!incoming.contact)return;
  if(Math.abs(offsetX(t))>.5)moveCombat(t,0,150,'ease-out',pumpCombat,'retreat');
  else{cancelMove(t);setOffset(t,0);}
}
function clearReaction(t){const r=reaction[t];if(r){cancelTask(r.unlock);cancelTask(r.end);cancelTask(r.recoilTask);reaction[t]=null;}}
function recoilTarget(t,profile,r){
  if(reaction[t]!==r||!profile.recoil)return;
  const bounds=stage().getBoundingClientRect(),p=point(t,.5,bounds),home=homePoint(t,.5,bounds),dir=t==='L'?-1:1;
  // Bound the extra slide beyond the neutral position to the available arena
  // margin. A narrow phone cannot throw a fighter outside the original play area.
  const layer=fighter(t).querySelector('.act.on'),art=layer?cameraWorldRect(layer,bounds):null;
  const half=Math.min((art?.width||p.w)*.5,p.w*.56),edge=dir<0?Math.min(home.x,half+bounds.width*.012):Math.max(home.x,bounds.width-half-bounds.width*.012);
  const room=Math.max(0,dir*(edge-p.x)),dist=Math.min(room,p.w*profile.recoil,bounds.width*.045);
  if(dist<1)return;
  const dest=offsetX(t)+dir*dist;combatStats.recoilStarts++;
  r.slide=dist;
  moveCombat(t,dest,profile.slideMs,'cubic-bezier(.12,.70,.30,1)',pumpCombat,'recoil');
}
function hurt(t,profile){
  // A hit cancels only recovery/retreat, never an unspent confirmed attack.
  const prev=lanes[t];if(prev?.contact){cancelTask(prev.task);lanes[t]=null;prev.phase='completed';combatStats.completed++;}
  clearReaction(t);cancelMove(t);pose(t,'hurt');
  const stop=profile?.stop||0,r=reaction[t]={ready:false,unlock:null,end:null,recoilTask:null,slide:0};
  if(stop)holdImpactPose(t,stop,0);
  if(profile?.recoil)r.recoilTask=combatDelay(stop,()=>recoilTarget(t,profile,r));
  // The counter window is unchanged; holding/recoiling never waits for the full hit strip.
  r.unlock=combatDelay(COUNTER_HURT_MS,()=>{if(reaction[t]!==r)return;r.ready=true;pumpCombat();});
  r.end=combatDelay((Sprite.duration(CHARS[S.chars[t]],'hurt')||400)+stop,()=>{
    if(reaction[t]!==r)return;clearReaction(t);retire(t);pumpCombat();
  });
}
function impactEffects(job,b,dir,profile){
  Sfx.play(job.action==='jab'?'punch':'kick',CHARS[S.chars[job.from]]);
  Sfx.play('hit',CHARS[S.chars[job.to]],{level:.48});
  const enhanced=emitCombatVfx(job.action==='jab'?'punch':'kick',job.from,job.to,b);
  if(!enhanced)fx('spark big',b.contactX,b.contactY,'',520);
  jobNumber(job,b,dir);jobCombo(job);
  const info={from:job.from,to:job.to,role:CHARS[S.chars[job.from]].id,action:job.action,
    stopMs:profile.stop,contactX:b.contactX,contactY:b.contactY,tipX:b.tipX,tipY:b.tipY,
    recoil:profile.recoil,at:job.impactAt};
  job.choreography=info;combatStats.lastImpact=info;
  combatStats[profile.kind==='kick'?'heavyHits':'lightHits']++;combatStats.hitStops++;
  return profile;
}
function hitPoint(job){
  const bounds=stage().getBoundingClientRect(),b=point(job.to,.38,bounds),box=strikeBox(job),dir=job.from==='L'?1:-1;
  const tipX=box.left-bounds.left+box.width*(dir>0?job.info.reach:1-job.info.reach);
  const tipY=box.top-bounds.top+box.height*job.info.height;
  b.ground=b.y+b.h*.62;
  // For long limbs/weapons crossing the rival, contact is the intersecting part
  // of their body, not the tip protruding through it. Mirror the exact same calibration for P2.
  const near=b.x-dir*b.w*.30,inside=b.x+dir*b.w*.06;
  b.contactX=limit(tipX,Math.min(near,inside),Math.max(near,inside));
  // Ground attacks deliberately strike the floor-level energy, not the chest.
  const ground=job.action==='special'&&['greedy-bear','money-god'].includes(CHARS[S.chars[job.from]].id);
  b.contactY=limit(tipY,b.y-b.h*.25,ground?b.ground-2:b.y+b.h*.35);
  b.contactX=limit(b.contactX,2,Math.max(2,bounds.width-2));b.contactY=limit(b.contactY,2,Math.max(2,bounds.height-2));
  b.tipX=tipX;b.tipY=tipY;b.y=b.contactY;
  return b;
}
function normalContact(job){
  if(lanes[job.from]!==job||job.contact||job.pair)return;
  // Both coordinates are sampled at contact; resize or a moving target cannot
  // leave a hit effect at an old home position.
  cancelMove(job.from);setOffset(job.from,singleGeometry(job).dest);
  const a=strikeAnimation(job);if(a){a.currentTime=strikeTime(job);a.playbackRate=1;}
  const b=hitPoint(job),dir=job.from==='L'?1:-1,profile=impactProfile(job);
  holdImpactPose(job.from,profile.stop,strikeTime(job));hurt(job.to,profile);registerContact(job);
  normalShake(impactEffects(job,b,dir,profile),dir,b,false);
  job.phase='recovery';
  job.task=combatDelay(Math.max(80,job.info.ms-strikeTime(job))+profile.stop,()=>{
    if(lanes[job.from]!==job)return;
    lanes[job.from]=null;job.phase='completed';combatStats.completed++;
    retire(job.from);pumpCombat();
  });
  pumpCombat();
}
function singleStart(job){
  const start=point(job.from,.5),dest=singleGeometry(job,true).dest,dx=dest-offsetX(job.from);
  const homeGap=Math.max(1,homePoint('R',.5).x-homePoint('L',.5).x);
  const travel=Math.abs(dx),dashMs=Math.max(65,Math.min(DASH_MS,DASH_MS*travel/(homeGap*.36)));
  const windup=()=>{
    if(lanes[job.from]!==job||job.pair)return;
    // A short chase can arrive before the rival's retreat finishes. Keep its
    // projected endpoint through windup rather than snapping toward a transient position.
    setOffset(job.from,singleGeometry(job,true).dest);
    pose(job.from,job.action);job.phase='windup';
    job.task=combatDelay(strikeTime(job),()=>normalContact(job));
  };
  // A counter already in striking range attacks directly: no running in place.
  if(travel<Math.max(3,start.w*.035)){combatStats.closeStarts++;windup();return;}
  if(dashMs<DASH_MS)combatStats.closeStarts++;
  job.phase='approach';pose(job.from,'dash');
  moveCombat(job.from,dest,dashMs,'cubic-bezier(.35,.05,.65,1)',windup,'dash',start.h);
  job.task=combatDelay(18,()=>{if(lanes[job.from]===job&&!job.pair&&job.phase==='approach')emitTravelVfx('dash',job.from,start,dx,Math.max(70,dashMs-18));});
}
function exchangeContact(pair){
  if(exchange!==pair)return;
  const g=pairGeometry(pair);
  for(const t of TEAMS){cancelMove(t);setOffset(t,g[t]);freezeStrike(pair.jobs[t]);pair.jobs[t].phase='contact-frame';}
  pair.phase='contact-frame';
  // A sprite has one visible pose: show BOTH attack contact frames first,
  // then BOTH hurt strips, HP changes and hit effects together.
  pair.task=combatDelay(TRADE_FRAME_MS,()=>{
    if(exchange!==pair)return;
    const g=pairGeometry(pair);for(const t of TEAMS)setOffset(t,g[t]);
    const hits=TEAMS.map(t=>({job:pair.jobs[t],b:hitPoint(pair.jobs[t]),dir:t==='L'?1:-1,profile:impactProfile(pair.jobs[t])}));
    // Remove both action locks before installing hurt; neither confirmed action is discarded.
    for(const {job} of hits){lanes[job.from]=null;job.contact=false;}
    exchange=null;
    for(const {job,profile} of hits)hurt(job.to,profile);
    // Commit both displayed HP changes in one browser task and one HUD render.
    const stamp=Date.now();for(const {job} of hits)registerContact(job,false,stamp);renderHP();
    let strongest=hits[0];
    for(const hit of hits){const {job,b,dir,profile}=hit;impactEffects(job,b,dir,profile);if(profile.camera>strongest.profile.camera)strongest=hit;job.phase='completed';combatStats.completed++;}
    normalShake(strongest.profile,strongest.dir,strongest.b,true);pumpCombat();
  });
}
function exchangeStart(first,second){
  const pair=exchange={id:++exchangeSequence,jobs:{[first.from]:first,[second.from]:second},phase:'approach',task:null,arrived:0};
  combatStats.exchanges++;
  // Preserve an already-visible anticipation frame instead of restarting it.
  // Slow its remaining anticipation gently while the other fighter closes in.
  const g=pairGeometry(pair);
  const homeGap=Math.max(1,homePoint('R',.5).x-homePoint('L',.5).x);
  const travel=Math.max(...TEAMS.map(t=>Math.abs(g[t]-offsetX(t))));
  const dashMs=Math.max(70,Math.min(DASH_MS,DASH_MS*travel/(homeGap*.35)));
  const joinTime=dashMs+strikeTime(second);
  for(const t of TEAMS){
    const job=pair.jobs[t];cancelTask(job.task);job.pair=pair.id;
    job.progress=job.phase==='windup'?Math.max(0,Math.min(strikeTime(job)-16,Number(strikeAnimation(job)?.currentTime)||0)):0;
    if(job.phase==='windup'){
      const a=strikeAnimation(job);if(a){a.currentTime=job.progress;a.playbackRate=(strikeTime(job)-job.progress)/joinTime;a.play();}
    }else pose(t,'dash');
    job.phase='approach';
  }
  for(const t of TEAMS){
    const job=pair.jobs[t],start=point(t,.5),dx=g[t]-offsetX(t);
    moveCombat(t,g[t],dashMs,'ease-in',()=>{
      if(exchange!==pair||++pair.arrived<2)return;
      const next=pairGeometry(pair);
      for(const side of TEAMS)setOffset(side,next[side]);
      pair.phase='windup';
      // Use equal impact time without changing the sprite sheets or clipping
      // either attack's anticipation. An earlier animation continues from its current frame.
      for(const side of TEAMS){
        const j=pair.jobs[side];if(fighter(side).dataset.pose===j.action)j.progress=Math.max(0,Math.min(strikeTime(j)-8,Number(strikeAnimation(j)?.currentTime)||0));
      }
      const remaining=TEAMS.map(side=>strikeTime(pair.jobs[side])-pair.jobs[side].progress);
      const duration=Math.max(80,...remaining);
      for(const side of TEAMS){
        const j=pair.jobs[side];if(fighter(side).dataset.pose!==j.action)pose(side,j.action);
        const a=strikeAnimation(j);
        if(a){a.currentTime=j.progress;a.playbackRate=(strikeTime(j)-j.progress)/duration;a.play();}
        j.phase='windup';
      }
      pair.task=combatDelay(duration,()=>exchangeContact(pair));
    },'dash',start.h);
    if(Math.abs(dx)>3)emitTravelVfx('dash',t,start,dx,dashMs);
  }
}
function startNormal(job){
  const t=job.from,otherJob=lanes[job.to];
  if(reaction[t]||movement[t]||otherJob?.contact)combatStats.counters++;
  clearReaction(t);cancelMove(t);deferredMiss[t]=null;deferredMiss[job.to]=null;
  lanes[t]=job;job.info=contactInfo(job);job.startedAt=Date.now();combatStats.last=job;
  combatStats.peakActive=Math.max(combatStats.peakActive,TEAMS.filter(side=>lanes[side]).length);
  if(otherJob&&!otherJob.contact&&!otherJob.pair&&['approach','windup'].includes(otherJob.phase))exchangeStart(otherJob,job);
  else singleStart(job);
}
function pumpCombat(){
  if(S.paused||S.screen!=='fight'||combatActive||exchange)return;
  // Only a final KO uses an arena-wide lock. Normal jobs can skip an older
  // blocked same-side job, but never jump ahead of the accepted KO.
  for(let i=0;i<combatQueue.length;){
    const job=combatQueue[i],t=job.from;
    if(job.ko){
      if(i===0&&!lanes.L&&!lanes.R&&!movement.L&&!movement.R&&!reaction.L&&!reaction.R){
        combatQueue.shift();combatActive=job;combatStats.last=job;job.phase='approach';job.startedAt=Date.now();cinematicKO(job.from,job.to,job);
      }
      break;
    }
    // Don't unnaturally hold an almost-landed strike for a new windup. A very
    // late response waits only for contact and the short hurt beat, never full recovery.
    const rival=lanes[job.to],late=rival?.phase==='windup'&&rival.task&&rival.task.due-performance.now()<=LATE_COUNTER_MS;
    if(!lanes[t]&&!late&&(!reaction[t]||reaction[t].ready)){
      combatQueue.splice(i,1);startNormal(job);if(exchange)return;
    }else i++;
  }
  // Only play whiff once the relevant fighter is free; it cannot overwrite a hit.
  if(!combatActive&&!exchange&&!combatQueue.length&&!lanes.L&&!lanes.R&&!reaction.L&&!reaction.R&&!movement.L&&!movement.R){
    for(const t of TEAMS){const miss=deferredMiss[t];if(miss){deferredMiss[t]=null;if(S.phase==='playing'&&S.teams[t].token===miss.token)playMissPose(t,miss.token);}}
  }
}
function attackVisual(from,to,ko,damage=CONFIG.DMG){
  const job={id:++combatSequence,from,to,ko,damage,action:ko?'special':attackKind(from),answer:S.teams[from].answered,
    streak:window.MoneyBattleHUD?.count(from)||0,phase:'queued',acceptedAt:Date.now()};
  pendingDamage[to]+=damage;combatQueue.push(job);combatStats.queued++;
  combatStats.peakQueue=Math.max(combatStats.peakQueue,combatQueue.length);
  if(ko)S.koWinner=from;
  pumpCombat();
}
function forceCombatKO(from,to){
  clearEffects();
  attackVisual(from,to,true,Math.min(CONFIG.DMG,CONFIG.HP-S.hp[to]));
}
const copyJob=j=>j?{...j,task:undefined,info:j.info?{...j.info}:undefined}:null;
window.MoneyBattleCombat=Object.freeze({
  audit:()=>({version:'8.4.1',refinementVersion:'8.5.0',signatureVersion:'8.6.0',cameraVersion:'8.7.0',busy:combatBusy(),active:copyJob(combatActive||lanes[combatStats.last?.from]||lanes.L||lanes.R),
    activeBySide:{L:copyJob(lanes.L),R:copyJob(lanes.R)},exchange:exchange?{id:exchange.id,phase:exchange.phase}:null,
    retreating:TEAMS.filter(t=>movement[t]?.kind==='retreat'&&!lanes[t]),
    recoiling:TEAMS.filter(t=>movement[t]?.kind==='recoil'),holding:TEAMS.filter(t=>impactHolds[t]),
    hp:{...S.hp},displayHP:{L:visibleHP('L'),R:visibleHP('R')},pending:{...pendingDamage},
    ...combatStats,last:copyJob(combatStats.last),queueDepth:combatQueue.length}),
  visibleHP
});
// Replace only the KO camera's repeated reversals with one short damped impulse.
function finisherShake(px,dir){
  if(reducedCombatMotion())return;
  if(cameraLanding(dir))return;
  legacyFinisherShake(px,dir);
}
function legacyFinisherShake(px,dir){
  if(reducedCombatMotion())return;
  const st=stage(),r=st.getBoundingClientRect();
  const cap=Math.min(px,Math.max(3,Math.min(14,r.width*.018,r.height*.035)));
  const tx=(x,y)=>'translate('+x*cap+'px,'+y*cap+'px)';
  st.animate([{transform:tx(0,0),offset:0,easing:'ease-out'},
    {transform:tx(-dir,-.30),offset:.11,easing:'ease-out'},
    {transform:tx(dir*.28,.12),offset:.42,easing:'ease-out'},
    {transform:'none',offset:1}],{duration:230});
}
// V8.4.4: one native transform trajectory with impulse, float, weighted fall
// and short friction stop. The source frames are NOT interpolated, warped or
// regenerated. Only the accepted KO uses this path.
function prepareFinisherFlight(to,dir,launchMs,downMs,rm,hitStop,weight,trace){
  if(rm)return ()=>({distance:0,lift:0,motion:null});
  const f=fighter(to),arena=stage(),victim=CHARS[S.chars[to]],layer=f.querySelector('.act.on');
  const la=victim.sprite?.actions?.[victim.sprite?.poses?.launch],kd=victim.sprite?.actions?.[victim.sprite?.poses?.ko];
  const envelope=la?.file==='down.png'&&kd?.file===la.file&&la.frames===7&&kd.frames===7&&
    (la.from||0)===0&&la.count===4&&kd.from===4&&kd.count===3?FINISHER_BOUNDS[victim.id]:null;
  const [lo,hi,top]=envelope||[0,1,0],flipped=f.querySelector('.sprw')?.classList.contains('flip');
  const total=launchMs+downMs,land=launchMs/total;
  let motion=null,finished=false,geometry=null,baseSize=null;
  function fit(dx=0,dy=0){
    const st=arena.getBoundingClientRect(),r=cameraWorldRect(f,st),art=layer?cameraWorldRect(layer,st):r;
    // Remove the current translation on a viewport resize, not the sprite's intrinsic
    // offsets. Existing stage shake moves both rectangles equally.
    const left=art.left-dx+art.width*(flipped?1-hi:lo),
      right=art.left-dx+art.width*(flipped?1-lo:hi),
      highest=art.top-dy+art.height*top;
    const edge=Math.max(4,Math.min(10,st.width*.014,st.height*.026));
    const space=dir>0?st.right-right:left-st.left;
    const headroom=highest-st.top-edge;
    const distance=Math.max(0,Math.min(space-edge,r.width*.95*weight,st.width*.17));
    const lift=Math.max(0,Math.min(headroom,r.height*.32*weight,st.height*.15));
    baseSize=[st.width,st.height,r.width,r.height];
    return {distance:dir*distance,lift,x:dir*distance/Math.max(1,r.width)*100,y:lift/Math.max(1,r.height)*100};
  }
  const tx=(a,b)=>'translate('+geometry.x*a+'%,'+(-geometry.y*b)+'%)';
  function keys(){
    const k=(x,y,o,easing)=>({transform:tx(x,y),offset:o,easing});
    return [
      k(0,0,0,'cubic-bezier(.14,.64,.28,1)'),
      k(.43,.70,land*.19,'cubic-bezier(.22,.50,.45,1)'),
      k(.73,1,land*.46,'linear'),
      k(.86,.78,land*.73,'cubic-bezier(.55,.02,.88,.42)'),
      k(.94,0,land,'cubic-bezier(.08,.7,.22,1)'),
      k(1,0,land+(1-land)*.62,'linear'),
      k(1,0,1,'linear')
    ];
  }
  function publish(){trace.distance=geometry.distance;trace.lift=geometry.lift;trace.safeEnvelope=!!envelope;}
  geometry=fit();publish();
  const done=()=>{
    if(!f.isConnected||!['launch','ko'].includes(f.dataset.pose))return;
    finished=true;f.style.transform=tx(1,0);motion.cancel();
  };
  // Active KO / held pose only. A real viewport rotation/resize refits the SAME
  // animation at its current time; no polling and no second animation.
  function refit(){
    if(!f.isConnected||!['launch','ko'].includes(f.dataset.pose))return;
    const st=arena.getBoundingClientRect(),r=cameraWorldRect(f,st);
    if([st.width,st.height,r.width,r.height].every((v,i)=>Math.abs(v-baseSize[i])<.5))return;
    const t=getComputedStyle(f).transform,m=t==='none'?null:new DOMMatrixReadOnly(t);
    geometry=fit(m?.m41||0,m?.m42||0);publish();
    if(finished)f.style.transform=tx(1,0);
    else try{motion.effect.setKeyframes(keys());}catch(_){}
  }
  return epoch=>{
    // All geometry has already been measured before writing HP/HUD/VFX. The
    // three native animations start on the same origin, with no late reflow.
    motion=f.animate(keys(),{duration:total,delay:hitStop,fill:'both'});
    if(Number.isFinite(epoch))motion.startTime=epoch;
    motion.onfinish=done;
    window.addEventListener('resize',refit,{passive:true});
    finisherFlightCleanup=()=>{window.removeEventListener('resize',refit);motion.onfinish=null;motion.cancel();};
    return {distance:geometry.distance,lift:geometry.lift,motion};
  };
}
// Native, pre-scheduled discrete frames; the compositor advances the
// unchanged pixel cells while the foreground VFX draws. JS never interpolates pixels.
function finishStrip(strip,n,frames,total,epoch){
  if(!strip||!n||!total)return null;
  const keys=frames.map(([frame,t])=>({transform:'translateX('+(-frame/n*100)+'%)',offset:Math.max(0,Math.min(1,t/total)),easing:'steps(1,end)'}));
  const anim=strip.animate(keys,{duration:total,fill:'forwards'});
  if(Number.isFinite(epoch))anim.startTime=epoch;
  finisherStripAnims.push(anim);return anim;
}
function cinematicKO(from, to, job) {
  clearEffects(true);
  const a=CHARS[S.chars[from]], b=CHARS[S.chars[to]], boss=secretVfxRole(a),rm=reducedCombatMotion();
  const specialMs=Sprite.duration(a,'special',true)||2600;
  // Derive the slow-motion cadence from the native sheet timings, not a blanket 4x.
  // The normal launch/ko duration resolver includes a legacy 2x presentation factor.
  const launchNative=(Sprite.duration(b,'launch')||1120)/2,downNative=(Sprite.duration(b,'ko')||800)/2;
  // Deterministic profile across host, guest and teacher, independent of viewport.
  // Heavy attacks transfer slightly more momentum; heavy victims move slightly less.
  const momentum=limit((WEIGHT[a.id]?.[0]||1)/(WEIGHT[b.id]?.[1]||1),.88,1.16);
  const launchMs=Math.round(limit(launchNative*(rm?1:FINISHER.flightScale)*(rm?1:1+(momentum-1)*.28),460,1260));
  const downMs=Math.round(limit(downNative*(rm?1:FINISHER.fallScale),330,700));
  const frames=a.sprite?.actions?.[a.sprite?.poses?.special]?.frames||10;
  const [frame,reach,height,rate,stop]=SPECIAL_CONTACT[a.id]||[7,.88,.45,2.6,160];
  job.info={frame:Math.min(frame,frames),frames,reach,height,ms:specialMs};
  const contactTime=strikeTime(job), windupMs=Math.round(contactTime/rate);
  // Brief punchy hit-stop, then genuinely moving slow motion. No long frozen hold.
  const hitStop=rm?40:Math.round(limit(stop*.43,62,100));
  const finalHold=FINISHER.finalHold+(boss?65:0), retreatMs=FINISHER.retreat;
  const impactMs=DASH_MS+windupMs, releaseMs=impactMs+hitStop;
  const remainingNative=specialMs-contactTime,remainingMs=Math.ceil(remainingNative/FINISHER.recoveryRate);
  const landingMs=releaseMs+launchMs,retreatAt=releaseMs+remainingMs+FINISHER.poseHold;
  // Keep the original special artwork's full lifetime. Its fade can continue
  // behind the knockout/victory pose, without artificially delaying the fighters.
  const specialFxMs=Math.max(1400,remainingNative+(rm?Math.min(65,stop):stop)+500);
  const koFxMs=Sprite.duration(b,'ko',true)||1400;
  const cueMs=Math.ceil(Math.max(retreatAt+retreatMs,landingMs+downMs,impactMs+specialFxMs));
  const totalMs=cueMs+Math.max(finalHold,FINISHER.koCueHold);
  const dir=from==='L'?1:-1,fa=fighter(from),fb=fighter(to),approachGeometry=singleGeometry(job),dx=approachGeometry.dest;
  const place=()=>{fa.getAnimations().forEach(x=>x.cancel());setOffset(from,singleGeometry(job).dest);};
  S.koWinner=from;const started=Date.now();S.koUntil=started+totalMs;
  finisherTrace.starts++;
  const trace=finisherTrace.last={phase:'approach',from,to,matchId:S.match?.id,attempt:S.match?.attempt,attacker:a.id,victim:b.id,boss,started,totalMs,
    contactFrame:job.info.frame,frames,contactTime,windupMs,windupRate:rate,hitStopMs:hitStop,
    specialMs,launchMs,downMs,holdMs:finalHold,impactMs,remainingMs,specialFxMs,koFxMs,
    expectedAnnounceMs:cueMs,koCueHold:FINISHER.koCueHold,landingMs,motion:'compositor-speed-ramp',distance:0,lift:0,momentum,addedMotionLoops:0,bannerMs:FINISHER.bannerMs};
  // V8.8 reuses the existing round overlay; no hidden duplicate K.O. node.
  pose(from,'dash');
  const approach=signatureTravel(from,0,dx,'dash',DASH_MS,approachGeometry.actorHeight);
  fa.animate(approach||[{transform:'translateX(0)'},{transform:'translateX('+dx+'px)'}],{duration:DASH_MS,easing:approach?'linear':'ease-in',fill:'forwards'});
  later(DASH_MS,()=>{
    place();trace.phase='windup';trace.windupAt=Date.now();
    pose(from,'special',specialMs);
    const anim=strikeAnimation(job);if(anim)anim.playbackRate=rate;
    emitTravelVfx('charge',from,point(from,.5),0,windupMs,true);
    cameraCharge(job,windupMs);
    later(windupMs,contact);
  });
  function contact(){
    place();const p=hitPoint(job);
    trace.phase='impact-hold';trace.contact={x:p.contactX,y:p.contactY,tipX:p.tipX,tipY:p.tipY};
    const anim=strikeAnimation(job);if(anim){anim.pause();anim.playbackRate=1;anim.currentTime=contactTime;}
    pose(to,'launch',launchMs);stage().classList.add('mb72-hitstop');
    const victimAnim=fb.querySelector('.act.on .sprs')?.getAnimations()[0];if(victimAnim){victimAnim.pause();victimAnim.currentTime=0;}
    // Measure the already-visible launch art once, BEFORE changing HP, pixel HUD,
    // audio and VFX. The motion track won't need a synchronous layout read later.
    const startFlight=prepareFinisherFlight(to,dir,launchMs,downMs,rm,hitStop,momentum,trace);
    const epoch=Number.isFinite(document.timeline?.currentTime)?Math.max(document.timeline.currentTime,performance.now()):undefined;
    trace.impactAt=Date.now();trace.animationStart=trace.impactAt;trace.releaseAt=trace.impactAt+hitStop;
    registerContact(job);
    Sfx.play('special',a);Sfx.play('hit',b,{level:.38});
    // No K.O. announcement at contact. HP, impact sound and VFX remain immediate.

    // Bake the hit-stop and speed change into native keyframes BEFORE the
    // expensive effect draw. It cannot extend the freeze by delaying a JS timer.
    const attackStrip=fa.querySelector('.act.on .sprs'),victimStrip=fb.querySelector('.act.on .sprs');
    const attackKeys=[[job.info.frame-1,0]],attackTotal=hitStop+remainingMs;
    for(let k=job.info.frame;k<frames;k++){
      attackKeys.push([k,Math.min(attackTotal,hitStop+(k+.0-(job.info.frame-.5))*specialMs/frames/FINISHER.recoveryRate)]);
    }
    attackKeys.push([frames-1,attackTotal]);
    const attackMotion=finishStrip(attackStrip,frames,attackKeys,attackTotal,epoch);
    const launchData=b.sprite?.actions?.[b.sprite?.poses?.launch],koData=b.sprite?.actions?.[b.sprite?.poses?.ko];
    const sameStrip=launchData&&koData&&launchData.file===koData.file&&launchData.frames===koData.frames&&
      (launchData.from||0)+(launchData.count||launchData.frames)===(koData.from||0);
    let downMotion=null;
    if(sameStrip){
      const n=launchData.frames,first=launchData.from||0,count=launchData.count||n,downCount=koData.count||n;
      const downTotal=hitStop+launchMs+downMs,keys=[[first,0]];
      // Recoil -> lift -> longest airborne cell -> descending cell -> ground.
      // The current 4+3 standard uses the approved B timing; other counts remain valid.
      const airborneCue=count===4?[0,.12,.36,.74]:null;
      const groundCue=downCount===3?[0,.23,.53]:null;
      for(let k=1;k<count;k++)keys.push([first+k,hitStop+launchMs*(rm||!airborneCue?k/count:airborneCue[k])]);
      for(let k=0;k<downCount;k++)keys.push([(koData.from||0)+k,hitStop+launchMs+downMs*(rm||!groundCue?k/downCount:groundCue[k])]);
      keys.push([(koData.from||0)+downCount-1,downTotal]);
      downMotion=finishStrip(victimStrip,n,keys,downTotal,epoch);
    }else{
      // Future custom split assets retain the old two-pose fallback.
      if(victimAnim){victimAnim.currentTime=-hitStop;victimAnim.play();}
    }
    stage().classList.remove('mb72-hitstop');
    const flight=startFlight(epoch);trace.distance=flight.distance;trace.lift=flight.lift;
    trace.phase='impact-hold';
    S.koUntil=trace.animationStart+totalMs-impactMs;
    const at=(ms,fn)=>later(Math.max(0,trace.animationStart+ms-Date.now()),fn);
    at(hitStop,()=>{trace.phase='slow-flight';trace.releaseCallbackAt=Date.now();});
    at(hitStop+launchMs,()=>{
      trace.phase='landing';trace.landingAt=Date.now();
      // The original seven-frame strip already reached cell 5. Avoid swapping
      // DOM layers mid-flight, and let it continue all the way to its last cell.
      if(downMotion)fb.dataset.pose='ko';else pose(to,'ko',downMs);
      Sfx.play('ko',a);Sfx.playVoice?.('ko',b);
      if(emitCombatVfx('ko',from,to,point(to,.38),koFxMs,true))finisherShake(boss?16:11,dir);
    });
    let downReady=false,retreatReady=false,cueScheduled=false;
    const beginRetreat=()=>{
      if(combatActive!==job)return;
      const current=offsetX(from);fa.getAnimations().forEach(x=>x.cancel());setOffset(from,0);
      const retreatMotion=fa.animate([{transform:'translateX('+current+'px)'},{transform:'translateX(0)'}],{duration:retreatMs,easing:'ease-out'});
      if(attackMotion){attackMotion.cancel();const i=finisherStripAnims.indexOf(attackMotion);if(i>=0)finisherStripAnims.splice(i,1);}
      pose(from,'guard');
      retreatMotion.finished.then(()=>{if(combatActive!==job)return;retreatReady=true;trace.retreatDoneAt=Date.now();maybeCue();},()=>{});
    };
    at(retreatAt-impactMs,()=>{
      if(combatActive!==job)return;
      if(attackMotion&&attackMotion.playState!=='finished')attackMotion.finished.then(beginRetreat,()=>{});else beginRetreat();
    });
    const showHold=()=>{
      if(combatActive!==job)return;
      fb.dataset.pose='ko';trace.phase='final-hold';trace.holdAt=Date.now();downReady=true;maybeCue();
    };
    const maybeCue=()=>{
      if(combatActive!==job||!downReady||!retreatReady||cueScheduled)return;
      cueScheduled=true;
      // The true final KD cell, attacker recovery and full special-art lifetime
      // must all finish before the fixed pixel cue and Clifford play together.
      const wait=Math.max(0,trace.animationStart+cueMs-impactMs-Date.now(),(trace.specialFxAt||trace.animationStart)+specialFxMs-Date.now());
      const hold=Math.max(finalHold,FINISHER.koCueHold);
      S.koUntil=Date.now()+wait+hold;
      const cue=()=>{
        if(combatActive!==job||S.screen!=='fight'||trace.announceAt)return;
        cameraStop();trace.phase='ko-cue';
        // Derive the label only from the CURRENT host-accepted round report.
        // No new scoring rule, packet, damage, or attack profile. A delayed
        // authoritative packet falls back to neutral K.O.; Perfect is still
        // announced in the original endPoses path when the report arrives.
        const report=S.match?.last;
        const perfect=report?.attempt===S.match?.attempt&&report?.winner===from&&report.reason==='ko'&&report.perfect===true;
        const kind=perfect?'perfect-ko':'ko',title=perfect?'PERFECT K.O.':'K.O.';
        const presented=window.MoneyBattleRoundUI?.present?.(title,perfect?'FLAWLESS VICTORY':'KNOCKOUT',kind,perfect?2150:1400);
        const cueHold=presented&&perfect?2250:hold;
        trace.koCueHold=cueHold;trace.koKind=presented?kind:'ko';trace.authoritative=report?.attempt===S.match?.attempt&&report?.winner===from;
        trace.bannerMs=presented?(perfect?2150:1400):FINISHER.bannerMs;
        trace.totalMs=cueMs+cueHold;
        if(!presented){
          // The approved V8.7 HUD remains an emergency fallback for stale
          // GitHub Pages assets or an unsupported canvas.
          const koBanner=document.createElement('div');
          koBanner.className='fx announce ko mb844-ko';koBanner.textContent='K.O.';
          stage().appendChild(koBanner);later(FINISHER.bannerMs,()=>koBanner.remove());
        }
        try { window.MoneyBattleAura?.finishRound(); } catch (_) {}
        trace.announceAt=Date.now();Sfx.playKOAnnouncer?.(0,cueHold);
        if(presented&&perfect)later(1050,()=>{
          if(combatActive===job&&S.screen==='fight'&&S.match?.id===trace.matchId&&S.match?.attempt===trace.attempt){
            trace.perfectVoicePlayed=!!Sfx.playAnnouncer?.('perfect');
          }
        });
        // Keep the original final down cell, let the approved KO clip finish,
        // then allow the original result/victory scheduler to continue.
        S.koUntil=trace.announceAt+cueHold;
        later(cueHold,()=>{
          if(combatActive!==job)return;
          trace.phase='completed';trace.completedAt=Date.now();finisherTrace.completions++;finishCombatJob(job);
        });
      };
      if(wait>0)later(wait,cue);else cue();
    };
    if(downMotion)downMotion.finished.then(showHold,()=>{});
    else at(hitStop+launchMs+downMs,showHold);

    const enhanced=emitCombatVfx('special',from,to,p,specialFxMs,true);trace.specialFxAt=Date.now();
    if(!enhanced)fx('spark big',p.contactX,p.contactY,'',520);
    jobNumber(job,{...p,x:p.contactX},dir);jobCombo(job);
    if(!cameraFinisher(job,p,flight,hitStop,launchMs,boss))legacyFinisherShake(enhanced?(boss?22:17):13,dir);
  }
}
function perfectKOVoicePlayed(w){
  const t=finisherTrace.last;
  return !!(t?.perfectVoicePlayed&&t.from===w&&t.matchId===S.match?.id&&t.attempt===S.match?.attempt);
}
function playMissPose(t,token){
  pose(t,'miss');const epoch=poseEpoch[t];
  later(700,()=>{if(S.teams[t].token===token&&poseEpoch[t]===epoch&&S.phase==='playing')pose(t,'guard');});
}
function missVisual(t,kind){
  S.visualUntil=Math.max(S.visualUntil||0,Date.now()+700);
  const p=point(t,.14),token=S.teams[t].token;
  Sfx.play('whiff',CHARS[S.chars[t]]);
  fx('tag',p.x,p.y,kind==='wrong'?'MISS':'TIME UP',950);
  // A wrong answer must not override a dash, striking frame or the victim's hurt pose.
  if(combatActive||exchange||lanes.L||lanes.R||reaction[t]||movement[t]||combatQueue.length)deferredMiss[t]={token};
  else playMissPose(t,token);
}
