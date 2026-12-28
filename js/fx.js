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
    const anchor={...hit,x:hit.x-dir*hit.w*.18,ground:hit.y+hit.h*.62};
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
function pose(t, p, durationMs=0) { const f = fighter(t); f.dataset.pose = p; Sprite.show(f, p, durationMs); }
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
function clearEffects() {
  stage().classList.remove('mb72-hitstop');
  if(finisherTrace.last && !['completed','cancelled'].includes(finisherTrace.last.phase))finisherTrace.last.phase='cancelled';
  clearCombatVfx();
  S.fxTimers.forEach(clearTimeout); S.fxTimers = [];
  S.visualUntil = 0; S.koUntil = 0; S.koWinner = null;
  $$('.fx').forEach(n => n.remove());
  for (const t of TEAMS) { const f = fighter(t); f.getAnimations().forEach(a => a.cancel()); pose(t, 'guard'); }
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
function attackVisual(from, to, ko) {
  if (ko) return cinematicKO(from, to);
  S.visualUntil = Math.max(S.visualUntil || 0, Date.now() + DASH_MS + 650 + 150);
  const dir = from === 'L' ? 1 : -1, fa = fighter(from);
  const bounds=stage().getBoundingClientRect(),pa = point(from, .5,bounds), pb = point(to, .5,bounds), dx = dir * Math.max(0, (pb.x - pa.x) * dir - pa.w * 1.05);
  pose(from, 'dash');
  fa.animate([{ transform:'translateX(0)' }, { transform:`translateX(${dx}px)` }], { duration:DASH_MS, easing:'ease-in', fill:'forwards' });
  emitTravelVfx('dash', from, pa, dx, DASH_MS);
  const ta = S.teams[from].token, tb = S.teams[to].token;
  later(DASH_MS, () => {
    const b = point(to, .38);
    const action = Math.random() < .5 ? 'jab' : 'kick';
    pose(from, action); pose(to, 'hurt');
    Sfx.play(action === 'jab' ? 'punch' : 'kick', CHARS[S.chars[from]]);
    Sfx.play('hit', CHARS[S.chars[to]], { level:.48 });
    const enhanced = emitCombatVfx(action === 'jab' ? 'punch' : 'kick', from, to, b);
    if (!enhanced) fx('spark big', b.x - dir * b.w * .18, b.y, '', 520);
    fx('num', b.x + dir * b.w * .25, b.y - b.h * .08, '−' + CONFIG.DMG, 900);
    fx('combo ' + from, null, null, `<b>${CHARS[S.chars[from]][S.lang].move}!</b>`, 850);
    shake(enhanced ? (action === 'jab' ? 9 : 13) : 7);
  });
  later(DASH_MS + 650, () => {
    fa.getAnimations().forEach(x => x.cancel()); fa.animate([{ transform:`translateX(${dx}px)` }, { transform:'translateX(0)' }], { duration:150, easing:'ease-out' });
    if (S.phase === 'over' && ko) { pose(to, 'ko'); announce('K.O.', 'ko'); Sfx.play('ko'); }
    else { if (S.teams[from].token === ta) pose(from, 'guard'); if (S.teams[to].token === tb) pose(to, 'guard'); }
  });
}
// 必杀终结：只在最后一击启动，素材采用同一段 down.png 的原有分段。
function cinematicKO(from, to) {
  clearEffects();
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
    Sfx.play('special', a); Sfx.play('hit', b, { level:.38 });
    const enhanced = emitCombatVfx('special', from, to, p, specialMs+hitStop, true);
    if (!enhanced) fx('spark big', p.x - dir * p.w * .18, p.y, '', 520);
    fx('num', p.x + dir * p.w * .25, p.y - p.h * .08, '−' + CONFIG.DMG, 900);
    fx('combo ' + from, null, null, `<b>${a[S.lang].move}!</b>`, 850);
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
  later(totalMs,()=>{trace.phase='completed';trace.completedAt=Date.now();finisherTrace.completions++;});
}
function missVisual(t, kind) {
  S.visualUntil = Math.max(S.visualUntil || 0, Date.now() + 700);
  const p = point(t, .14); pose(t, 'miss'); Sfx.play('whiff', CHARS[S.chars[t]]);
  fx('tag', p.x, p.y, kind === 'wrong' ? 'MISS' : 'TIME UP', 950);
  const token = S.teams[t].token;
  later(700, () => { if (S.teams[t].token === token && S.phase === 'playing') pose(t, 'guard'); });
}
