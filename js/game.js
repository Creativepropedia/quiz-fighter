// ---------- 选角 ----------
function pick(t, c) { if(!SecurityGuard.side(t)||!SecurityGuard.character(c))return; const p = pickOf(t); if (!canControl(t) || !p || p.ready || S.starting || !Progress.isUnlocked(CHARS[c],t)) return; S.pick[t].c = c; if (S.online) sendHello(); render(); }
function ready(t) {
  if(!SecurityGuard.side(t)||S.spectator)return;
  const p = pickOf(t); if (!canControl(t) || !p || S.starting) return;
  if (S.online && !oppPeer()) return;
  if (S.online && (oppPeer().qv !== QuestionEngine.VERSION || oppPeer().mv !== Match.VERSION)) return warnQuestionVersion();
  S.pick[t].ready = !S.pick[t].ready;
  if (S.online) sendHello();
  render(); maybeStart();
}
function maybeStart() {
  if (S.starting || S.screen !== 'select') return;
  const a = pickOf('L'), b = pickOf('R');
  if (!a || !b || !a.ready || !b.ready) return;
  if (S.online && S.me !== 'L') return;           // 联机时由 P1 的设备发出开战
  if (S.online && (oppPeer()?.qv !== QuestionEngine.VERSION || oppPeer()?.mv !== Match.VERSION)) return warnQuestionVersion();
  const m = { t:'go', qv:QuestionEngine.VERSION, order:newOrder(), c:[a.c, b.c], n:[S.names.L, S.names.R] };
  const arena=window.MoneyBattleArena?.pickFor?.(m.order,m.c.map(i=>CHARS[i].id));
  Match.start(Match.id(),arena,{L:Progress.get('L').streak,R:S.online?oppPeer()?.streak:Progress.get('R').streak});
  m.mv=Match.VERSION;m.match=Match.snapshot();
  if (S.online) netSend(m);
  beginCountdown(m);
}
function beginCountdown(m) {
  if(m.qv!==QuestionEngine.VERSION||m.mv!==Match.VERSION){warnQuestionVersion();return}
  if(!SecurityGuard.opening(m)||S.online&&!SecurityGuard.pin(roster()))return SecurityGuard.drop('openingValidation');
  if(!installOrder(m.order)||!Match.adopt(m.match))return;
  S.starting = true; S.chars = { L:m.c[0], R:m.c[1] };
  if (S.online) S.names = { L:m.n[0], R:m.n[1] };
  // Preserve the original fixed asset-preparation window on both peers.
  // No numbers/READY/SFX on the character-select screen.
  S.countdown = -1; render();
  Object.values(S.chars).forEach(i => { Sprite.preload(CHARS[i]); Sfx.preload(CHARS[i]); });
  S.cdTimer = setTimeout(() => {
    S.cdTimer = null;
    if (!S.starting || S.screen !== 'select') return;
    S.starting = false; startFight();
  }, CONFIG.COUNTDOWN * 1000 + 600);
}

// ---------- 战斗规则 ----------
function startFight({ skipIntro = false } = {}) {
  Match.ensure();try{window.MoneyBattleLearning?.begin()}catch(_){}SecurityGuard.resetRound();clearTimeout(S.roundTimer);S.roundTimer=null;
  S.roundIntermission=false;S.roundAwait=false;S.roundBanner=null;S.roundBannerAt=null;S.roundReadyAt=0;S.roundGuestReady=false;
  S.stats = { L:{ bad:0 }, R:{ bad:0 } };
  stopClock(); clearTimeout(S.finishTimer); clearEffects();
  Sfx.resetRound?.(); Sfx.cancelOutcome?.(); S.outcomeAudioWinner=undefined;
  for (const t of TEAMS) S.pick[t].ready = false;           // 回到选角时要重新确认
  if (S.online) sendHello();
  S.hp = { L:CONFIG.HP, R:CONFIG.HP }; S.teams = { L:makeTeam(), R:makeTeam() };
  const now = Date.now(); TEAMS.forEach(t => { S.teams[t].deadline = now + CONFIG.TIME * 1000; });
  Object.assign(S, { phase:'playing', winner:null, resultReady:false, paused:null, intro:!skipIntro, introStartedAt:now, introPending:[], openingCountdownAt:null, countdown:-1, resultRecorded:false });
  Object.values(S.chars).forEach(i => Sfx.preload(CHARS[i])); Sfx.warmOpening?.(); // 老师中途加入或重赛也预加载
  mountFighters();
  go('fight');
  S.tickTimer = setInterval(tick, 100);
  if (skipIntro) { TEAMS.forEach(t => pose(t, 'guard')); return; } // 中途进来的老师直接看现场
  S.introStartedAt = Date.now();
  S.introMinMs = S.match.attempt===1?(Sfx.introDuration?.(TEAMS.map(t=>CHARS[S.chars[t]]))||0):0;
  TEAMS.forEach(t => {
    const c = CHARS[S.chars[t]];
    pose(t, S.match.attempt===1&&Sprite.duration(c,'intro')?'intro':'guard');
    if(S.match.attempt===1)Sfx.play('intro',c,{level:.70});
  });
  updateIntro();
}
function updateIntro() {
  // V8.8: same intro/answer gate and existing 100ms tick. Only the presentation
  // is shortened to the approved ROUND -> READY -> FIGHT sequence.
  if (S.openingCountdownAt != null) {
    if(Date.now()-S.openingCountdownAt<800)return;
    S.openingCountdownAt=null;S.countdown=-1;
    return finishOpening();
  }
  if(S.roundBannerAt!=null){
    const duration=S.roundBanner?.ms||1800;
    if(Date.now()-S.roundBannerAt<duration)return;
    S.roundBannerAt=null;
    S.openingCountdownAt=Date.now();S.countdown=0;
    S.roundBanner={title:'READY',sub:'',kind:'ready',ms:800};
    // Existing arcade-opening.js emits Clifford READY once on countdown=0.
    // Keeping that gate avoids a second READY announcer.
    Sfx.playUI?.('ready',.4);render();return;
  }
  const elapsed=Date.now()-S.introStartedAt;
  let done=elapsed>=(S.introMinMs||0);
  for(const t of TEAMS){
    const ms=S.match.attempt===1?Sprite.duration(CHARS[S.chars[t]],'intro'):0;
    if(elapsed<ms)done=false;
    else if(fighter(t).dataset.pose==='intro')pose(t,'guard');
  }
  if(!done)return;
  const n=Match.round(),side=Match.point(),m=S.match,score=m.wins.L+' - '+m.wins.R;
  const sub=score+'  '+(m.last?.winner===null&&m.attempt>1?'DRAW REPLAY':n===3?'DECIDING BATTLE':side?'MATCH POINT P'+(side==='L'?1:2):'FIRST TO 2 WINS');
  S.roundBannerAt=Date.now();S.roundBanner={title:Match.label(),sub,kind:n===1?'one':n===2?'two':'final',ms:n===1?2150:1800};
  render();Sfx.playUI?.('vs-boom',n===3?.55:.35);
  Sfx.playAnnouncer?.(n===3?'final-round':n===2?'round-two':'round-one');
}
function finishOpening() {
  S.intro = false; S.roundBanner=null; S.roundBannerAt=null;
  TEAMS.forEach(t => { S.teams[t].deadline = Date.now() + CONFIG.TIME * 1000; S.teams[t].remaining = CONFIG.TIME; });
  if(!window.MoneyBattleRoundUI?.present?.('FIGHT!','','fight',900))announce('FIGHT!', '');
  Sfx.play('go'); render();
  if (S.online) sendHello();
  // 网络延迟造成对手略早完成 Intro 时，暂存消息，避免动画被打断。
  const pending = S.introPending; S.introPending = [];
  for (const m of pending) m.t === 'res' ? onRes(m) : onOver(m);
}
function stopClock() { clearInterval(S.tickTimer); S.tickTimer = null; }
function later(ms, fn) { const id = setTimeout(fn, ms); S.fxTimers.push(id); return id; }

function tick() {
  if (S.phase !== 'playing') return stopClock();
  if (S.online) { if (S.spectator ? roster().length < 2 : !oppPeer()) pauseGame('net'); else if (S.paused === 'net') { if (S.was) { S.was = null; S.paused = 'user'; render(); } else resumeGame(); } }
  if (S.paused) return;
  if (S.intro) return updateIntro();
  const now = Date.now();
  for (const t of TEAMS) {
    const team = S.teams[t];
    if (S.spectator) {                                  // 老师只计时显示，不替玩家判超时；结果以玩家发来的 res 为准
      if (team.status === 'active') team.remaining = Math.max(0, Math.ceil((team.deadline - now) / 1000));
      else if (team.status === 'feedback' && now >= team.advanceAt) advanceTeam(t);
      continue;
    }
    if (!mine(t)) { if (team.result && now >= team.advanceAt) { team.result = null; renderTeam(t); } continue; }
    if (team.status === 'active') { team.remaining = Math.max(0, Math.ceil((team.deadline - now) / 1000)); if (team.remaining === 0) resolve(t, 'timeout'); }
    else if (team.status === 'feedback' && now >= team.advanceAt) advanceTeam(t);
  }
  renderTimers();
}
function choose(t, i) {
  if (!SecurityGuard.side(t)||S.spectator||S.phase !== 'playing' || S.intro || S.paused || !mine(t)) return;
  const team = S.teams[t]; if (team.status !== 'active' || !SecurityGuard.int(i,0,2)) return;
  team.selected = i; renderTeam(t);
}
function lock(t) {
  if (!SecurityGuard.side(t)||S.spectator||S.phase !== 'playing' || S.intro || S.paused || !mine(t)) return;
  const team = S.teams[t]; if (team.status !== 'active' || team.selected === null) return;
  const q = getQuestion(t); if (!q) return;
  Sfx.play('lock');
  resolve(t, team.selected === q.a ? 'correct' : 'wrong');
}
function resolve(t, result) {
  if (!SecurityGuard.side(t)||!SecurityGuard.result(result)||S.spectator||!mine(t)||S.phase !== 'playing' || S.intro) return;
  const team = S.teams[t]; if (team.status !== 'active' || !getQuestion(t)) return;
  Object.assign(team, { status:'feedback', result, remaining:0, advanceAt:Date.now() + CONFIG.FEEDBACK_MS, answered:team.index + 1 }); team.token++;
  try{window.MoneyBattleLearning?.capture(t,team.index,result,result==='timeout'?null:team.selected,getQuestion(t))}catch(_){}
  // V6: optional confirmed-answer streak metadata; combat, score and transport remain unchanged.
  let hudStreak;
  try { hudStreak = window.MoneyBattleHUD?.accept(t, result); } catch (_) {}
  if (S.online) {
    const packet={t:'res',...Match.tag(),s:t,qi:team.index,result,i:result==='timeout'?null:team.selected,...(Number.isInteger(hudStreak)?{hudStreak}:{})};
    SecurityGuard.rememberSent(packet);netSend(packet);
  }
  applyResult(t, result);
}
// 本机答题和收到对手的答题共用：答对就攻击对方
function applyResult(t, result) {
  // V7.3: presentation-only confirmed statistics; failure cannot affect the combat.
  try { window.MoneyBattleResults?.accept(t,result); } catch (_) {}
  if (result !== 'correct') S.stats[t].bad++;
  if (result === 'correct') {
    const o = other(t),before=S.hp[o]; S.hp[o] = Math.max(0, before - CONFIG.DMG);
    attackVisual(t, o, S.hp[o] === 0, before-S.hp[o]); renderHP();
    if (S.hp[o] === 0) { finishGame('ko', t); return render(); }
  } else missVisual(t, result);
  render();
}
function onRes(m) {
  if(!Match.matches(m)||S.phase!=='playing'||!SecurityGuard.answer(m))return SecurityGuard.drop('answerValidation');
  const t=S.spectator?m.s:other(S.me);
  if(t!==m.s||!S.teams[t])return SecurityGuard.drop('answerSide');
  const team=S.teams[t];
  if(m.qi<team.answered)return SecurityGuard.drop('duplicateAnswer');
  if(S.intro){SecurityGuard.queueIntro(m);return}
  if(m.qi>team.answered){SecurityGuard.buffer(t,m);return}
  applyRemoteAnswer(m);
  SecurityGuard.drain(t,applyRemoteAnswer);
}
function applyRemoteAnswer(m){
  const t=m.s,team=S.teams[t];if(!team||S.phase!=='playing'||m.qi!==team.answered)return;
  // For spectators a new packet can arrive before the previous 1.45s feedback
  // animation finishes. Keep the current question index synchronized.
  if(S.spectator)team.index=m.qi;
  Object.assign(team,{answered:m.qi+1,result:m.result,advanceAt:Date.now()+CONFIG.FEEDBACK_MS});team.token++;
  if(S.spectator)Object.assign(team,{status:'feedback',selected:m.i??null,remaining:0});
  try{if(S.spectator)window.MoneyBattleLearning?.captureRemote(t,m.qi,m.result,m.i,S.order[m.qi])}catch(_){}
  try{window.MoneyBattleHUD?.accept(t,m.result,m.hudStreak)}catch(_){}
  applyResult(t,m.result);checkDone();
}
function advanceTeam(t) {
  const team = S.teams[t]; if (team.status !== 'feedback') return;
  team.index++; team.selected = null; team.result = null;
  if (team.index >= S.order.length) { team.status = 'done'; team.remaining = 0; }
  else { team.status = 'active'; team.deadline = Date.now() + CONFIG.TIME * 1000; team.remaining = CONFIG.TIME; }
  render(); checkDone();
}
function checkDone() {
  if (S.phase === 'playing' && TEAMS.every(t => mine(t) ? S.teams[t].status === 'done' : S.teams[t].answered >= S.order.length)) finishGame('completed');
}
function finishGame(reason, w) {
  if (S.phase === 'over') return;
  const winner=w!==undefined?w:S.hp.L===S.hp.R?null:S.hp.L>S.hp.R?'L':'R';
  S.phase='over';S.paused=null;stopClock();S.winner=winner;
  // P1 is the sole online authority. P2 and teachers never commit their own provisional outcome.
  if(S.online&&(S.me!=='L'||S.spectator)){S.roundAwait=true;render();return}
  Match.resolve(winner,reason);
  try{window.MoneyBattleLearning?.commit()}catch(_){}
  if(S.online)netSend({t:'over',...Match.tag(),w:winner,reason,match:Match.snapshot()});
  scheduleResult(reason);render();
}
function scheduleResult(reason) {
  S.resultReady = false;
  clearTimeout(S.finishTimer);
  const ko = reason === 'ko' && !!S.winner;
  if (ko && S.koWinner !== S.winner) {
    // 若先收到对方的 over 消息，也按同一个胜者播放终结动作。
    S.hp[other(S.winner)] = 0;
    forceCombatKO(S.winner, other(S.winner));
  }
  // Authority and statistics are already committed; only the result presentation waits.
  S.pausedAnims.forEach(a=>{if(a.playState==='paused')a.play()});S.pausedAnims=[];resumeCombat();
  const wait = ko ? Math.max(0, S.koUntil - Date.now()) : Math.max(250, (S.visualUntil || 0) - Date.now());
  const showWhenReady=()=>{
    if(combatBusy()){S.finishTimer=setTimeout(showWhenReady,80);return;}

    if (!ko) clearEffects(); // 清掉旧攻击的回调，保证平局 whiff 不被 guard 覆盖
    endPoses(); render();
    const ms = S.winner
      ? Sprite.duration(CHARS[S.chars[S.winner]], 'win')
      : Math.max(...TEAMS.map(t => Sprite.duration(CHARS[S.chars[t]], 'draw')));
    // 等完整的正向胜利/挥空动作播完才弹结算，稍留时间展示最后一帧。
    S.finishTimer = setTimeout(() => {
      if(S.match?.done){
        if(!S.resultRecorded){recordProgress();S.resultRecorded=true;}
        S.resultReady=true;playMatchEndAudio();render();
        try{window.MoneyBattleLearning?.sendTeacherReport()}catch(_){}
      }else enterRoundBreak();
    }, S.winner ? Math.max(ko ? 1200 : 900, ms + 150) : Math.max(1900, ms + 300));
  };
  S.finishTimer=setTimeout(showWhenReady,wait);
}
// A round ends after its existing KO/victory/whiff animation; only a completed match records progress.
function recordProgress(){
  if(S.spectator){S.perfectNow=false;S.unlockedNow=[];return}
  const m=S.match;if(!m?.done||m.recorded)return;
  m.recorded=true;S.unlockedNow=[];S.perfectNow=Match.doublePerfect();
  for(const t of (S.online?[S.me]:TEAMS)){
    const r=m.total[t],flawless=r.answered>0&&r.bad===0;
    S.unlockedNow.push(...Progress.record(m.winner===t,flawless,t));
    if(m.streakAfter)m.streakAfter[t]=Progress.get(t).streak;
  }
  S.unlockedNow=[...new Map(S.unlockedNow.map(c=>[c.id,c])).values()];
}
function playMatchEndAudio(){
  if(S.matchAudioId===S.match?.id)return;S.matchAudioId=S.match.id;
  const w=S.winner;if(!w)return;
  const neutral=!S.online||S.spectator,won=neutral||S.me===w,double=won&&Match.doublePerfect();
  const cue=neutral?(w==='L'?'p1-wins':'p2-wins'):won?'you-win':'you-lose';
  Sfx.playMatchOutcome?.(CHARS[S.chars[w]],CHARS[S.chars[other(w)]],{kind:won?(double?'perfect':'win'):'lose',cue,double});
}
function endPoses() {
  const w=S.winner,changed=S.outcomeAudioWinner!==w;
  if(changed){Sfx.cancelOutcome?.();S.outcomeAudioWinner=w}
  if(!w){
    return TEAMS.forEach(t=>{const f=fighter(t);f.dataset.pose='draw';Sprite.showDraw(f,CHARS[S.chars[t]]);if(changed)Sfx.play('whiff',CHARS[S.chars[t]],{level:.65})});
  }
  const o=other(w);
  if(changed&&Match.roundPerfect()&&!(typeof perfectKOVoicePlayed==='function'&&perfectKOVoicePlayed(w))){Sfx.playAnnouncer?.('perfect')}
  pose(w,'win');if(S.hp[o]===0){if(fighter(o).dataset.pose!=='ko')pose(o,'ko')}else pose(o,'miss');
}
function enterRoundBreak(){
  if(!S.match||S.match.done||S.roundIntermission)return;
  S.roundIntermission=true;S.roundReadyAt=Date.now();S.resultReady=false;
  const w=S.winner,point=Match.point();
  const score=S.match.wins.L+' - '+S.match.wins.R;
  const p=w==='L'?1:2;
  S.roundBanner=w?{title:'ROUND WINNER',sub:'P'+p+'  '+score+(point?'  MATCH POINT P'+(point==='L'?1:2):''),kind:w==='L'?'p1':'p2'}:
    {title:'DRAW!',sub:score+'  SCORE UNCHANGED - REPLAY',kind:'draw'};
  // One round-end cue. The existing DRAW sting remains, but plays with the
  // banner after whiff; MATCH POINT is a caption, not overlapping speech.
  if(w)Sfx.playAnnouncer?.(w==='L'?'p1-wins':'p2-wins');
  else Sfx.playMatchOutcome?.(null,null,{kind:'draw',cue:'draw'});
  if(S.online&&!S.spectator&&S.me==='R')netSend({t:'roundReady',...Match.tag()});
  if(!S.online||S.me==='L')planNextRound();
  if(S.pendingRoundStart){const m=S.pendingRoundStart;S.pendingRoundStart=null;onRoundStart(m)}
  render();
}
function planNextRound(){
  clearTimeout(S.roundTimer);
  const token=S.match?.attempt,mid=S.match?.id;
  const next=()=>{
    if(!S.match||S.match.id!==mid||S.match.attempt!==token||!S.roundIntermission)return;
    if(Date.now()-S.roundReadyAt<2200||(S.online&&(!oppPeer()||!S.roundGuestReady))){S.roundTimer=setTimeout(next,250);return;}
    if(!Match.next())return;
    const deck=newOrder();if(!installOrder(deck))return;
    const packet={t:'roundStart',...Match.tag(),qv:QuestionEngine.VERSION,order:deck,match:Match.snapshot()};
    S.roundNextPacket=packet;
    if(S.online)netSend(packet);
    startFight();
  };
  S.roundTimer=setTimeout(next,2200);
}
function onRoundStart(m){
  if(!S.match||m.mv!==Match.VERSION||m.mid!==S.match.id||m.ra!==S.match.attempt+1||m.qv!==QuestionEngine.VERSION||!Match.valid(m.match)||m.match.id!==m.mid||m.match.attempt!==m.ra||!QuestionEngine.isDeck(m.order))return SecurityGuard.drop('roundTransition');
  if(!S.roundIntermission&&!S.spectator){S.pendingRoundStart=m;return}
  if(!Match.validNext(m.match))return SecurityGuard.drop('roundDelta');
  if(!installOrder(m.order)||!Match.adopt(m.match))return;
  startFight();
}
function onOver(m){
  if(!Match.matches(m)||!Match.valid(m.match)||m.match.id!==m.mid||m.match.attempt!==m.ra||m.match.last?.attempt!==m.ra||m.match.last.winner!==m.w||m.match.last.reason!==m.reason)return SecurityGuard.drop('resultValidation');
  if(S.match.last?.attempt===S.match.attempt)return;
  if(!Match.validOver(m.match))return SecurityGuard.drop('resultTransition');
  if(S.intro){SecurityGuard.queueIntro(m);return}
  if(!Match.adopt(m.match))return;
  try{window.MoneyBattleLearning?.commit()}catch(_){}
  S.phase='over';S.paused=null;S.roundAwait=false;stopClock();S.winner=m.w;S.hp={...m.match.last.hp};
  renderHP();scheduleResult(m.reason);render();
}

// ---------- 暂停 ----------
function pauseGame(reason, by) {
  if (S.phase !== 'playing') return;
  if (S.paused) { if (reason !== 'user' && S.paused !== 'left' && S.paused !== reason) { if (S.paused === 'user') S.was = 'user'; S.paused = reason; render(); } return; }  // 对手离开/断线优先于普通暂停
  S.was = null; S.paused = reason; S.pausedBy = by || ''; S.pausedAt = Date.now();
  S.pausedAnims = document.getAnimations().filter(a => a.playState === 'running'); S.pausedAnims.forEach(a => a.pause()); pauseCombat();
  render();
}
function resumeGame() {
  if (!S.paused) return;
  const d = Date.now() - S.pausedAt;
  if (S.intro) {
    S.introStartedAt += d; if(S.roundBannerAt!=null)S.roundBannerAt+=d;
    if (S.openingCountdownAt != null) S.openingCountdownAt += d;
  }
  for (const t of TEAMS) { S.teams[t].deadline += d; S.teams[t].advanceAt += d; }
  S.paused = null; S.pausedAnims.forEach(a => { if (a.playState === 'paused') a.play(); }); S.pausedAnims = []; resumeCombat();
  render();
}

// ---------- 离开 / 重来 ----------
function resetBoard() {
  stopClock(); clearTimeout(S.finishTimer); clearTimeout(S.cdTimer); clearEffects();
  try{window.MoneyBattleLearning?.reset()}catch(_){}
  Sfx.cancelOutcome?.(); S.outcomeAudioWinner=undefined;SecurityGuard.resetMatch();Match.reset();S.pendingRoundStart=null;S.matchAudioId=null;
  Object.assign(S, { phase:'idle', starting:false, paused:null, winner:null, resultReady:false, intro:false, introPending:[], openingCountdownAt:null, countdown:-1 });
}
function toMenu() {
  if (S.match&&!S.match.done&&S.paused!=='left'&&!S.spectator) {if(S.online)Progress.breakStreak(S.me);else TEAMS.forEach(t=>Progress.breakStreak(t));}   // 中途退出算断连胜
  resetBoard(); leaveRoom(); S.joinMsg = ''; S.names = { L:'P1', R:'P2' }; go('menu'); }
function toSelect() {
  resetBoard(); for (const t of TEAMS) S.pick[t].ready = false;
  if (S.online) { sendHello(); updateRoles(); }
  go('select');
}
function restartLocal(){TEAMS.forEach(t=>Progress.breakStreak(t));resetBoard();installOrder(newOrder());startFight();}
