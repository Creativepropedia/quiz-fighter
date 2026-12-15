// ---------- 格斗动画 ----------
function pose(t, p) { const f = fighter(t); f.dataset.pose = p; Sprite.show(f, p); }
function point(t, fy) { const s = stage().getBoundingClientRect(), r = fighter(t).getBoundingClientRect(); return { x:r.left - s.left + r.width / 2, y:r.top - s.top + r.height * fy, w:r.width, h:r.height }; }
function shake(px) { stage().animate([0, 1, 2, 3, 4, 5].map(i => ({ transform:i === 5 ? 'none' : `translate(${(i % 2 ? -1 : 1) * px}px,${(i % 3 - 1) * px * .6}px)` })), { duration:240, easing:'linear' }); }
function fx(cls, x, y, content, ms) {
  const n = document.createElement('div'); n.className = 'fx ' + cls;
  if (x !== null) { n.style.left = x + 'px'; n.style.top = y + 'px'; }
  if (content) n.innerHTML = content;
  stage().appendChild(n); later(ms, () => n.remove()); return n;
}
function announce(content, cls) { fx('announce ' + (cls || ''), null, null, content, cls ? 1700 : 900); }
function clearEffects() {
  S.fxTimers.forEach(clearTimeout); S.fxTimers = [];
  $$('.fx').forEach(n => n.remove());
  for (const t of TEAMS) { const f = fighter(t); f.getAnimations().forEach(a => a.cancel()); pose(t, 'guard'); }
  stage().getAnimations().forEach(a => a.cancel());
}
const DASH_MS = 170;
function attackVisual(from, to, ko) {
  const dir = from === 'L' ? 1 : -1, fa = fighter(from);
  const pa = point(from, .5), pb = point(to, .5), dx = dir * Math.max(0, (pb.x - pa.x) * dir - pa.w * 1.05);
  pose(from, 'dash');
  fa.animate([{ transform:'translateX(0)' }, { transform:`translateX(${dx}px)` }], { duration:DASH_MS, easing:'ease-in', fill:'forwards' });
  const ta = S.teams[from].token, tb = S.teams[to].token;
  later(DASH_MS, () => {
    const b = point(to, .38);
    pose(from, ko ? 'special' : Math.random() < .5 ? 'jab' : 'kick'); pose(to, ko ? 'launch' : 'hurt');
    Sfx.play(ko ? 'special' : 'hit', CHARS[S.chars[from]]);
    fx('spark big', b.x - dir * b.w * .18, b.y, '', 520);
    fx('num', b.x + dir * b.w * .25, b.y - b.h * .08, '−' + CONFIG.DMG, 900);
    fx('combo ' + from, null, null, `<b>${CHARS[S.chars[from]][S.lang].move}!</b>`, 850);
    shake(ko ? 13 : 7);
  });
  later(DASH_MS + 650, () => {
    fa.getAnimations().forEach(x => x.cancel()); fa.animate([{ transform:`translateX(${dx}px)` }, { transform:'translateX(0)' }], { duration:150, easing:'ease-out' });
    if (S.phase === 'over' && ko) { pose(to, 'ko'); announce('K.O.', 'ko'); Sfx.play('ko'); }
    else { if (S.teams[from].token === ta) pose(from, 'guard'); if (S.teams[to].token === tb) pose(to, 'guard'); }
  });
}
function missVisual(t, kind) {
  const p = point(t, .14); pose(t, 'miss'); Sfx.play('wrong');
  fx('tag', p.x, p.y, kind === 'wrong' ? 'MISS' : 'TIME UP', 950);
  const token = S.teams[t].token;
  later(700, () => { if (S.teams[t].token === token && S.phase === 'playing') pose(t, 'guard'); });
}
