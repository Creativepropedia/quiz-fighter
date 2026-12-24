/* V7.4 — host-coordinated best-of-three match state. A draw consumes an attempt, not a win. */
const Match = (() => {
  'use strict';
  const VERSION='7.5.1', sides=['L','R'], pair=fn=>Object.fromEntries(sides.map(t=>[t,fn(t)]));
  const copy=x=>JSON.parse(JSON.stringify(x)), count=x=>Number.isSafeInteger(x)&&x>=0;
  const fresh=()=>({answered:0,correct:0,max:0,bad:0});
  function start(id,arena,streaks){
    S.match={id,arena:arena||null,attempt:1,wins:{L:0,R:0},perfectWins:{L:0,R:0},total:pair(fresh),last:null,done:false,winner:null,streakBefore:pair(t=>count(streaks?.[t])?streaks[t]:null),streakAfter:null,recorded:false};
    S.roundIntermission=false;S.roundAwait=false;S.roundBanner=null;S.roundReadyAt=0;S.roundGuestReady=false;S.roundNextPacket=null;
    return S.match;
  }
  function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
  function ensure(){
    if(S.match)return S.match;
    const names=sides.map(t=>CHARS[S.chars[t]]?.id);
    const arena=window.MoneyBattleArena?.pickFor?.(S.order,names)||null;
    return start(id(),arena, pair(t=>!S.online?Progress.get(t).streak:t===S.me?Progress.get().streak:oppPeer()?.streak));
  }
  function snapshot(){return S.match?copy(S.match):null}
  const G=SecurityGuard;
  const tally=(x,limit)=>G.record(x)&&['answered','correct','max','bad'].every(k=>G.int(x[k],0,limit))&&
    x.correct+x.bad===x.answered&&x.max<=Math.min(x.correct,CONFIG.ROUNDS);
  const streaks=x=>G.record(x)&&sides.every(t=>x[t]===null||G.int(x[t]));
  function valid(m){
    if(!G.record(m)||!G.ident(m.id)||!G.arena(m.arena)||!G.int(m.attempt,1,G.MAX_ATTEMPT)||
      !G.record(m.wins)||!G.record(m.perfectWins)||!G.record(m.total)||!streaks(m.streakBefore)||
      typeof m.done!=='boolean'||typeof m.recorded!=='boolean'||!G.winner(m.winner))return false;
    if(!sides.every(t=>G.int(m.wins[t],0,2)&&G.int(m.perfectWins[t],0,m.wins[t])))return false;
    const wins=m.wins.L+m.wins.R;
    if(m.wins.L===2&&m.wins.R===2||m.done!==(m.wins.L===2||m.wins.R===2)||
       m.winner!==(m.done?(m.wins.L===2?'L':'R'):null)||wins>m.attempt)return false;
    const l=m.last;
    if(l===null)return m.attempt===1&&!wins&&!m.done&&m.streakAfter===null&&sides.every(t=>tally(m.total[t],0));
    if(!G.record(l)||!G.int(l.attempt,Math.max(1,m.attempt-1),m.attempt)||wins>l.attempt||
      !G.winner(l.winner)||!G.reason(l.reason)||!G.hp(l.hp)||!G.record(l.reports)||
      !G.int(l.round,1,3)||typeof l.perfect!=='boolean'||!(l.attempt===m.attempt||!m.done))return false;
    if(!sides.every(t=>tally(l.reports[t],CONFIG.ROUNDS)&&tally(m.total[t],l.attempt*CONFIG.ROUNDS)&&
       ['answered','correct','bad','max'].every(k=>m.total[t][k]>=l.reports[t][k])))return false;
    // The round's reported correct answers must explain both HP values.
    if(!sides.every(t=>l.hp[t]===Math.max(0,CONFIG.HP-l.reports[other(t)].correct*CONFIG.DMG)))return false;
    if(l.reason==='completed'&&!sides.every(t=>l.reports[t].answered===CONFIG.ROUNDS))return false;
    const actual=l.hp.L===l.hp.R?null:l.hp.L>l.hp.R?'L':'R';
    if(actual!==l.winner||l.reason==='ko'&&(!l.winner||l.hp[other(l.winner)]!==0)||
       l.winner!==null&&m.wins[l.winner]<1||l.round!==Math.min(3,wins+(l.winner?0:1)))return false;
    const perfect=!!l.winner&&l.hp[l.winner]===CONFIG.HP&&l.reports[l.winner].answered>0&&l.reports[l.winner].correct===l.reports[l.winner].answered;
    if(l.perfect!==perfect||l.perfect&&m.perfectWins[l.winner]<1)return false;
    if(m.done&&(!streaks(m.streakAfter)||l.winner!==m.winner||l.attempt!==m.attempt)||!m.done&&m.streakAfter!==null)return false;
    return true;
  }
  const reportCopy=r=>({answered:r.answered,correct:r.correct,max:r.max,bad:r.bad});
  function adopt(m){
    if(!valid(m))return false;
    const l=m.last;
    S.match={id:m.id,arena:m.arena,attempt:m.attempt,wins:pair(t=>m.wins[t]),perfectWins:pair(t=>m.perfectWins[t]),
      total:pair(t=>reportCopy(m.total[t])),last:l?{attempt:l.attempt,round:l.round,winner:l.winner,reason:l.reason,hp:pair(t=>l.hp[t]),reports:pair(t=>reportCopy(l.reports[t])),perfect:l.perfect}:null,
      done:m.done,winner:m.winner,streakBefore:pair(t=>m.streakBefore[t]),streakAfter:m.streakAfter?pair(t=>m.streakAfter[t]):null,recorded:false};
    return true;
  }
  // Verify transition deltas against the previous accepted match snapshot, not arbitrary totals.
  function sameProgress(a,b){return a.id===b.id&&a.arena===b.arena&&a.done===b.done&&a.winner===b.winner&&sides.every(t=>a.wins[t]===b.wins[t]&&
    a.perfectWins[t]===b.perfectWins[t]&&['answered','correct','max','bad'].every(k=>a.total[t][k]===b.total[t][k])&&a.streakBefore[t]===b.streakBefore[t]);}
  function validOver(m){
    const a=S.match,l=m.last;if(!a||!valid(m)||m.id!==a.id||m.arena!==a.arena||m.attempt!==a.attempt||l?.attempt!==a.attempt||a.done)return false;
    return sides.every(t=>m.streakBefore[t]===a.streakBefore[t]&&m.wins[t]===a.wins[t]+(l.winner===t?1:0)&&
      m.perfectWins[t]===a.perfectWins[t]+(l.winner===t&&l.perfect?1:0)&&
      ['answered','correct','bad'].every(k=>m.total[t][k]===a.total[t][k]+l.reports[t][k])&&m.total[t].max===Math.max(a.total[t].max,l.reports[t].max));
  }
  function validNext(m){const a=S.match;return !!a&&!a.done&&valid(m)&&m.attempt===a.attempt+1&&a.last?.attempt===a.attempt&&m.last?.attempt===a.attempt&&sameProgress(a,m)&&
    ['attempt','round','winner','reason','perfect'].every(k=>m.last[k]===a.last[k])&&sides.every(t=>m.last.hp[t]===a.last.hp[t]&&['answered','correct','max','bad'].every(k=>m.last.reports[t][k]===a.last.reports[t][k]))}
  function round(){const m=S.match;return m?Math.min(3,m.wins.L+m.wins.R+(m.last?.attempt===m.attempt&&m.last.winner?0:1)):1}
  function label(){const n=round();return n===3?'FINAL ROUND':'ROUND '+n}
  function tag(){const m=ensure();return {mid:m.id,ra:m.attempt,mv:VERSION}}
  function matches(p){return !!S.match&&p.mv===VERSION&&p.mid===S.match.id&&p.ra===S.match.attempt}
  function report(t){
    const n=S.teams[t].answered||0,bad=Math.max(0,Math.min(n,S.stats[t]?.bad||0)),r=window.MoneyBattleResults?.snapshot?.(t);
    return {answered:n,correct:r?.correct??n-bad,max:r?.max??0,bad};
  }
  function resolve(w,reason){
    const m=ensure(); if(m.last?.attempt===m.attempt)return m.last;
    const reports=pair(report),perfect=!!w&&S.hp[w]===CONFIG.HP&&reports[w].answered>0&&reports[w].correct===reports[w].answered;
    m.last={attempt:m.attempt,round:round(),winner:w||null,reason,hp:{...S.hp},reports,perfect};
    for(const t of sides){const r=reports[t],a=m.total[t];a.answered+=r.answered;a.correct+=r.correct;a.bad+=r.bad;a.max=Math.max(a.max,r.max)}
    if(w){m.wins[w]++;if(perfect)m.perfectWins[w]++}
    m.done=!!w&&m.wins[w]===2;m.winner=m.done?w:null;
    if(m.done)m.streakAfter=pair(t=>m.winner===t?(m.streakBefore[t]===null?null:m.streakBefore[t]+1):0);
    return m.last;
  }
  function next(){
    const m=S.match;if(!m||m.done||m.last?.attempt!==m.attempt)return false;
    m.attempt++;S.roundIntermission=false;S.roundAwait=false;S.roundBanner=null;S.roundReadyAt=0;S.roundGuestReady=false;return true
  }
  function doublePerfect(){const m=S.match;return !!m?.done&&m.wins[other(m.winner)]===0&&m.perfectWins[m.winner]===2}
  function roundPerfect(){return !!S.match?.last?.perfect&&S.match.last.attempt===S.match.attempt}
  function point(){const m=S.match;if(!m||m.done||m.wins.L===m.wins.R)return null;return m.wins.L===1?'L':m.wins.R===1?'R':null}
  function reset(){clearTimeout(S.roundTimer);S.roundTimer=null;S.match=null;S.roundIntermission=false;S.roundAwait=false;S.roundBanner=null;S.roundNextPacket=null;S.roundGuestReady=false}
  function audit(){return {version:VERSION,match:snapshot(),round:round(),intermission:!!S.roundIntermission,waiting:!!S.roundAwait,tag:S.match?tag():null}}
  return Object.freeze({VERSION,id,start,ensure,snapshot,adopt,valid,validOver,validNext,round,label,tag,matches,resolve,next,doublePerfect,roundPerfect,point,reset,audit});
})();
