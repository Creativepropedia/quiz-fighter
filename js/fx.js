// Money Battle V5.1 — additive visual-only bridge. V3.3 combat/audio behavior below stays intact.
// Optional assets are loaded in the background; the old spark is used if VFX is unavailable.
// No index.html, audio.js, game.js, net.js, roster or sprite changes.
(() => {
  try {
    if(typeof window==='undefined'||!document.head) return;
    const version='5.1';
    const url=p=>new URL(p+'?v='+(p==='js/vfx-engine.js'?'5.1.2-mobile':version),document.baseURI).href;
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
function emitCombatVfx(kind, from, to, hit, duration) {
  try {
    const engine=typeof window!=='undefined'&&window.MoneyBattleVFX;
    if(!engine?.emit)return false;
    const dir=from==='L'?1:-1;
    const anchor={...hit,x:hit.x-dir*hit.w*.18,ground:hit.y+hit.h*.62};
    return !!engine.emit(stage(),{kind,character:CHARS[S.chars[from]],dir,hit:anchor,
      attacker:point(from,.38),duration,paused:()=>!!S.paused||S.screen!=='fight'});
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
function pose(t, p) { const f = fighter(t); f.dataset.pose = p; Sprite.show(f, p); }
function point(t, fy) { const s = stage().getBoundingClientRect(), r = fighter(t).getBoundingClientRect(); return { x:r.left - s.left + r.width / 2, y:r.top - s.top + r.height * fy, w:r.width, h:r.height }; }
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
  clearCombatVfx();
  S.fxTimers.forEach(clearTimeout); S.fxTimers = [];
  S.visualUntil = 0; S.koUntil = 0; S.koWinner = null;
  $$('.fx').forEach(n => n.remove());
  for (const t of TEAMS) { const f = fighter(t); f.getAnimations().forEach(a => a.cancel()); pose(t, 'guard'); }
  stage().getAnimations().forEach(a => a.cancel());
}
const DASH_MS = 170;
function attackVisual(from, to, ko) {
  if (ko) return cinematicKO(from, to);
  S.visualUntil = Math.max(S.visualUntil || 0, Date.now() + DASH_MS + 650 + 150);
  const dir = from === 'L' ? 1 : -1, fa = fighter(from);
  const pa = point(from, .5), pb = point(to, .5), dx = dir * Math.max(0, (pb.x - pa.x) * dir - pa.w * 1.05);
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
  const specialMs = Sprite.duration(a, 'special') || 1300;
  const launchMs = Sprite.duration(b, 'launch') || 1120;
  const downMs = Sprite.duration(b, 'ko') || 800;
  const retreatMs = 300;
  const dir = from === 'L' ? 1 : -1, fa = fighter(from);
  const pa = point(from, .5), pb = point(to, .5);
  const dx = dir * Math.max(0, (pb.x - pa.x) * dir - pa.w * 1.05);
  S.koWinner = from;
  S.koUntil = Date.now() + DASH_MS + Math.max(specialMs + retreatMs, launchMs + downMs);
  pose(from, 'dash');
  fa.animate([{ transform:'translateX(0)' }, { transform:`translateX(${dx}px)` }], { duration:DASH_MS, easing:'ease-in', fill:'forwards' });
  emitTravelVfx('charge', from, pa, dx, DASH_MS);
  later(DASH_MS, () => {
    const p = point(to, .38);
    pose(from, 'special'); pose(to, 'launch');
    Sfx.play('special', a); Sfx.play('hit', b, { level:.38 });
    const enhanced = emitCombatVfx('special', from, to, p, specialMs);
    if (!enhanced) fx('spark big', p.x - dir * p.w * .18, p.y, '', 520);
    fx('num', p.x + dir * p.w * .25, p.y - p.h * .08, '−' + CONFIG.DMG, 900);
    fx('combo ' + from, null, null, `<b>${a[S.lang].move}!</b>`, 850);
    shake(enhanced ? (secretVfxRole(a) ? 22 : 17) : 13);
  });
  later(DASH_MS + launchMs, () => {
    pose(to, 'ko'); announce('K.O.', 'ko'); Sfx.play('ko', a); Sfx.playVoice?.('ko', b);
    if (emitCombatVfx('ko', from, to, point(to,.38), downMs)) shake(secretVfxRole(a) ? 16 : 11);
  });
  later(DASH_MS + specialMs, () => {
    fa.getAnimations().forEach(x => x.cancel());
    fa.animate([{ transform:`translateX(${dx}px)` }, { transform:'translateX(0)' }], { duration:retreatMs, easing:'ease-out' });
    pose(from, 'guard');
  });
}
function missVisual(t, kind) {
  S.visualUntil = Math.max(S.visualUntil || 0, Date.now() + 700);
  const p = point(t, .14); pose(t, 'miss'); Sfx.play('whiff', CHARS[S.chars[t]]);
  fx('tag', p.x, p.y, kind === 'wrong' ? 'MISS' : 'TIME UP', 950);
  const token = S.teams[t].token;
  later(700, () => { if (S.teams[t].token === token && S.phase === 'playing') pose(t, 'guard'); });
}
