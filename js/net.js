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
const sendHello = () => { const p = S.pick[S.me || 'L']; netSend({ t:'hello', name:S.name, ts:S.joinedAt, c:p.c, ready:p.ready }); };

function roster() {
  const now = Date.now(), list = [{ id:S.id, name:S.name, ts:S.joinedAt, me:true }];
  for (const [id, p] of Object.entries(S.peers)) if (now - p.seen < CONFIG.PEER_TTL) list.push({ id, ...p });
  return list.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
}
function oppPeer() { const r = roster(), i = r.findIndex(x => x.me); return r[i === 0 ? 1 : 0]?.me ? undefined : r[i === 0 ? 1 : 0]; }
// 在线时对手的选择来自对方发来的 hello
function pickOf(t) {
  if (!S.online || t === S.me) return S.pick[t];
  const o = oppPeer(); return o ? { c:o.c ?? 0, ready:!!o.ready } : null;
}
const canControl = t => !S.online || t === S.me;

function updateRoles() {
  if (!S.online || S.phase !== 'idle') return;
  const r = roster(), i = r.findIndex(x => x.me);
  if (i >= 2) return leaveWith('joinFull');
  const me = i === 0 ? 'L' : 'R';
  if (S.me !== me) { if (S.me) S.pick[me] = S.pick[S.me]; S.me = me; }
  const o = r[i === 0 ? 1 : 0];
  S.names[me] = S.name; S.names[other(me)] = o && !o.me ? o.name : '';
}

async function joinRoom() {
  const name = $('#nameIn').value.trim().slice(0, 12), room = $('#roomIn').value.trim().slice(0, 24);
  if (!name || !room) { S.joinMsg = 'joinNeed'; return render(); }
  try { localStorage.setItem('mb-name', name); } catch (e) {}
  S.joinMsg = 'joinConnecting'; render();
  try { await wireOpen(room, onNet); } catch (e) { wire = null; S.joinMsg = 'joinFail'; return render(); }
  Object.assign(S, { online:true, name, room, joinedAt:Date.now(), peers:{}, me:'L', joinMsg:'' });
  S.pick = { L:{ c:0, ready:false }, R:{ c:1, ready:false } };
  S.names = { L:name, R:'' };
  sendHello();
  S.helloTimer = setInterval(() => { sendHello(); updateRoles(); if (S.screen === 'select') render(); }, 1500);
  go('select');
}
function leaveRoom() {
  if (wire) { netSend({ t:'leave' }); wire.close(); wire = null; }
  clearInterval(S.helloTimer); S.helloTimer = null; S.peers = {}; S.online = false; S.me = null;
}
function leaveWith(msgKey) { toMenu(); S.joinMsg = msgKey; go('join'); }

function onNet(m) {
  if (!m || m.id === S.id || !S.online) return;
  if (m.t === 'hello') {
    const isNew = !S.peers[m.id];
    S.peers[m.id] = { name:m.name, ts:m.ts, c:m.c, ready:m.ready, seen:Date.now() };
    if (isNew) sendHello();
    updateRoles();
    if (S.screen === 'select') { render(); maybeStart(); }
    return;
  }
  if (m.t === 'leave') {
    const wasOpp = oppPeer()?.id === m.id;
    delete S.peers[m.id];
    if (!wasOpp) return;
    if (S.phase === 'playing') pauseGame('left');
    else if (S.screen === 'select') { S.starting = false; clearTimeout(S.cdTimer); updateRoles(); render(); }
    return;
  }
  const o = oppPeer();
  if (!o || m.id !== o.id) return;
  S.peers[m.id].seen = Date.now();
  if (m.t === 'go' && S.screen === 'select' && !S.starting && S.me === 'R') beginCountdown(m);
  else if (m.t === 'res') onRes(m);
  else if (m.t === 'pause') pauseGame('user', o.name);
  else if (m.t === 'resume' && S.paused === 'user') resumeGame();
  else if (m.t === 'over') onOver(m);
}
