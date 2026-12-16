// ---------- 输入 ----------
function act(b) {
  const a = b.dataset.act, t = b.dataset.team;
  switch (a) {
    case 'choose': return choose(t, +b.dataset.i);
    case 'lock': return lock(t);
    case 'pick': return pick(t, +b.dataset.c);
    case 'ready': return ready(t);
    case 'teacher': S.joinMsg = ''; S.spectator = true; return go('join');
    case 'local': S.online = false; S.names = { L:'P1', R:'P2' }; S.pick = { L:{ c:0, ready:false }, R:{ c:1, ready:false } }; return go('select');
    case 'online': S.joinMsg = ''; S.spectator = false; return go('join');
    case 'join': return joinRoom();
    case 'menu': if (S.screen === 'fight' && S.paused === 'user' && !armed('menu')) return; return toMenu();
    case 'pause': pauseGame('user', S.name); if (S.online) netSend({ t:'pause' }); return;
    case 'resume': resumeGame(); if (S.online) netSend({ t:'resume' }); return;
    case 'restart': if (armed('restart')) restartLocal(); return;
    case 'rematch': return toSelect();
    case 'mute': Sfx.toggle(); return render();
    case 'lang': S.lang = S.lang === 'zh' ? 'en' : 'zh'; return render();
  }
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-act]');
  if (!b || e.button > 0) return;
  e.preventDefault(); if (!b.disabled) { if (b.dataset.act !== 'lock') Sfx.play('click'); act(b); }
});
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && e.detail === 0 && !b.disabled) act(b); });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-act]')) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('#nameIn,#roomIn')) joinRoom(); });
addEventListener('pagehide', () => {
  if (wire) netSend({ t:'leave' });
});
