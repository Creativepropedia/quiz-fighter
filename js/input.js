// ---------- 输入 ----------
function act(b) {
  const a = b.dataset.act, t = b.dataset.team;
  switch (a) {
    case 'choose': return choose(t, +b.dataset.i);
    case 'lock': return lock(t);
    case 'pick': return pick(t, +b.dataset.c);
    case 'ready': return ready(t);
    case 'teacher': RoomAccess.prepareJoin(); S.joinMsg = ''; S.spectator = true; return go('join');
    case 'local': S.online = false; S.names = { L:'P1', R:'P2' }; S.pick = { L:{ c:0, ready:false }, R:{ c:1, ready:false } }; return go('select');
    case 'online': RoomAccess.prepareJoin(); S.joinMsg = ''; S.spectator = false; return go('join');
    case 'join': return joinRoom();
    case 'room-mode': return RoomAccess.selectMode(b.dataset.roomMode);
    case 'room-create': return joinRoom(true);
    case 'room-invite': return RoomAccess.showInvite();
    case 'room-invite-close': return RoomAccess.hideInvite();
    case 'room-copy-classroom': return RoomAccess.copyInvite('classroom');
    case 'room-copy-player': return RoomAccess.copyInvite('player');
    case 'room-copy-teacher': return RoomAccess.copyInvite('teacher');
    case 'menu': if (S.screen === 'fight' && S.paused === 'user' && !armed('menu')) return; return toMenu();
    case 'pause': pauseGame('user', S.name); if (S.online&&S.match&&!S.spectator) netSend({ t:'pause',...Match.tag() }); return;
    case 'resume': resumeGame(); if (S.online&&S.match&&!S.spectator) netSend({ t:'resume',...Match.tag() }); return;
    case 'restart': if (armed('restart')) restartLocal(); return;
    case 'rematch': return toSelect();
    case 'mute': Sfx.toggle(); return render();
    case 'lang': S.lang = S.lang === 'zh' ? 'en' : 'zh'; return render();
  }
}
// UI audio only; button actions, lock and keyboard/network behavior remain the same.
function uiButtonSound(b){
  if(b.dataset.act==='lock')return;
  const a=b.dataset.act,t=b.dataset.team;
  const cue=a==='pick'?'pick':a==='ready'?(pickOf(t)?.ready?'cancel':'ready'):['local','online','teacher','join','room-create'].includes(a)?'mode':'click';
  if(Sfx.playUI)Sfx.playUI(cue,cue==='ready'?.85:cue==='click'?.60:.75);
  else Sfx.play('click');
}
// V8.1: the three home buttons alone may wait behind a cosmetic impact cover.
function activateButton(b, event=null) {
  if (S.screen === 'menu' && window.MoneyBattleMenu?.activate(b, () => act(b), () => uiButtonSound(b), event)) return;
  uiButtonSound(b); act(b);
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('[data-act]');
  if (!b || e.button > 0) return;
  e.preventDefault(); if (!b.disabled) { activateButton(b,e); }
});
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act]'); if (b && e.detail === 0 && !b.disabled) { activateButton(b,e); } });
document.addEventListener('contextmenu', e => { if (e.target.closest?.('[data-act]')) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('#nameIn,#roomIn')) joinRoom(); });
addEventListener('pagehide', () => {
  if (wire) netSend({ t:'leave' });
});
