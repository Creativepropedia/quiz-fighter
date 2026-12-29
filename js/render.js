// ---------- 画面 ----------
function renderTimers() {
  for (const t of TEAMS) {
    const el = $('#timer-' + t), team = S.teams[t];
    let text,cls;
    if (S.phase === 'idle') { text=CONFIG.TIME; cls='teamTimer'; }
    else if (!viewer(t)) { text=`${Math.min(team.answered, S.order.length)}/${S.order.length}`; cls='teamTimer paused'; }
    else if (team.status === 'active') { text=team.remaining; cls='teamTimer' + (team.remaining <= 5 ? ' low' : ''); }
    else { text=team.status === 'done' ? 'DONE' : team.result === 'correct' ? '✓' : team.result === 'wrong' ? '×' : '—'; cls='teamTimer paused'; }
    // Presentation only. The original 100ms quiz tick, deadlines and networking stay untouched.
    if(el.textContent!==String(text))el.textContent=text;
    if(el.className!==cls)el.className=cls;
  }
}
function renderHP() {
  for (const t of TEAMS) {
    const box = $('.hpbox.' + t), hp = visibleHP(t);
    const transform=`scaleX(${hp / CONFIG.HP})`;
    box.querySelectorAll('.hpbar i').forEach(i=>{if(i.style.transform!==transform)i.style.transform=transform;});
    mb71Text(box.querySelector('.hpnum'),hp+' / '+CONFIG.HP);
    box.dataset.hudHp=hp<=20?'danger':hp<=40?'warn':'normal';
  }
}
function hudName(t) { return (t === 'L' ? 'P1 ' : 'P2 ') + (S.online ? S.names[t] : CHARS[S.chars[t]][S.lang].name); }
function renderTeam(t) {
  const L = T[S.lang], team = S.teams[t], pad = $('#pad-' + t), bubble = fighter(t).querySelector('.bubble');
  mb71Hidden(pad, S.screen !== 'fight' || !viewer(t));
  if (!viewer(t)) { bubble.className = 'bubble ' + (team.result || ''); bubble.textContent = team.result ? L[team.result] : S.phase === 'playing' && !S.intro ? L.thinking : ''; return; }
  if (S.intro) {
    bubble.className = 'bubble'; bubble.textContent = '';
    pad.classList.toggle('done', false);
    pad.querySelector('.q').textContent = S.lang === 'zh' ? '准备战斗…' : 'Get ready…';
    pad.querySelector('.progress').textContent = '';
    pad.querySelector('.cat').textContent = '';
    pad.querySelector('.feedback').textContent = '';
    mb71Hidden(pad.querySelector('.opts'), true);
    const lockBtn = pad.querySelector('.lock');
    mb71Hidden(lockBtn, S.spectator); lockBtn.disabled = true; lockBtn.textContent = L.lock;
    return;
  }
  const q = getQuestion(t);
  pad.classList.toggle('done', team.status === 'done');
  pad.querySelector('.progress').textContent = L.progress(Math.min(team.index + 1, S.order.length), S.order.length);
  const feedback = pad.querySelector('.feedback'), opts = pad.querySelector('.opts'), lockBtn = pad.querySelector('.lock'), qEl = pad.querySelector('.q');
  bubble.className = 'bubble ' + (team.result || '');
  bubble.textContent = team.status === 'active' ? (S.phase === 'over' ? '' : L.thinking) : team.status === 'feedback' ? L[team.result] : team.status === 'done' ? L.done : '';
  if (!q) { qEl.textContent = L.done; mb71Hidden(opts, true); mb71Hidden(lockBtn, true); feedback.textContent = ''; pad.querySelector('.cat').textContent = ''; return; }
  const text = q[S.lang], rival = S.teams[other(t)], playing = S.phase === 'playing' && !S.paused;
  // 对手还没答这一题时，不亮出选项对错，否则另一队看一眼就知道答案
  const revealOK = team.status === 'feedback' && rival.answered > team.index;
  pad.querySelector('.cat').textContent = CAT[q.c][S.lang];
  qEl.textContent = text.q; mb71Hidden(opts, false); mb71Hidden(lockBtn, S.spectator);
  pad.querySelectorAll('.opt').forEach((b, i) => {
    const picked = team.selected === i, resolved = team.status === 'feedback';
    b.querySelector('span').textContent = text.o[i];
    b.disabled = S.spectator || !playing || team.status !== 'active';
    b.classList.toggle('picked', picked && !resolved);
    b.classList.toggle('answer', revealOK && q.a === i);
    b.classList.toggle('miss', revealOK && picked && team.result !== 'correct');
  });
  if (team.status === 'feedback') { feedback.className = 'feedback ' + (team.result === 'correct' ? 'good' : 'bad'); feedback.textContent = revealOK ? L.feedback(team.result, LETTER[q.a], text.e) : L.feedbackStatus(team.result); }
  else { feedback.className = 'feedback'; feedback.textContent = team.status === 'active' ? L.thinking : ''; }
  lockBtn.disabled = !playing || team.status !== 'active' || team.selected === null;
  lockBtn.className = 'lock ' + (team.result || '');
  lockBtn.textContent = team.status === 'active' ? L.lock : team.status === 'feedback' ? L[team.result] : L.done;
}
function mb71Hidden(el,value){const v=!!value;if(el.hidden!==v)el.hidden=v;}
function mb71Text(el,value){if(el.textContent!==String(value))el.textContent=value;}
function renderSelect() {
  const L = T[S.lang], opp = S.online && !S.spectator ? oppPeer() : null;
  mb71Text($('#selRoom'), S.online ? `${L.room}: ${S.room}` : '');
  for (const t of TEAMS) {
    const el = $('#sel-' + t), p = pickOf(t), ctl = canControl(t), lp = pickOf('L');
    el.classList.toggle('ctl', ctl); el.classList.toggle('absent', !p); el.classList.toggle('ready', !!p && p.ready);
    el.classList.toggle('alt', t === 'R' && !!p && !!lp && lp.c === p.c);
    mb71Text(el.querySelector('.pn'), t === 'L' ? L.p1 : L.p2);
    mb71Text(el.querySelector('.pname'), S.online ? (p ? S.names[t] : L.waitOpp) : '');
    const c = p ? CHARS[p.c] : null, pv = el.querySelector('.pv'), key = p ? String(p.c) : '';
    if (pv.dataset.c !== key) { pv.dataset.c = key; pv.innerHTML = c ? fighterSVG(c, t === 'R') : ''; }
    mb71Text(el.querySelector('.cname'), c ? c[S.lang].name : '—');
    mb71Text(el.querySelector('.cmove'), c ? `${L.move}：${c[S.lang].move}` : '');
    mb71Text(el.querySelector('.cquote'), c ? `"${c[S.lang].quote}"` : '');
    el.querySelectorAll('.tile').forEach((b, i) => {
      const lk = !Progress.isUnlocked(CHARS[i],t);
      b.disabled = !ctl || !p || p.ready || S.starting || lk; b.classList.toggle('on', !!p && p.c === i); b.classList.toggle('locked', lk);
      mb71Text(b.querySelector('.tn'), lk ? L.lockHint(CHARS[i].unlock) : CHARS[i][S.lang].name);
    });
    const rb = el.querySelector('.rdy');
    mb71Hidden(rb, S.spectator); rb.disabled = !ctl || !p || S.starting || (S.online && !opp);
    mb71Text(rb, S.starting ? (S.lang === 'zh' ? '加载角色…' : 'Loading fighters…') : !ctl ? (p && p.ready ? L.oppReady : L.oppPicking) : S.online && !opp ? L.waitBtn : p.ready ? L.unready : L.ready);
  }
}
function renderFight() {
  const L = T[S.lang], playing = S.phase === 'playing', over = S.phase === 'over';
  $('#scr-fight').classList.toggle('online', S.online && !S.spectator);
  $('#roomTag').textContent = S.online ? `${L.room}: ${S.room}` : '';
  mb71Hidden($('#pauseBtn'), !playing || S.spectator);
  for (const t of TEAMS) $('.hpbox.' + t + ' .hpname').textContent = hudName(t);
  renderTimers(); renderHP(); TEAMS.forEach(renderTeam);
  const cd = $('#cd');
  mb71Hidden(cd, !(S.screen === 'fight' && S.intro && S.openingCountdownAt != null && S.countdown >= 0));
  if (!cd.hidden) {
    const text = S.countdown > 0 ? String(S.countdown) : 'READY!';
    if (cd.textContent !== text) cd.textContent = text;
    cd.dataset.number = S.countdown > 0 ? '1' : '0';
  }
  const ended = over && S.resultReady && S.match?.done, ovR = $('#ovResult');
  mb71Hidden(ovR, !ended); $('#bottom').classList.toggle('ended', ended); mb71Hidden($('#endBar'), !ended);
  mb71Hidden($('#endBar [data-act="rematch"]'), S.spectator);
  if (ended) {
    const w = S.winner;
    ovR.dataset.w = w || 'draw';
    $('#ovTitle').textContent=w?(S.online&&!S.spectator?(S.me===w?(Match.doublePerfect()?'DOUBLE PERFECT!':'YOU WIN!'):'YOU LOSE!'):(Match.doublePerfect()?'DOUBLE PERFECT!':'P'+(w==='L'?1:2)+' WINS!')):L.draw;
    $('#ovSub').textContent='P1 '+S.match.wins.L+' : '+S.match.wins.R+' P2　HP '+S.hp.L+' : '+S.hp.R;
    mb71Hidden($('#ovPerfect'), !S.perfectNow);
    $('#ovUnlock').textContent = S.unlockedNow.length ? L.unlocked(S.unlockedNow.map(c => c[S.lang].name).join(' / ')) : '';
  }
  window.MoneyBattleRoundUI?.sync();
  const ovP = $('#ovPause'), why = S.paused;
  mb71Hidden(ovP, !(playing && why));
  if (!ovP.hidden) {
    $('#pTitle').textContent = why === 'net' ? L.netLost : why === 'left' ? L.oppLeft : L.paused;
    $('#pText').textContent = why === 'net' ? L.netLostSub : why === 'left' ? L.oppLeftSub : S.online ? L.pausedBy(S.pausedBy || S.name) : L.pausedLocal;
    mb71Hidden($('#pResume'), why !== 'user' || S.spectator);
    mb71Hidden($('#pRestart'), why !== 'user' || S.online);
    $('#pRestart').textContent = isArmed('restart') ? L.confirm : L.restart;
    $('#pMenu').textContent = isArmed('menu') ? L.confirm : L.toMenu;
  }
}
let mb71LastRenderScene=null;
function render() {
  const L = T[S.lang];
  if(document.documentElement.lang!==S.lang)document.documentElement.lang = S.lang;
  $$('[data-t]').forEach(n => { const v = L[n.dataset.t]; if (typeof v === 'string' && n.textContent!==v) n.textContent = v; });
  $$('[data-ph]').forEach(n => {if(n.placeholder!==L[n.dataset.ph])n.placeholder=L[n.dataset.ph]});
  $$('.langToggle,#langG').forEach(b => {if(b.textContent!==L.langBtn)b.textContent=L.langBtn});
  $$('.screen').forEach(el => {const hidden=el.id !== 'scr-'+S.screen;if(el.hidden!==hidden)mb71Hidden(el, hidden);});
  mb71Hidden($('#langG'), S.screen === 'fight');
  if (S.screen === 'join') {
    $('#joinMsg').textContent = L[S.joinMsg] || ''; $('#joinMsg').className = S.joinMsg === 'joinConnecting' ? 'info' : '';
    $('#joinBtn').disabled = S.joinMsg === 'joinConnecting';
    $('#scr-join h2').textContent = S.spectator ? L.specTitle : L.joinTitle;
    $('[for="nameIn"]').textContent = S.spectator ? L.specName : L.yourName;
    $('#joinBtn').textContent = S.spectator ? L.specBtn : L.joinBtn;
    $('#joinHint').textContent = ONLINE.SUPABASE_URL ? L.hintOn : L.hintOff;
  }
  const pr = Progress.get(); mb71Text($('#streakInfo'), L.streakInfo(pr.streak, pr.best)); mb71Text($('#guestHint'), Store.isLoggedIn() ? '' : L.guestHint); mb71Text($('#muteBtn'), Sfx.muted() ? L.soundOff : L.soundOn);
  if (S.screen === 'select') renderSelect();
  if(S.screen==='fight'||mb71LastRenderScene==='fight'||mb71LastRenderScene===null)renderFight();
  RoomAccess.refreshUI();
  mb71LastRenderScene=S.screen;
  Sfx.sync(S.screen, S.paused, S.lang);
  // V6: optional visual refresh; no gameplay dependency.
  try { window.MoneyBattleHUD?.refresh(); } catch (_) {}
  // V7.1: cosmetic observer only; no game state changes or waits.
  try { window.MoneyBattleArcade?.sync(); } catch (_) {}
  try { window.MoneyBattleVFX?.sync?.(); } catch (_) {}
  // V7.3: optional end-of-match layer; original result UI remains the fallback.
  try { window.MoneyBattleResults?.sync(); } catch (_) {}
  try { window.MoneyBattleLearning?.sync(); } catch (_) {}
}
