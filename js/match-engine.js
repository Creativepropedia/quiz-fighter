/* V7.4 — authoritative best-of-three match state. A draw consumes an attempt, not a win. */
const Match = (() => {
  'use strict';
  const VERSION='7.4.0', sides=['L','R'], pair=fn=>Object.fromEntries(sides.map(t=>[t,fn(t)]));
  const copy=x=>JSON.parse(JSON.stringify(x)), count=x=>Number.isSafeInteger(x)&&x>=0;
  const fresh=()=>({answered:0,correct:0,max:0,bad:0});
  function start(id,arena,streaks){
    S.match={id,arena:arena||null,attempt:1,wins:{L:0,R:0},perfectWins:{L:0,R:0},total:pair(fresh),last:null,done:false,winner:null,streakBefore:pair(t=>count(streaks?.[t])?streaks[t]:null),streakAfter:null,recorded:false};
    S.roundIntermission=false;S.roundAwait=false;S.roundBanner=null;S.roundReadyAt=0;S.roundGuestReady=false;S.roundNextPacket=null;
    return S.match;
  }
  function id(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
  function ensure(){
    if(S.match)return S.match;
    const names=sides.map(t=>CHARS[S.chars[t]]?.id);
    const arena=window.MoneyBattleArena?.pickFor?.(S.order,names)||null;
    return start(id(),arena, pair(t=>!S.online?Progress.get(t).streak:t===S.me?Progress.get().streak:oppPeer()?.streak));
  }
  function snapshot(){return S.match?copy(S.match):null}
  function valid(m){
    return m&&typeof m.id==='string'&&m.id.length<=80&&count(m.attempt)&&m.attempt>=1&&
      sides.every(t=>count(m.wins?.[t])&&m.wins[t]<=2&&count(m.perfectWins?.[t])&&m.perfectWins[t]<=m.wins[t]&&m.total?.[t]&&
       ['answered','correct','max','bad'].every(k=>count(m.total[t][k]))&&m.total[t].correct<=m.total[t].answered&&m.total[t].bad<=m.total[t].answered&&m.total[t].max<=m.total[t].correct)&&
      !(m.wins.L===2&&m.wins.R===2)&&m.done===(m.wins.L===2||m.wins.R===2)&&(!m.done||m.winner===(m.wins.L===2?'L':'R'));
  }
  function adopt(m){if(!valid(m))return false;S.match=copy(m);S.match.recorded=false;return true}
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
  return Object.freeze({VERSION,id,start,ensure,snapshot,adopt,valid,round,label,tag,matches,resolve,next,doublePerfect,roundPerfect,point,reset,audit});
})();
