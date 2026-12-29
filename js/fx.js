// Money Battle V5.1 — additive visual-only bridge. V3.3 combat/audio behavior below stays intact.
// Optional assets are loaded in the background; the old spark is used if VFX is unavailable.
// No index.html, audio.js, game.js, net.js, roster or sprite changes.
(() => {
  try {
    if(typeof window==='undefined'||!document.head) return;
    const version='5.1';
    const url=p=>new URL(p+'?v='+((p==='js/vfx-engine.js'||p==='js/vfx-fallback.js')?(p==='js/vfx-engine.js'?'8.3.1':'5.1.2-mobile-finisher-7.2'):version),document.baseURI).href;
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
    const anchor={...hit,x:hit.x-dir*hit.w*.18,ground:hit.ground??(hit.y+hit.h*.62)};
    return !!engine.emit(stage(),{kind,character:CHARS[S.chars[from]],dir,hit:anchor,
      attacker:point(from,.38),duration,cinematic,paused:()=>!!S.paused||S.screen!=='fight'});
  } catch (_) { return false; }
}
function emitTravelVfx(kind, from, start, dx, duration) {
  try {
    const engine=typeof window!=='undefined'&&window.MoneyBattleVFX;
    if(!engine?.emit)return false;
    const chest={...start,y:start.y-start.h*.12,ground:start.y+start.h*.50};
    return !!engine.emit(stage(),{kind,character:CHARS[S.chars[from]],dir:from==='L'?1:-1,
      attacker:chest,hit:{...chest,x:chest.x+dx},duration,paused:()=>!!S.paused||S.screen!=='fight'});
  } catch (_) {return false;}
}
function secretVfxRole(c) {return ['money-god','mr-million'].includes(String(c?.id||'').toLowerCase().trim().replace(/[ ._]+/g,'-'));}
function clearCombatVfx() {
  try { if(typeof window!=='undefined')window.MoneyBattleVFX?.clear(); } catch (_) {}
}
// ---------- 格斗动画 ----------
function pose(t, p, durationMs=0) { const f = fighter(t); poseEpoch[t]++; f.dataset.pose = p; Sprite.show(f, p, durationMs); }
function point(t, fy, bounds=null) { const s = bounds||stage().getBoundingClientRect(), r = fighter(t).getBoundingClientRect(); return { x:r.left - s.left + r.width / 2, y:r.top - s.top + r.height * fy, w:r.width, h:r.height }; }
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
  stage().appendChild(n); later(ms, () => n.remove()); return n;
}
function announce(content, cls) { fx('announce ' + (cls || ''), null, null, content, cls ? 1700 : 900); }
function clearEffects(keepCombat=false) {
  if(!keepCombat) resetCombatTimeline();
  stage().classList.remove('mb72-hitstop');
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
const FINISHER = Object.freeze({hitStop:160, finalHold:350, retreat:300});
const finisherTrace = {starts:0,completions:0,last:null};
window.MoneyBattleFinisher = Object.freeze({
  audit:()=>({version:'7.2.0',starts:finisherTrace.starts,completions:finisherTrace.completions,
    ...finisherTrace.last,hitStopActive:stage().classList.contains('mb72-hitstop')})
});
// V8.3.2: one contact timeline per arena, independent of quiz/network authority.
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
const deferredMiss={L:null,R:null};
let combatActive=null, combatTimer=null, combatSequence=0;
let combatStats={queued:0,contacts:0,completed:0,peakQueue:0,last:null};
function visibleHP(t){return Math.max(0,Math.min(CONFIG.HP,S.hp[t]+pendingDamage[t]));}
function resetCombatTimeline(){
  clearTimeout(combatTimer?.id);combatTimer=null;combatActive=null;combatQueue.length=0;
  for(const t of TEAMS){if(movement[t]){movement[t].animation.onfinish=null;movement[t].animation.cancel();movement[t]=null;}pendingDamage[t]=0;deferredMiss[t]=null;}
  combatStats={queued:0,contacts:0,completed:0,peakQueue:0,last:null};
}
function combatBusy(){return !!(combatActive||combatQueue.length||movement.L||movement.R);}
function pauseCombat(){
  if(combatTimer?.id!=null){clearTimeout(combatTimer.id);combatTimer.left=Math.max(0,combatTimer.due-performance.now());combatTimer.id=null;}
}
function resumeCombat(){
  if(combatTimer&&combatTimer.id==null)armCombatTimer();
  pumpCombat();
}
function armCombatTimer(){
  if(!combatTimer||S.paused)return;
  const task=combatTimer;task.due=performance.now()+task.left;
  task.id=setTimeout(()=>{if(combatTimer!==task)return;combatTimer=null;task.fn();},task.left);
}
function combatDelay(ms,fn){
  clearTimeout(combatTimer?.id);combatTimer={left:Math.max(0,ms),id:null,fn};armCombatTimer();
}
function offsetX(t){
  const transform=getComputedStyle(fighter(t)).transform;
  return transform==='none'?0:new DOMMatrixReadOnly(transform).m41;
}
function homePoint(t,fy,bounds){const p=point(t,fy,bounds);p.x-=offsetX(t);return p;}
function moveCombat(t,dest,ms,easing,done){
  const f=fighter(t),from=offsetX(t),old=movement[t];
  if(old){old.animation.onfinish=null;old.animation.cancel();}
  f.style.transform='translateX('+from+'px)';
  const animation=f.animate([{transform:'translateX('+from+'px)'},{transform:'translateX('+dest+'px)'}],{duration:ms,easing,fill:'forwards'});
  const record=movement[t]={animation,dest};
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
  const f=fighter(job.from),p=f.getBoundingClientRect(),layer=f.querySelector('.act[data-p~="'+job.action+'"]');
  if(!layer)return {width:p.width,height:p.height,top:p.top};
  // Measure this existing strip even when hidden; no canvas or new image decoding.
  const hidden=!layer.classList.contains('on');
  if(hidden){layer.style.visibility='hidden';layer.style.display='block';}
  const r=layer.getBoundingClientRect();
  if(hidden){layer.style.display='';layer.style.visibility='';}
  return {width:r.width||p.width,height:r.height||p.height,top:r.height?r.top:p.top};
}
function approach(job){
  const bounds=stage().getBoundingClientRect(),a=homePoint(job.from,.5,bounds),b=homePoint(job.to,.5,bounds);
  const box=strikeBox(job),dir=job.from==='L'?1:-1;
  const gap=Math.max(b.w*.27,box.width*(job.info.reach-.5)+b.w*.18);
  const dest=dir*Math.max(0,(b.x-a.x)*dir-gap);
  return {bounds,a,b,dest,dir};
}
function registerContact(job){
  if(job.contact)return;
  job.contact=true;pendingDamage[job.to]=Math.max(0,pendingDamage[job.to]-job.damage);
  combatStats.contacts++;job.phase='impact';job.impactAt=Date.now();
  renderHP();
}
function jobCombo(job){
  const n=fx('combo '+job.from,null,null,'<b>'+CHARS[S.chars[job.from]][S.lang].move+'!</b>',850);
  n.dataset.combatStreak=String(job.streak);n.dataset.combatAnswer=String(job.answer);n.dataset.combatKo=job.ko?'1':'0';
}
function jobNumber(job,b,dir){
  const n=fx('num',b.x+dir*b.w*.25,b.y-b.h*.08,'−'+job.damage,900);n.dataset.combatKo=job.ko?'1':'0';
}
function finishCombatJob(job){
  if(combatActive!==job)return;
  combatStats.completed++;job.phase='completed';combatActive=null;
  pumpCombat();
}
function pumpCombat(){
  if(S.paused||S.screen!=='fight'||combatActive)return;
  const next=combatQueue[0];
  if(!next){
    for(const t of TEAMS){const miss=deferredMiss[t];if(miss&&!movement[t]){deferredMiss[t]=null;if(S.phase==='playing'&&S.teams[t].token===miss.token)playMissPose(t,miss.token);}}
    return;
  }
  // Never cut off a normal retreat to start a cinematic. Normal counters may
  // begin while the opponent retreats: the destination is their HOME position.
  if(next.ko&&(movement.L||movement.R))return;
  const job=combatActive=combatQueue.shift();
  combatStats.last=job;job.phase='approach';job.startedAt=Date.now();
  if(job.ko){cinematicKO(job.from,job.to,job);return;}
  job.info=contactInfo(job);
  const {dest,dir}=approach(job),start=point(job.from,.5),dx=dest-offsetX(job.from);
  pose(job.from,'dash');deferredMiss[job.from]=null;deferredMiss[job.to]=null;
  moveCombat(job.from,dest,DASH_MS,'ease-in',()=>{
    if(combatActive!==job)return;
    // A rotated phone can change home positions during the dash; use the new layout.
    const target=approach(job).dest;
    fighter(job.from).style.transform=target?'translateX('+target+'px)':'';
    pose(job.from,job.action);job.phase='windup';
    const ms=job.info.ms,delay=ms*(job.info.frame-.5)/job.info.frames;
    combatDelay(delay,()=>{
      if(combatActive!==job)return;
      const geometry=approach(job);
      fighter(job.from).style.transform=geometry.dest?'translateX('+geometry.dest+'px)':'';
      const b=point(job.to,.38),box=strikeBox(job);
      b.ground=b.y+b.h*.62;
      b.y=Math.max(b.y-b.h*.25,Math.min(b.y+b.h*.35,box.top-geometry.bounds.top+box.height*job.info.height));
      pose(job.to,'hurt');registerContact(job);
      Sfx.play(job.action==='jab'?'punch':'kick',CHARS[S.chars[job.from]]);
      Sfx.play('hit',CHARS[S.chars[job.to]],{level:.48});
      const enhanced=emitCombatVfx(job.action==='jab'?'punch':'kick',job.from,job.to,b);
      if(!enhanced)fx('spark big',b.x-dir*b.w*.18,b.y,'',520);
      jobNumber(job,b,dir);jobCombo(job);
      shake(enhanced?(job.action==='jab'?9:13):7);
      // Preserve the complete attack AND hit strip before yielding the actors.
      const recovery=Math.max(ms-delay,Sprite.duration(CHARS[S.chars[job.to]],'hurt')||400);
      combatDelay(recovery,()=>{
        if(combatActive!==job)return;
        pose(job.from,'guard');pose(job.to,'guard');job.phase='retreat';
        moveCombat(job.from,0,150,'ease-out',()=>pumpCombat());
        finishCombatJob(job);
      });
    });
  });
  emitTravelVfx('dash',job.from,start,dx,DASH_MS);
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
window.MoneyBattleCombat=Object.freeze({
  audit:()=>({version:'8.3.2',busy:combatBusy(),active:combatActive?{...combatActive,info:combatActive.info?{...combatActive.info}:undefined}:null,
    retreating:TEAMS.filter(t=>movement[t]&&combatActive?.from!==t),
    hp:{...S.hp},displayHP:{L:visibleHP('L'),R:visibleHP('R')},pending:{...pendingDamage},
    ...combatStats,last:combatStats.last?{...combatStats.last,info:combatStats.last.info?{...combatStats.last.info}:undefined}:null,queueDepth:combatQueue.length}),
  visibleHP
});
// 必杀终结：只在最后一击启动，素材采用同一段 down.png 的原有分段。
function cinematicKO(from, to, job) {
  clearEffects(true);
  const a = CHARS[S.chars[from]], b = CHARS[S.chars[to]];
  const specialMs = Sprite.duration(a, 'special', true) || 2600;
  const launchMs = Sprite.duration(b, 'launch', true) || 2240;
  const downMs = Sprite.duration(b, 'ko', true) || 1400;
  const {hitStop, finalHold, retreat:retreatMs} = FINISHER;
  const totalMs=DASH_MS+hitStop+Math.max(specialMs+retreatMs,launchMs+downMs)+finalHold;
  const dir = from === 'L' ? 1 : -1, fa = fighter(from);
  const bounds=stage().getBoundingClientRect(),pa = point(from, .5,bounds), pb = point(to, .5,bounds);
  const dx = dir * Math.max(0, (pb.x - pa.x) * dir - pa.w * 1.05);
  S.koWinner = from;
  const started=Date.now();
  S.koUntil = started + totalMs;
  finisherTrace.starts++;
  const trace=finisherTrace.last={phase:'approach',from,to,attacker:a.id,victim:b.id,
    started,totalMs,hitStopMs:hitStop,specialMs,launchMs,downMs,holdMs:finalHold};
  pose(from, 'dash');
  fa.animate([{ transform:'translateX(0)' }, { transform:`translateX(${dx}px)` }], { duration:DASH_MS, easing:'ease-in', fill:'forwards' });
  emitTravelVfx('charge', from, pa, dx, DASH_MS);
  later(DASH_MS, () => {
    const p = point(to, .38);
    // One intentional contact freeze; not a repeated frame-rate or global time-scale change.
    trace.phase='impact-hold';trace.impactAt=Date.now();
    stage().classList.add('mb72-hitstop');
    pose(from, 'special', specialMs); pose(to, 'launch', launchMs);
    registerContact(job);
    Sfx.play('special', a); Sfx.play('hit', b, { level:.38 });
    const enhanced = emitCombatVfx('special', from, to, p, specialMs+hitStop, true);
    if (!enhanced) fx('spark big', p.x - dir * p.w * .18, p.y, '', 520);
    jobNumber(job,p,dir);jobCombo(job);
    shake(enhanced ? (secretVfxRole(a) ? 22 : 17) : 13);
  });
  later(DASH_MS + hitStop, () => {
    stage().classList.remove('mb72-hitstop');
    trace.phase='slow-flight';trace.releaseAt=Date.now();
  });
  later(DASH_MS + hitStop + launchMs, () => {
    trace.phase='landing';trace.landingAt=Date.now();
    pose(to, 'ko', downMs); announce('K.O.', 'ko'); Sfx.play('ko', a); Sfx.playVoice?.('ko', b);
    if (emitCombatVfx('ko', from, to, point(to,.38), downMs, true)) shake(secretVfxRole(a) ? 16 : 11);
  });
  later(DASH_MS + hitStop + specialMs, () => {
    fa.getAnimations().forEach(x => x.cancel());
    fa.animate([{ transform:`translateX(${dx}px)` }, { transform:'translateX(0)' }], { duration:retreatMs, easing:'ease-out' });
    pose(from, 'guard');
  });
  later(totalMs-finalHold,()=>{trace.phase='final-hold';trace.holdAt=Date.now();});
  later(totalMs,()=>{trace.phase='completed';trace.completedAt=Date.now();finisherTrace.completions++;finishCombatJob(job);});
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
  if(combatActive||movement[t]||combatQueue.length)deferredMiss[t]={token};
  else playMissPose(t,token);
}
