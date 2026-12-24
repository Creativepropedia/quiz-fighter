// ---------- 联机：传输层（Supabase 广播频道；没设置时用同浏览器的 BroadcastChannel） ----------
let wire = null;
function loadScript(src) {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => fail(new Error('script')); document.head.appendChild(s); });
}
async function wireOpen(room, onMsg) {
  const name = 'mb:' + room;
  if (ONLINE.SUPABASE_URL && ONLINE.SUPABASE_KEY) {
    await loadScript(ONLINE.LIB);
    const sb = window.supabase.createClient(ONLINE.SUPABASE_URL, ONLINE.SUPABASE_KEY);
    const ch = sb.channel(name, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event:'m' }, ({ payload }) => onMsg(payload));
    await new Promise((ok, fail) => {
      const to = setTimeout(() => fail(new Error('timeout')), 8000);
      ch.subscribe(st => { if (st === 'SUBSCRIBED') { clearTimeout(to); ok(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(to); fail(new Error(st)); } });
    });
    wire = { send: m => ch.send({ type:'broadcast', event:'m', payload:m }), close: () => sb.removeChannel(ch) };
  } else {
    const bc = new BroadcastChannel(name);
    bc.onmessage = e => onMsg(e.data);
    wire = { send: m => bc.postMessage(m), close: () => bc.close() };
  }
}
const netSend = m => { if (wire) wire.send({ ...m, id:S.id }); };
const sendHello = () => { const p = S.pick[S.me || 'L']; netSend({ t:'hello', qv:QuestionEngine.VERSION, mv:Match.VERSION, streak:Progress.get().streak, mid:S.match?.id||null, ra:S.match?.attempt||0, rr:!!(S.match&&S.match.last?.attempt===S.match.attempt), name:S.name, ts:S.joinedAt, c:p.c, ready:p.ready, f:S.phase !== 'idle', spec:S.spectator }); };

function roster() {
  const now = Date.now(), list = S.spectator ? [] : [{ id:S.id, name:S.name, ts:S.joinedAt, me:true }];   // 老师不算玩家
  for (const [id, p] of Object.entries(S.peers)) if (!p.spec && now - p.seen < CONFIG.PEER_TTL) list.push({ id, ...p });
  return list.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
}
function oppPeer() { const r = roster(), i = r.findIndex(x => x.me); return r[i === 0 ? 1 : 0]?.me ? undefined : r[i === 0 ? 1 : 0]; }
// 在线时对手的选择来自对方发来的 hello
function pickOf(t) {
  if (S.spectator) { const p = roster()[t === 'L' ? 0 : 1]; return p ? { c:p.c ?? 0, ready:!!p.ready } : null; }
  if (!S.online || t === S.me) return S.pick[t];
  const o = oppPeer(); return o ? { c:o.c ?? 0, ready:!!o.ready } : null;
}
const canControl = t => !S.online || t === S.me;

function updateRoles() {
  if (!S.online || S.phase !== 'idle') return;
  if (S.spectator) { const r = roster(); S.names = { L:r[0]?.name || '', R:r[1]?.name || '' }; return; }
  const r = roster(), i = r.findIndex(x => x.me);
  if (i >= 2) return leaveWith('joinFull');
  const me = i === 0 ? 'L' : 'R';
  if (S.me !== me) { if (S.me) S.pick[me] = S.pick[S.me]; S.me = me; }
  const o = r[i === 0 ? 1 : 0];
  S.names[me] = S.name; S.names[other(me)] = o && !o.me ? o.name : '';
}

async function joinRoom() {
  const spec = S.spectator, room = $('#roomIn').value.trim().slice(0, 24);
  const name = $('#nameIn').value.trim().slice(0, 12) || (spec ? T[S.lang].teacher : '');
  if (!name || !room) { S.joinMsg = spec ? 'specNeed' : 'joinNeed'; return render(); }
  if (!spec) try { localStorage.setItem('mb-name', name); } catch (e) {}
  S.joinMsg = 'joinConnecting'; render();
  try { await wireOpen(room, onNet); } catch (e) { wire = null; S.joinMsg = 'joinFail'; return render(); }
  Object.assign(S, { online:true, name, room, joinedAt:Date.now(), peers:{}, me:spec ? null : 'L', joinMsg:'' });
  S.pick = { L:{ c:0, ready:false }, R:{ c:1, ready:false } };
  S.names = { L:spec ? '' : name, R:'' };
  sendHello();
  S.helloTimer = setInterval(() => { sendHello(); updateRoles(); if (S.screen === 'select') render(); }, 1500);
  go('select');
}
function leaveRoom() {
  if (wire) { netSend({ t:'leave' }); wire.close(); wire = null; }
  clearInterval(S.helloTimer); S.helloTimer = null; S.peers = {}; S.online = false; S.me = null; S.spectator = false;
}
function leaveWith(msgKey) { toMenu(); S.joinMsg = msgKey; go('join'); }

function onNet(m) {
  if (!m || m.id === S.id || !S.online) return;
  if (m.t === 'hello') {
    const isNew = !S.peers[m.id];
    S.peers[m.id] = { name:m.name, ts:m.ts, c:m.c, ready:m.ready, f:m.f, spec:m.spec, qv:m.qv, mv:m.mv, streak:m.streak, mid:m.mid, ra:m.ra, seen:Date.now() };
    if (isNew) sendHello();
    // Idempotent recovery for a missed round transition/authoritative result.
    if(!m.spec&&S.match&&m.mv===Match.VERSION&&m.mid===S.match.id){
      if(S.me==='L'&&m.ra===S.match.attempt-1&&S.roundNextPacket?.ra===S.match.attempt)netSend(S.roundNextPacket);
      if(S.me==='L'&&m.ra===S.match.attempt&&!m.rr&&S.match.last?.attempt===S.match.attempt)netSend({t:'over',...Match.tag(),w:S.match.last.winner,reason:S.match.last.reason,match:Match.snapshot()});
      if(S.me==='R'&&S.roundIntermission&&m.ra===S.match.attempt)netSend({t:'roundReady',...Match.tag()});
    }
    if (S.spectator && !m.spec) {                 // 老师：中途进来就向玩家要当前战况；一局结束后玩家回选角，老师跟着回去
      if(m.f&&(!S.match||m.mid===S.match.id&&m.ra>S.match.attempt)&&!S.starting)netSend({t:'ask'});
      else if (!m.f && S.phase === 'over') { resetBoard(); go('select'); }
    }
    updateRoles();
    if (S.screen === 'select') { render(); maybeStart(); }
    return;
  }
  if (m.t === 'leave') {
    const gone = S.peers[m.id], wasOpp = S.spectator ? !!gone && !gone.spec : oppPeer()?.id === m.id;
    delete S.peers[m.id];
    if (!wasOpp) return;
    if (S.phase === 'playing') pauseGame('left');
    else if(S.phase==='over'&&!S.match?.done){clearTimeout(S.roundTimer);S.roundIntermission=true;S.roundBanner={title:'OPPONENT LEFT',sub:'RETURN TO MAIN MENU',kind:'draw'};render();}
    else if (S.screen === 'select') { S.starting = false; clearTimeout(S.cdTimer); updateRoles(); render(); }
    return;
  }
  if (m.t === 'ask') return S.spectator ? undefined : sendSync();
  const from = S.spectator ? S.peers[m.id] : oppPeer();
  if (!from || S.spectator && from.spec || !S.spectator && m.id !== from.id) return;
  S.peers[m.id].seen = Date.now();
  const host=S.spectator?roster()[0]?.id===m.id:S.me==='R';
  if (m.t === 'go' && S.screen === 'select' && !S.starting && host) beginCountdown(m);
  else if (m.t === 'res') onRes(m);
  else if (m.t === 'pause') pauseGame('user', from.name);
  else if (m.t === 'resume' && S.paused === 'user') resumeGame();
  else if(m.t==='over'&&host)onOver(m);
  else if(m.t==='roundStart'&&host)onRoundStart(m);
  else if(m.t==='roundReady'&&S.me==='L'&&Match.matches(m))S.roundGuestReady=true;
  else if (m.t === 'sync' && S.spectator) onSync(m, from);
}

// 玩家回答老师的「现在打到哪了」
function sendSync() {
  if (S.phase === 'idle' || !S.me || S.intro || !S.match) return;
  const now = Date.now(), t = S.teams[S.me];
  let hudStreak,resultStats; try { hudStreak = window.MoneyBattleHUD?.snapshot(S.me); } catch (_) {}
  // V7.3: optional read-only statistics in the existing teacher snapshot.
  try { resultStats=window.MoneyBattleResults?.snapshot(S.me); } catch (_) {}
  netSend({ t:'sync', ...Match.tag(), match:Match.snapshot(), s:S.me, go:{ qv:QuestionEngine.VERSION, order:S.order, c:[S.chars.L, S.chars.R], n:[S.names.L, S.names.R] }, hp:S.hp, over:S.me==='L'&&S.match.last?.attempt===S.match.attempt?{w:S.match.last.winner,reason:S.match.last.reason}:null, paused:S.paused,
    team:{ index:t.index, status:t.status, result:t.result, selected:t.status === 'feedback' ? t.selected : null, answered:t.answered, ms:Math.max(0, t.deadline - now), adv:Math.max(0, t.advanceAt - now), ...(Number.isInteger(hudStreak) ? { hudStreak } : {}), ...(resultStats ? { resultStats } : {}) } });
}
// 老师收到玩家的战况：第一份用来开局，之后每个玩家各补自己这一队的进度
function onSync(m,from){
  const t=m.s;if(!TEAMS.includes(t)||m.mv!==Match.VERSION||!Match.valid(m.match)||m.mid!==m.match.id||m.ra!==m.match.attempt)return;
  if(m.go?.qv!==QuestionEngine.VERSION||!QuestionEngine.isDeck(m.go.order))return warnQuestionVersion();
  const host=roster()[0]?.id===m.id;
  const need=!S.match||S.match.id===m.mid&&m.ra>S.match.attempt;
  if(need){
    if(!host||t!=='L')return;
    if(!installOrder(m.go.order)||!Match.adopt(m.match))return;
    S.chars={L:m.go.c[0],R:m.go.c[1]};S.names={L:m.go.n[0],R:m.go.n[1]};
    Object.values(S.chars).forEach(i=>Sprite.preload(CHARS[i]));
    S.starting=false;clearTimeout(S.cdTimer);startFight({skipIntro:true});
    // Ask again to collect the other side's current answer index if it replied first.
    netSend({t:'ask'});
  }
  if(!Match.matches(m)||!QuestionEngine.sameDeck(S.order,m.go.order))return;
  const x=m.team;if(!x||x.answered<S.teams[t].answered)return;
  const now=Date.now();
  Object.assign(S.teams[t],{index:x.index,status:x.status,result:x.result,selected:x.selected,answered:x.answered,deadline:now+x.ms,advanceAt:now+x.adv,remaining:Math.ceil(x.ms/1000)});
  try{window.MoneyBattleHUD?.sync(t,x.answered,x.hudStreak)}catch(_){}
  try{window.MoneyBattleResults?.importStats(t,x.resultStats,x.answered)}catch(_){}
  if(S.match.last?.attempt===S.match.attempt&&S.phase==='over')S.hp={...S.match.last.hp};
  else for(const k of TEAMS)S.hp[k]=Math.min(S.hp[k],m.hp[k]);
  if(m.over&&host&&S.phase==='playing'){
    if(S.match.last?.attempt===S.match.attempt){S.phase='over';S.winner=m.over.w;S.hp={...S.match.last.hp};stopClock();scheduleResult(m.over.reason)}
    else onOver({...m,t:'over',w:m.over.w,reason:m.over.reason});
  }else if(m.paused&&!S.paused)pauseGame(m.paused,from.name);
  render();
}
