/* Money Battle V7.5.2 — client validation plus separately enforced room membership.
   No database access, no network probes, no changes to combat/VFX/audio.
   Local progress remains client-owned. RoomAccess enforces membership via Supabase RLS. */
const SecurityGuard = (() => {
  'use strict';
  const VERSION='7.5.4', MAX_PEERS=128, MAX_ATTEMPT=1000000, MAX_PROGRESS=100000000;
  const side=x=>x==='L'||x==='R', int=(x,min=0,max=MAX_PROGRESS)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
  const string=(x,max,min=0)=>typeof x==='string'&&x.length>=min&&x.length<=max;
  const ident=x=>string(x,80,1)&&/^[a-zA-Z0-9_-]+$/.test(x)&&!['__proto__','prototype','constructor'].includes(x);
  const playerName=x=>string(x,12,1)&&!/[\u0000-\u001f\u007f]/.test(x);
  const character=x=>int(x,0,CHARS.length-1);
  const winner=x=>x===null||side(x);
  const reason=x=>x==='ko'||x==='completed';
  const result=x=>['correct','wrong','timeout'].includes(x);
  const hp=x=>record(x)&&['L','R'].every(t=>int(x[t],0,CONFIG.HP));
  const bool=x=>typeof x==='boolean';
  const arena=x=>x===null||['cyber-vault','golden-heaven','millionaire-empire','money-street','skyline-rooftop','stock-exchange'].includes(x);
  const chars=x=>Array.isArray(x)&&x.length===2&&[0,1].every(i=>character(x[i]));
  const names=x=>Array.isArray(x)&&x.length===2&&[0,1].every(i=>playerName(x[i]));
  const matchTag=m=>ident(m.mid)&&int(m.ra,1,MAX_ATTEMPT)&&string(m.mv,24,1);
  const counters=Object.create(null);
  let total=0, accepted=0, pins=null, askTimes=new Map(), helloTimes=new Map(), sent=new Map(), pending={L:new Map(),R:new Map()};
  const drop=key=>{counters[key]=(counters[key]||0)+1;total++;return false};
  function resetRound(){sent.clear();pending.L.clear();pending.R.clear()}
  function resetMatch(){pins=null;resetRound()}
  function resetRoom(){resetMatch();askTimes.clear();helloTimes.clear()}
  function pin(players){
    if(pins||!S.online)return true;
    if(players.length!==2||players[0].id===players[1].id)return false;
    pins=Object.freeze({L:players[0].id,R:players[1].id});return true;
  }
  const pinned=()=>pins, fromSide=id=>pins?(pins.L===id?'L':pins.R===id?'R':null):null;
  function mayRate(map,id,windowMs,burst,max=MAX_PEERS){
    const now=Date.now();let q=map.get(id);
    if(map.size>=max&&!map.has(id)){for(const [k,v] of map){if(now-v.at>CONFIG.PEER_TTL*3)map.delete(k)}if(map.size>=max)return false}
    if(!q||now-q.at>=windowMs){q={at:now,n:0};map.set(id,q)}
    if(q.n>=burst)return false;q.n++;return true;
  }
  const keys={
    hello:'t id qv mv streak mid ra rr ack name ts c ready f spec',leave:'t id',ask:'t id',
    go:'t id qv order c n mv match',res:'t id mid ra mv s qi result i hudStreak',
    pause:'t id mid ra mv',resume:'t id mid ra mv',over:'t id mid ra mv w reason match',
    roundStart:'t id mid ra mv qv order match',roundReady:'t id mid ra mv',
    sync:'t id mid ra mv match s go hp over paused team',
    learningReport:'t id mid ra mv s attempt round winner answered correct rows'
  };
  function envelope(m){return record(m)&&ident(m.id)&&Object.hasOwn(keys,m.t)&&Object.keys(m).every(k=>keys[m.t].split(' ').includes(k))}
  function hello(m){
    return playerName(m.name)&&int(m.ts,1,Number.MAX_SAFE_INTEGER)&&character(m.c)&&bool(m.ready)&&bool(m.f)&&bool(m.spec)&&
      int(m.qv,1,10000)&&string(m.mv,24,1)&&int(m.streak)&&bool(m.rr)&&
      (m.mid===null?m.ra===0:ident(m.mid)&&int(m.ra,1,MAX_ATTEMPT))&&
      (m.ack===undefined||int(m.ack,0,CONFIG.ROUNDS));
  }
  function answer(m,deck=S.order){
    if(!matchTag(m)||!side(m.s)||!int(m.qi,0,CONFIG.ROUNDS-1)||!result(m.result)||!Array.isArray(deck))return false;
    const q=deck[m.qi];if(!q)return false;
    if(m.hudStreak!==undefined&&!int(m.hudStreak,0,m.qi+1))return false;
    return m.result==='timeout'?m.i===null:int(m.i,0,2)&&((m.result==='correct')===(m.i===q.a));
  }
  function stats(x,answered){return record(x)&&int(x.through,0,CONFIG.ROUNDS)&&x.through===answered&&int(x.correct,0,answered)&&int(x.max,0,x.correct)&&int(x.current,0,x.max)}
  function team(x,deck){
    if(!record(x)||!int(x.index,0,CONFIG.ROUNDS)||!int(x.answered,0,CONFIG.ROUNDS)||!['active','feedback','done'].includes(x.status)||
       !int(x.ms,0,Math.max(60000,CONFIG.TIME*1000+5000))||!int(x.adv,0,Math.max(60000,CONFIG.FEEDBACK_MS+5000)))return false;
    if(x.status==='active'&&(x.index>=CONFIG.ROUNDS||x.answered!==x.index||x.result!==null||x.selected!==null))return false;
    if(x.status==='done'&&(x.index!==CONFIG.ROUNDS||x.answered!==CONFIG.ROUNDS||x.result!==null||x.selected!==null))return false;
    if(x.status==='feedback'&&(x.index>=CONFIG.ROUNDS||x.answered!==x.index+1||!result(x.result)||
      (x.result==='timeout'?x.selected!==null:!int(x.selected,0,2)||((x.result==='correct')!==(x.selected===deck[x.index]?.a)))))return false;
    return (x.hudStreak===undefined||int(x.hudStreak,0,x.answered))&&(x.resultStats===undefined||stats(x.resultStats,x.answered));
  }
  function opening(m){
    return record(m)&&m.qv===QuestionEngine.VERSION&&m.mv===Match.VERSION&&chars(m.c)&&names(m.n)&&
      QuestionEngine.isDeck(m.order)&&Match.valid(m.match)&&m.match.attempt===1&&m.match.last===null&&m.match.wins.L===0&&m.match.wins.R===0&&!m.match.done;
  }
  function sync(m){
    if(!matchTag(m)||!side(m.s)||m.mv!==Match.VERSION||!Match.valid(m.match)||m.match.id!==m.mid||m.match.attempt!==m.ra||
       !record(m.go)||m.go.qv!==QuestionEngine.VERSION||!chars(m.go.c)||!names(m.go.n)||!QuestionEngine.isDeck(m.go.order)||
       !hp(m.hp)||!team(m.team,m.go.order)||![null,'user','net','left'].includes(m.paused))return false;
    return m.over===null||(record(m.over)&&winner(m.over.w)&&reason(m.over.reason)&&m.match.last?.attempt===m.ra&&m.match.last.winner===m.over.w&&m.match.last.reason===m.over.reason);
  }
  function answerCopy(m){return {t:'res',mid:m.mid,ra:m.ra,mv:m.mv,s:m.s,qi:m.qi,result:m.result,i:m.i,...(m.hudStreak===undefined?{}:{hudStreak:m.hudStreak})}}
  function rememberSent(m){if(m.t==='res'&&answer(m))sent.set(m.qi,answerCopy(m))}
  function resend(m){if(!S.match||m.mid!==S.match.id||m.ra!==S.match.attempt||!int(m.ack,0,CONFIG.ROUNDS))return;
    for(const [qi,p] of sent)if(qi>=m.ack)netSend(p);
  }
  function buffer(t,m){if(!side(t)||!answer(m)||m.qi<S.teams[t].answered)return false;
    const q=pending[t];if(q.has(m.qi))return false;q.set(m.qi,answerCopy(m));return true;
  }
  function drain(t,apply){const q=pending[t];for(const k of q.keys())if(k<S.teams[t].answered)q.delete(k);
    while(S.phase==='playing'&&!S.intro&&q.has(S.teams[t].answered)){const i=S.teams[t].answered,m=q.get(i);q.delete(i);apply(m);if(S.teams[t].answered===i)break}
  }
  function queueIntro(m){
    const p=S.introPending;
    if(p.some(x=>x.t===m.t&&x.ra===m.ra&&(m.t==='res'?x.s===m.s&&x.qi===m.qi:true)))return false;
    if(p.length>CONFIG.ROUNDS*2+2)return drop('introLimit');
    p.push(m.t==='res'?answerCopy(m):m);return true;
  }
  const audit=()=>({version:VERSION,protocol:Match.VERSION,mode:'room-access-and-client-validation',debugUnlock:false,roomAuthenticated:typeof RoomAccess!=='undefined'&&RoomAccess.connected(),
    accepted,rejected:total,reasons:{...counters},pendingAnswers:pending.L.size+pending.R.size,peerLimit:MAX_PEERS});
  return Object.freeze({VERSION,MAX_PEERS,MAX_ATTEMPT,MAX_PROGRESS,side,int,record,string,ident,playerName,character,winner,reason,result,hp,arena,chars,names,matchTag,
    drop,accepted:()=>accepted++,audit,resetRound,resetRoom,resetMatch,pin,pinned,fromSide,envelope,hello,answer,opening,sync,rememberSent,resend,buffer,drain,queueIntro,
    allowAsk:id=>mayRate(askTimes,id,1500,4),allowHello:id=>mayRate(helloTimes,id,1000,8)});
})();
