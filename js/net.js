// ---------- 联机：传输层（Supabase 广播频道；没设置时用同浏览器的 BroadcastChannel） ----------
let wire = null, roomJoinSerial=0;
function loadScript(src) {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => fail(new Error('script')); document.head.appendChild(s); });
}
async function wireOpen(room, onMsg, {create=false,watch=false,mode=RoomAccess.mode()}={}) {
  if (RoomAccess.enabled()) {
    wire=await RoomAccess.open({code:room,watch,create,onMsg,mode});
    return wire.info;
  }
  // Explicit no-Supabase developer mode only. Never fallback on auth or RLS failure.
  const bc=new BroadcastChannel('mb:'+room);
  bc.onmessage=e=>onMsg(e.data);
  wire={send:m=>bc.postMessage(m),close:()=>bc.close()};
  return null;
}
const netSend = m => { if (wire) wire.send({ ...m, id:S.id }); };
const sendHello = () => { const p = S.pick[S.me || 'L']; netSend({ t:'hello', qv:QuestionEngine.VERSION, mv:Match.VERSION, streak:Progress.get().streak, mid:S.match?.id||null, ra:S.match?.attempt||0, rr:!!(S.match&&S.match.last?.attempt===S.match.attempt), ack:!S.spectator&&S.match&&S.me?S.teams[other(S.me)].answered:0, name:S.name, ts:S.joinedAt, c:p.c, ready:p.ready, f:S.phase !== 'idle', spec:S.spectator }); };

function roster() {
  const now = Date.now(), list = S.spectator ? [] : [{ id:S.id, name:S.name, ts:S.joinedAt, me:true }];   // 老师不算玩家
  for (const [id, p] of Object.entries(S.peers)) if (!p.spec && now - p.seen < CONFIG.PEER_TTL) list.push({ id, ...p });
  const pins=SecurityGuard.pinned();
  if(pins)return ['L','R'].map(t=>list.find(x=>x.id===pins[t])).filter(Boolean);
  return list.sort((a,b)=>a.ts-b.ts||(a.id<b.id?-1:1));
}
function oppPeer() { if(RoomAccess.room()&&S.me)return roster().find(x=>x.id===RoomAccess.playerId(other(S.me)));const pins=SecurityGuard.pinned();if(pins&&S.me)return roster().find(x=>x.id===pins[other(S.me)]);const r = roster(), i = r.findIndex(x => x.me); return r[i === 0 ? 1 : 0]?.me ? undefined : r[i === 0 ? 1 : 0]; }
// 在线时对手的选择来自对方发来的 hello
function pickOf(t) {
  if (S.spectator) { const pins=SecurityGuard.pinned(),p=RoomAccess.room()?roster().find(x=>x.id===RoomAccess.playerId(t)):pins?roster().find(x=>x.id===pins[t]):roster()[t==='L'?0:1]; return p ? { c:p.c ?? 0, ready:!!p.ready } : null; }
  if (!S.online || t === S.me) return S.pick[t];
  const o = oppPeer(); return o ? { c:o.c ?? 0, ready:!!o.ready } : null;
}
const canControl = t => !S.online || t === S.me;

function updateRoles() {
  if (!S.online || S.phase !== 'idle') return;
  if(RoomAccess.room()){
    const r=roster();
    if(S.spectator){S.names={L:r.find(x=>x.id===RoomAccess.playerId('L'))?.name||'',R:r.find(x=>x.id===RoomAccess.playerId('R'))?.name||''};return}
    S.me=RoomAccess.side();S.names[S.me]=S.name;S.names[other(S.me)]=r.find(x=>x.id===RoomAccess.playerId(other(S.me)))?.name||'';return;
  }
  if (S.spectator) { const r = roster(); S.names = { L:r[0]?.name || '', R:r[1]?.name || '' }; return; }
  const r = roster(), i = r.findIndex(x => x.me);
  if (i >= 2) return leaveWith('joinFull');
  const me = i === 0 ? 'L' : 'R';
  if (S.me !== me) { if (S.me) S.pick[me] = S.pick[S.me]; S.me = me; }
  const o = r[i === 0 ? 1 : 0];
  S.names[me] = S.name; S.names[other(me)] = o && !o.me ? o.name : '';
}

async function joinRoom(create=false) {
  if(S.online||S.joinMsg==='joinConnecting')return;
  const spec=S.spectator,secure=RoomAccess.enabled(),mode=RoomAccess.mode();
  if(create&&(!secure||spec))return;
  const room=secure?RoomAccess.normalizeCode($('#roomIn').value,mode):$('#roomIn').value.trim().slice(0,24);
  const name=$('#nameIn').value.trim().slice(0,12)||(spec?T[S.lang].teacher:'');
  if(!SecurityGuard.playerName(name)){S.joinMsg='joinNameNeed';return render()}
  if(!create&&(secure?!RoomAccess.validCode(room,mode):!room)){S.joinMsg=secure?'roomInvalid':spec?'specNeed':'joinNeed';return render()}
  if(!spec)try{localStorage.setItem('mb-name',name)}catch(e){}
  const attempt=++roomJoinSerial;S.joinMsg='joinConnecting';render();
  let info;
  try{info=await wireOpen(room,onNet,{create,watch:spec,mode})}
  catch(e){if(attempt!==roomJoinSerial)return;wire=null;S.joinMsg=e?.roomError||'joinFail';render();return}
  if(attempt!==roomJoinSerial)return;
  if(S.screen!=='join'||S.joinMsg!=='joinConnecting'){if(wire){wire.close();wire=null}return}
  SecurityGuard.resetRoom();
  const me=info?RoomAccess.side():spec?null:'L';
  Object.assign(S,{online:true,name,room:info?info.label:room,id:info?info.id:RoomAccess.baseId,joinedAt:info?info.joinedAt:Date.now(),peers:Object.create(null),me,joinMsg:''});
  S.pick={L:{c:0,ready:false},R:{c:1,ready:false}};
  S.names={L:me==='L'?name:'',R:me==='R'?name:''};
  sendHello();S.helloTimer=setInterval(()=>{sendHello();updateRoles();if(S.screen==='select')render()},1500);
  go('select');if(create&&info)RoomAccess.showInvite();
}
function leaveRoom() {
  roomJoinSerial++;
  if (wire) { netSend({ t:'leave' }); wire.close(); wire = null; }
  clearInterval(S.helloTimer); S.helloTimer = null; SecurityGuard.resetRoom();S.peers=Object.create(null); S.online = false; S.me = null; S.spectator = false; S.id=RoomAccess.baseId; RoomAccess.close();
}
function leaveWith(msgKey) { toMenu(); S.joinMsg = msgKey; go('join'); }

function onNet(m) {
  if(!S.online)return;
  if(!SecurityGuard.envelope(m))return SecurityGuard.drop('envelope');
  if(m.id===S.id)return;
  // Incoming client data must never be allowed to throw through a transport callback.
  try{receiveNet(m)}catch(_){SecurityGuard.drop('handlerError')}
}
function receiveNet(m){
  const G=SecurityGuard,pins=G.pinned(),known=S.peers[m.id];
  // The review packet is for teachers only; players never store rival report data.
  if(m.t==='learningReport'&&!S.spectator)return;
  if(m.t==='hello'){
    if(!G.hello(m))return G.drop('helloShape');
    if(!G.allowHello(m.id))return G.drop('helloRate');
    if(known&&(known.spec!==m.spec||known.ts!==m.ts))return G.drop('roleChange');
    if(pins&&!m.spec&&m.id!==pins.L&&m.id!==pins.R)return G.drop('thirdPlayer');
    if(!known){
      for(const [id,p] of Object.entries(S.peers))if(Date.now()-p.seen>CONFIG.PEER_TTL*3&&(!pins||id!==pins.L&&id!==pins.R))delete S.peers[id];
      if(Object.keys(S.peers).length>=G.MAX_PEERS)return G.drop('peerLimit');
    }
    S.peers[m.id]={name:m.name,ts:m.ts,c:m.c,ready:m.ready,f:m.f,spec:m.spec,qv:m.qv,mv:m.mv,streak:m.streak,mid:m.mid,ra:m.ra,seen:Date.now()};
    G.accepted();
    if(!known)sendHello();
    const opponent=!S.spectator&&oppPeer()?.id===m.id;
    // Keep retransmission bounded by one round. Only the known opponent can request its missing answers.
    if(opponent&&!m.spec&&S.match&&m.mv===Match.VERSION&&m.mid===S.match.id){
      G.resend(m);
      if(S.me==='L'&&m.ra===S.match.attempt-1&&S.roundNextPacket?.ra===S.match.attempt)netSend(S.roundNextPacket);
      if(S.me==='L'&&m.ra===S.match.attempt&&!m.rr&&S.match.last?.attempt===S.match.attempt)netSend({t:'over',...Match.tag(),w:S.match.last.winner,reason:S.match.last.reason,match:Match.snapshot()});
      if(S.me==='R'&&S.roundIntermission&&m.ra===S.match.attempt)netSend({t:'roundReady',...Match.tag()});
    }
    if(S.spectator&&!m.spec){
      if(m.f&&(!S.match||m.mid===S.match.id&&m.ra>S.match.attempt)&&!S.starting&&m.mv===Match.VERSION)netSend({t:'ask'});
      else if(!m.f&&S.phase==='over'&&S.match?.done){resetBoard();go('select')}
    }
    updateRoles();
    if(S.screen==='select'){render();maybeStart()}
    return;
  }
  // A new message cannot create a player, or change that player's role.
  if(!known)return G.drop('unknownPeer');
  if(m.t==='leave'){
    const wasOpp=S.spectator?!known.spec&&(!pins||G.fromSide(m.id)!==null):oppPeer()?.id===m.id;
    delete S.peers[m.id];G.accepted();if(!wasOpp)return;
    if(S.phase==='playing')pauseGame('left');
    else if(S.phase==='over'&&!S.match?.done){clearTimeout(S.roundTimer);S.roundIntermission=true;S.roundBanner={title:'OPPONENT LEFT',sub:'RETURN TO MAIN MENU',kind:'draw'};render()}
    else if(S.screen==='select'){S.starting=false;clearTimeout(S.cdTimer);G.resetMatch();updateRoles();render()}
    return;
  }
  if(m.t==='ask'){
    if(!known.spec||S.spectator||known.mv!==Match.VERSION||!G.allowAsk(m.id))return G.drop('syncRequest');
    G.accepted();return sendSync();
  }
  if(known.spec||known.mv!==Match.VERSION)return G.drop('peerRoleVersion');
  const from=S.spectator?known:oppPeer();
  if(!from||!S.spectator&&m.id!==from.id)return G.drop('opponent');
  const fromSide=RoomAccess.room()?RoomAccess.sideForId(m.id):pins?G.fromSide(m.id):S.spectator?(roster()[0]?.id===m.id?'L':roster()[1]?.id===m.id?'R':null):other(S.me);
  if(!fromSide)return G.drop('senderSide');
  const host=fromSide==='L';
  if(m.t==='learningReport'){
    if(!S.spectator||m.s!==fromSide||!G.matchTag(m)||!Match.matches(m)||!window.MoneyBattleLearning?.receiveTeacherRound(m))return G.drop('learningReport');
    return G.accepted();
  }
  // Validate before updating liveness or any game state.
  if(m.t==='go'){
    if(!host||S.screen!=='select'||S.starting||!G.opening(m)||roster().length!==2)return G.drop('opening');
    if(!S.spectator&&m.c[S.me==='L'?0:1]!==S.pick[S.me].c)return G.drop('ownCharacter');
  }else if(m.t==='sync'){
    if(!S.spectator||m.s!==fromSide||!G.sync(m))return G.drop('syncShape');
  }else if(m.t==='roundStart'){
    if(!host||!S.match||!G.matchTag(m)||m.mv!==Match.VERSION||m.mid!==S.match.id||m.ra!==S.match.attempt+1||
       !Match.valid(m.match)||m.match.id!==m.mid||m.match.attempt!==m.ra||m.qv!==QuestionEngine.VERSION||!QuestionEngine.isDeck(m.order))return G.drop('roundShape');
  }else{
    if(!G.matchTag(m)||!Match.matches(m))return G.drop('matchTag');
    if(m.t==='res'&&(m.s!==fromSide||!G.answer(m)))return G.drop('answerShape');
    if(m.t==='over'&&(!host||!G.winner(m.w)||!G.reason(m.reason)||!Match.valid(m.match)||m.match.id!==m.mid||m.match.attempt!==m.ra||m.match.last?.winner!==m.w||m.match.last?.reason!==m.reason))return G.drop('overShape');
    if(m.t==='roundReady'&&(S.spectator||S.me!=='L'||fromSide!=='R'))return G.drop('roundReadySide');
  }
  known.seen=Date.now();G.accepted();
  if(m.t==='go')beginCountdown(m);
  else if(m.t==='res')onRes(m);
  else if(m.t==='pause')pauseGame('user',from.name);
  else if(m.t==='resume'&&S.paused==='user')resumeGame();
  else if(m.t==='over')onOver(m);
  else if(m.t==='roundStart')onRoundStart(m);
  else if(m.t==='roundReady')S.roundGuestReady=true;
  else if(m.t==='sync')onSync(m,from);
}

// 玩家回答老师的「现在打到哪了」
function sendSync() {
  if (S.phase === 'idle' || !S.me || S.intro || !S.match) return;
  const now = Date.now(), t = S.teams[S.me];
  let hudStreak,resultStats; try { hudStreak = window.MoneyBattleHUD?.snapshot(S.me); } catch (_) {}
  // V7.3: optional read-only statistics in the existing teacher snapshot.
  try { resultStats=window.MoneyBattleResults?.snapshot(S.me); } catch (_) {}
  netSend({ t:'sync', ...Match.tag(), match:Match.snapshot(), s:S.me, go:{ qv:QuestionEngine.VERSION, order:S.order, c:[S.chars.L, S.chars.R], n:[S.names.L, S.names.R] }, hp:S.hp, over:S.me==='L'&&S.match.last?.attempt===S.match.attempt?{w:S.match.last.winner,reason:S.match.last.reason}:null, paused:S.paused,
    team:{ index:t.index, status:t.status, result:t.result, selected:t.status==='feedback'&&t.result!=='timeout'?t.selected:null, answered:t.answered, ms:Math.max(0, t.deadline - now), adv:Math.max(0, t.advanceAt - now), ...(Number.isInteger(hudStreak) ? { hudStreak } : {}), ...(resultStats ? { resultStats } : {}) } });
  try{window.MoneyBattleLearning?.sendTeacherReport()}catch(_){}
}
// 老师收到玩家的战况：第一份用来开局，之后每个玩家各补自己这一队的进度
function onSync(m,from){
  const t=m.s;if(!SecurityGuard.sync(m))return SecurityGuard.drop('syncValidation');
  if(m.go?.qv!==QuestionEngine.VERSION||!QuestionEngine.isDeck(m.go.order))return warnQuestionVersion();
  const pins=SecurityGuard.pinned(),host=RoomAccess.room()?RoomAccess.sideForId(m.id)==='L':pins?pins.L===m.id:roster()[0]?.id===m.id;
  const need=!S.match||S.match.id===m.mid&&m.ra>S.match.attempt;
  if(need){
    if(!host||t!=='L'||!SecurityGuard.pin(roster()))return;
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
  SecurityGuard.drain(t,applyRemoteAnswer);
  if(m.over&&host&&S.phase==='playing'){
    if(S.match.last?.attempt===S.match.attempt){S.phase='over';S.winner=m.over.w;S.hp={...S.match.last.hp};stopClock();try{window.MoneyBattleLearning?.commit()}catch(_){}scheduleResult(m.over.reason)}
    else onOver({...m,t:'over',w:m.over.w,reason:m.over.reason});
  }else if(m.paused&&!S.paused)pauseGame(m.paused,from.name);
  render();
}
