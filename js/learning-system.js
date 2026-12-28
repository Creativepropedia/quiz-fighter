/* Money Battle V8.0 — local-only, match-end answer review.
   Captures submitted/timeout answers for the local player's side, not rival packets.
   The host's confirmed round report bounds the log. No network, storage or combat changes. */
(function(){
'use strict';
const VERSION='8.0.0', SIDES=['L','R'], MAX_ROUNDS=64;
let store=null, dialog=null, view=null, opener=null, fallback=null, sendTimer=null, askTimer=null, lastSend=0, askCount=0;
const reportRates=new Map();
const game=()=>window.__game;
const state=()=>game()?.S;
const tr=(zh,en)=>state()?.lang==='en'?en:zh;
const sid=t=>t==='L'||t==='R';
const sideName=t=>t==='L'?'P1':'P2';
const canOwn=(s,t)=>!!s&&!s.spectator&&sid(t)&&(!s.online||s.me===t);
const currentSides=s=>SIDES.filter(t=>canOwn(s,t));
function clearView(){
  view=null;
  if(dialog){if(dialog.open)dialog.close();dialog.replaceChildren();}
}
function reset(){
  clearView();store=null;clearTimeout(sendTimer);sendTimer=null;clearTimeout(askTimer);askTimer=null;lastSend=0;askCount=0;reportRates.clear();
  if(fallback){fallback.hidden=true;fallback.parentElement?.classList.remove('mb8-has-review');}
}
function ensure(){
  const s=state(),m=s?.match;
  if(!m||(!s.spectator&&!currentSides(s).length))return null;
  const sides=s.spectator?SIDES.slice():currentSides(s);
  if(!store||store.id!==m.id||store.sides.join()!==sides.join()){
    reset();store={id:m.id,sides,rounds:new Map(),omitted:0};
  }
  return store;
}
function begin(){
  const s=state(),a=ensure();
  if(!a||!s.match||a.rounds.has(s.match.attempt))return;
  if(a.rounds.size>=MAX_ROUNDS){a.omitted++;return}
  a.rounds.set(s.match.attempt,{attempt:s.match.attempt,round:Math.min(3,s.match.wins.L+s.match.wins.R+1),
    final:false,winner:null,entries:Object.fromEntries(a.sides.map(t=>[t,new Map()])),reports:null});
}
function capture(t,qi,result,selected,q,remote=false){
  const s=state();
  // Only call from the already-accepted local resolve path. Never accept opponent packets.
  if(!s||s.phase!=='playing'||s.intro||!(remote?s.spectator&&sid(t):canOwn(s,t))||!s.match||
     !Number.isInteger(qi)||qi<0||qi>=s.order.length||q!==s.order[qi]||
     !['correct','wrong','timeout'].includes(result))return;
  if(result==='timeout')selected=null;
  else if(!Number.isInteger(selected)||selected<0||selected>2||(selected===q.a)!==(result==='correct'))return;
  begin();const r=store?.rounds.get(s.match.attempt),entries=r?.entries[t];
  if(!entries||r.final||entries.has(qi))return;
  // Copy only the question encountered. Retain exact bilingual question/option order,
  // answer and original lesson explanation; the next round may replace S.order entirely.
  const text=l=>({q:q[l].q,o:q[l].o.slice(),e:q[l].e});
  entries.set(qi,{qi,id:q.id,c:q.c,a:q.a,result,selected,zh:text('zh'),en:text('en')});
}
function captureRemote(t,qi,result,selected,q){if(state()?.spectator)capture(t,qi,result,selected,q,true)}
function commit(){
  const s=state(),m=s?.match,l=m?.last;
  if(!l||l.attempt!==m.attempt)return;
  begin();const r=store?.rounds.get(m.attempt);
  if(!r||r.final)return;
  r.final=true;r.round=l.round;r.winner=l.winner;
  r.reports={};
  for(const t of store.sides){
    const report=l.reports[t],entries=r.entries[t];
    // A peer may have answered at nearly the same instant as the host's KO. Only
    // the prefix acknowledged in the authoritative report belongs to this round.
    for(const qi of entries.keys())if(qi>=report.answered)entries.delete(qi);
    const ordered=[...entries.values()].sort((x,y)=>x.qi-y.qi);
    const exact=ordered.length===report.answered&&ordered.every((x,i)=>x.qi===i)&&ordered.filter(x=>x.result==='correct').length===report.correct;
    r.reports[t]={answered:report.answered,correct:report.correct,exact};
  }
}
function available(){
  const s=state();
  return !!(s&&s.screen==='fight'&&s.phase==='over'&&s.resultReady&&s.match?.done&&
    (s.spectator||currentSides(s).length)&&store?.id===s.match.id&&store.rounds.size);
}
function roundsFor(t){
  if(!available()||!(state().spectator?sid(t):canOwn(state(),t))||!store.sides.includes(t))return [];
  return [...store.rounds.values()].filter(r=>r.final&&r.reports?.[t]);
}
function entriesFor(t){
  return roundsFor(t).flatMap(r=>[...r.entries[t].values()].sort((a,b)=>a.qi-b.qi).map(e=>({...e,attempt:r.attempt,round:r.round})));
}
function totals(t){
  const rows=entriesFor(t),rounds=roundsFor(t),report=state()?.match?.total?.[t];
  const correct=rows.filter(e=>e.result==='correct').length,wrong=rows.filter(e=>e.result==='wrong').length,timeout=rows.filter(e=>e.result==='timeout').length;
  const exact=!!report&&rounds.every(r=>r.reports[t].exact)&&!store.omitted&&report.answered===rows.length&&report.correct===correct;
  return {rows,correct,wrong,timeout,total:rows.length,exact,confirmed:report?.answered??0};
}
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
function button(txt,fn,cls=''){
  const b=node('button','mb8-btn '+cls,txt);b.type='button';
  b.addEventListener('click',()=>{if(b.disabled)return;uiSound();fn()});return b;
}
function uiSound(){try{window.__game?.Sfx?.playUI?.('click',.60)}catch(_){}}
const statusLabel=x=>x==='correct'?tr('答对','CORRECT'):x==='wrong'?tr('答错','WRONG'):tr('超时','TIMEOUT');
const symbol=x=>x==='correct'?'✓':x==='wrong'?'×':'—';
const catLabel=c=>typeof CAT!=='undefined'&&CAT[c]?.[state()?.lang]||c;
const langData=q=>q[state()?.lang==='en'?'en':'zh'];
function panel(title,cls=''){
  const el=node('section','mb8-panel '+cls);
  if(title!==null)el.append(node('h3','mb8-panel-title',title));
  return el;
}
function playerCard(t){
  const s=state(),c=game()?.CHARS?.[s.chars[t]],card=node('div','mb8-player side-'+t);
  if(c&&/^[a-z0-9-]+$/i.test(c.id)){
    const img=node('img','mb8-portrait');img.src='characters/'+c.id+'/portrait.png';img.alt='';img.addEventListener('error',()=>img.remove(),{once:true});card.append(img);
  }
  const div=node('div','mb8-player-name');
  div.append(node('strong','',sideName(t)),node('span','',s.online?s.names[t]:(c?.[s.lang]?.name||sideName(t))));
  card.append(div);return card;
}
function header(title){
  const head=node('header','mb8-header'),brand=node('div','mb8-brand');
  brand.append(node('span','mb8-brand-name','MONEY BATTLE'),node('h2','',title));
  const actions=node('div','mb8-header-actions');
  const lang=button(tr('EN','中文'),()=>{const s=state();if(!s)return;s.lang=s.lang==='zh'?'en':'zh';try{render()}catch(_){};if(dialog?.open&&view?.lang!==s.lang)draw()},'mb8-small');
  lang.setAttribute('aria-label',tr('切换语言','Change language'));
  const back=button(tr('◀ 返回结算','◀ RESULTS'),close,'mb8-small');back.id='mb8Back';
  actions.append(lang,back);head.append(brand,actions);return head;
}
function mount(){
  if(dialog)return dialog;
  dialog=node('dialog','mb8-dialog');dialog.id='mb8Review';
  dialog.setAttribute('aria-label','Answer review');
  document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('close',()=>{if(!dialog.open){view=null;dialog.replaceChildren();if(opener?.isConnected&&!opener.hidden)opener.focus({preventScroll:true})}});
  return dialog;
}
function close(){
  if(dialog?.open)dialog.close();
  view=null;if(dialog)dialog.replaceChildren();
  if(opener?.isConnected&&!opener.hidden)opener.focus({preventScroll:true});opener=null;
}
function open(){
  if(!available())return false;
  uiSound();opener=document.activeElement;
  view={side:state().spectator?'teacher':state().online?state().me:null,tab:'review',attempt:null,filter:'all',topic:null,qi:null,lang:state().lang};
  try{
    const el=mount();draw();if(!el.open)el.showModal();
    el.querySelector('button')?.focus({preventScroll:true});return true;
  }catch(e){clearView();console.warn('[Money Battle Learning] Review unavailable',e?.message);return false}
}
function chooseSide(t){
  if(!available()||!view||!canOwn(state(),t)||!store.sides.includes(t))return;
  // Shared-device hand-off: only one side's records are inserted in the DOM.
  // A shared local device has no separate authenticated player identities.
  view={side:t,tab:'review',attempt:null,filter:'all',topic:null,qi:null,lang:state().lang};
  draw();dialog.querySelector('#mb8Back')?.focus({preventScroll:true});
}
function chooseView(){
  const box=panel(tr('请选择自己的答题记录','SELECT YOUR ANSWER RECORD'),'mb8-chooser');
  box.append(node('p','mb8-note',tr('请将设备交给对应玩家，一次只显示一位玩家的记录。','Hand the device to the player reviewing. One player’s record is shown at a time.')));
  const cards=node('div','mb8-choice-grid');
  for(const t of currentSides(state())){
    const b=button('',()=>chooseSide(t),'mb8-side-choice side-'+t);b.append(playerCard(t),node('strong','mb8-start',tr('查看 '+sideName(t)+' 的答案','REVIEW '+sideName(t))+' ▶'));cards.append(b);
  }
  box.append(cards);return box;
}
function statBar(t,stats){
  const bar=node('section','mb8-statbar');bar.append(playerCard(t));
  const numbers=node('div','mb8-numbers');
  const vals=[['correct',stats.correct,tr('答对','CORRECT')],['wrong',stats.wrong,tr('答错','WRONG')],['timeout',stats.timeout,tr('超时','TIMEOUT')],['accuracy',stats.exact&&stats.total?Math.round(stats.correct/stats.total*100)+'%':stats.exact?'0%':'—',tr('正确率','ACCURACY')]];
  for(const [k,v,txt] of vals){const cell=node('div','mb8-number '+k);cell.append(node('b','',String(v)),node('span','',txt));numbers.append(cell)}
  bar.append(numbers);return bar;
}
function tabbar(){
  const bar=node('nav','mb8-tabs');
  const tabs=[['review',tr('逐题复盘','ANSWER REVIEW')],['report',tr('知识报告','KNOWLEDGE REPORT')]];
  for(const [key,txt] of tabs){const b=button(txt,()=>{view.tab=key;draw()});b.setAttribute('aria-pressed',String(view.tab===key));bar.append(b)}
  return bar;
}
function roundLabel(r){
  const base=r.round===3?tr('决胜局','FINAL ROUND'):tr('第 '+r.round+' 局','ROUND '+r.round);
  const siblings=(view.side==='teacher'?teacherRounds():roundsFor(view.side)).filter(x=>x.round===r.round);
  if(siblings.length>1)return base+' · '+tr('场次 '+r.attempt,'#'+r.attempt)+(r.winner===null?tr(' 平局',' DRAW'):'');
  return base+(r.winner===null?tr(' · 平局',' · DRAW'):'');
}
function matchesEntry(e){return (view.filter==='all'||e.result===view.filter)&&(!view.topic||e.c===view.topic)}
function selectEntry(e,scroll=false){
  view.attempt=e.attempt;view.qi=e.qi;draw();
  if(scroll&&window.matchMedia('(max-width:620px) and (orientation:portrait)').matches)dialog.querySelector('#mb8Detail')?.scrollIntoView({block:'start',behavior:'auto'});
}
function approvedRecap(e){
  // Only the specifically approved classroom example. Guard the exact question and
  // answer so an edited question cannot accidentally receive stale numbers.
  if((e.id==='original-17'&&e.zh.q==='零用钱每月 RM300，用 50/30/20 法则（需要/想要/储蓄），储蓄是多少？'&&e.zh.o[e.a]==='RM60')||(e.id==='original-18'&&e.zh.q==='同样 RM300，用 50/30/20 法则，"想要"的部分是多少？'&&e.zh.o[e.a]==='RM90')){
    return tr('按照课堂的 50/30/20 法则，把 RM300 分为 RM150 的需要支出、RM90 的想要支出和 RM60 的储蓄。收到零用钱后，先留出 RM60 储蓄，再安排其余支出。',
      'Apply the 50/30/20 method taught in class: RM150 for needs, RM90 for wants, and RM60 for savings. Set aside RM60 for savings before allocating the other expenses.');
  }
  return null;
}
function review(stats){
  const all=roundsFor(view.side);let round=all.find(r=>r.attempt===view.attempt)||all[0];
  if(round)view.attempt=round.attempt;
  const wrap=node('div','mb8-review-grid'),nav=panel(null,'mb8-nav');
  const heading=node('div','mb8-nav-head');heading.append(node('h3','mb8-panel-title',tr('题目地图','QUESTION MAP')),node('span','mb8-dim',tr('仅已作答题目','ANSWERED ONLY')));nav.append(heading);
  // Native select stays usable when a drawn round is replayed many times.
  const roundSelect=node('select','mb8-round-select');roundSelect.setAttribute('aria-label',tr('选择比赛局数','Select round'));
  for(const r of all){const opt=node('option','',roundLabel(r)+' ('+(r.reports[view.side]?.answered??0)+')');opt.value=String(r.attempt);roundSelect.append(opt)}
  if(round)roundSelect.value=String(round.attempt);
  roundSelect.addEventListener('change',()=>{view.attempt=Number(roundSelect.value);view.qi=null;draw()});nav.append(roundSelect);
  const filters=node('div','mb8-filters');
  for(const [key,txt] of [['all',tr('全部','ALL')],['correct',tr('✓ 答对','✓ CORRECT')],['wrong',tr('× 答错','× WRONG')],['timeout',tr('— 超时','— TIMEOUT')]]){
    const b=button(txt,()=>{view.filter=key;view.qi=null;draw()});b.setAttribute('aria-pressed',String(view.filter===key));filters.append(b);
  }
  nav.append(filters);
  if(view.topic){const topic=button(catLabel(view.topic)+' ×',()=>{view.topic=null;view.qi=null;draw()},'mb8-topic-clear');topic.setAttribute('aria-label',tr('清除知识点筛选','Clear category filter'));nav.append(topic)}
  const inRound=round?stats.rows.filter(e=>e.attempt===round.attempt):[],filtered=inRound.filter(matchesEntry);
  const selected=filtered.find(e=>e.qi===view.qi)||filtered[0]||null;view.qi=selected?.qi??null;
  const map=node('div','mb8-map');map.setAttribute('aria-label',tr('答题记录','Question records'));
  for(const e of filtered){
    const text=String(e.qi+1).padStart(2,'0')+' '+symbol(e.result);
    const b=button(text,()=>selectEntry(e,true),'mb8-mapcell '+e.result);
    b.setAttribute('aria-current',String(e===selected));b.setAttribute('aria-label',tr('第 '+(e.qi+1)+' 题，','Question '+(e.qi+1)+', ')+statusLabel(e.result));map.append(b);
  }
  nav.append(map,node('div','mb8-legend',tr('✓ 答对　× 答错　— 超时','✓ CORRECT　× WRONG　— TIMEOUT')));
  if(filtered.length){
    const list=node('div','mb8-list');
    for(const e of filtered){const b=button('',()=>selectEntry(e,true),'mb8-list-row '+e.result);
      b.append(node('b','mb8-list-num',String(e.qi+1).padStart(2,'0')),node('span','mb8-list-text',langData(e).q),node('b','mb8-list-mark',symbol(e.result)));
      b.setAttribute('aria-current',String(e===selected));list.append(b)}
    nav.append(list);
  }else nav.append(node('p','mb8-note',tr('这局没有符合筛选的已答题目。','No answered questions match this filter in this round.')));
  wrap.append(nav,detail(selected,filtered,round));return wrap;
}
function detail(e,list,round){
  const box=panel(null,'mb8-detail');box.id='mb8Detail';
  if(!e){box.append(node('h3','mb8-panel-title',tr('答题详情','ANSWER DETAILS')),node('p','mb8-note',tr('请选择其他局数或筛选条件。未作答的题目不会显示。','Choose another round or filter. Questions you did not answer are not shown.')));return box}
  const text=langData(e),top=node('div','mb8-detail-head');
  top.append(node('span','mb8-dim',(round?roundLabel(round):'')+' · '+tr('题目 ','QUESTION ')+String(e.qi+1).padStart(2,'0')),node('span','mb8-topic',catLabel(e.c)),node('span','mb8-status '+e.result,symbol(e.result)+' '+statusLabel(e.result)));
  box.append(top,node('h3','mb8-question',text.q));
  const opts=node('div','mb8-options');
  text.o.forEach((v,i)=>{
    let cls='mb8-option',tag='';
    if(i===e.a){cls+=' right';tag=i===e.selected?tr('✓ 你的答案 · 正确','✓ YOUR CORRECT ANSWER'):tr('✓ 正确答案','✓ CORRECT ANSWER')}
    else if(i===e.selected){cls+=' wrong';tag=tr('× 你的选择','× YOUR ANSWER')}
    const row=node('div',cls);row.append(node('b','mb8-letter','ABC'[i]),node('span','mb8-opt-text',v));if(tag)row.append(node('span','mb8-answer-tag',tag));opts.append(row);
  });
  box.append(opts);
  if(e.result==='timeout')box.append(node('p','mb8-timeout-note',tr('本题超时，没有锁定提交的答案。','Time expired. No answer was locked.')));
  const why=node('section','mb8-explain');
  why.append(node('h4','',tr('为什么这是正确答案','WHY THIS IS CORRECT')),node('p','',text.e));
  box.append(why);
  const recap=approvedRecap(e);
  if(recap){const extra=node('section','mb8-recap');extra.append(node('h4','',tr('课堂知识点复盘','CLASSROOM RECAP')),node('p','',recap));box.append(extra)}
  // All non-approved explanations above are the exact original lesson-bank text.
  const index=list.findIndex(x=>x.qi===e.qi),foot=node('div','mb8-detail-actions');
  const prev=button(tr('◀ 上一题','◀ PREVIOUS'),()=>selectEntry(list[index-1],true));prev.disabled=index<=0;
  const next=button(tr('下一题 ▶','NEXT ▶'),()=>selectEntry(list[index+1],true),'mb8-primary');next.disabled=index===list.length-1;
  foot.append(prev,node('span','mb8-dim',(index+1)+' / '+list.length),next);box.append(foot);
  return box;
}
function report(stats){
  const box=panel(tr('知识分类表现','KNOWLEDGE BREAKDOWN'),'mb8-report');
  box.append(node('p','mb8-note',tr('统计只反映本场实际记录，不代表永久能力等级。点击类别可以回看本场原题。','These figures reflect this match only. Select a category to review its actual questions.')));
  const grid=node('div','mb8-report-grid'),groups=new Map();
  for(const e of stats.rows){if(!groups.has(e.c))groups.set(e.c,[]);groups.get(e.c).push(e)}
  for(const [c,rows] of groups){
    const correct=rows.filter(e=>e.result==='correct').length,w=rows.filter(e=>e.result==='wrong').length,tm=rows.filter(e=>e.result==='timeout').length;
    const pct=Math.round(correct/rows.length*100);
    const cell=node('section','mb8-report-cell'),title=node('div','mb8-report-title');title.append(node('h4','',catLabel(c)),node('b','',correct+'/'+rows.length+' · '+pct+'%'));
    const meter=node('div','mb8-meter');meter.setAttribute('role','img');meter.setAttribute('aria-label',pct+'%');
    for(let i=0;i<10;i++)meter.append(node('i',i<Math.round(pct/10)?'filled':''));
    const nums=node('p','mb8-note',tr('答对 '+correct+' · 答错 '+w+' · 超时 '+tm,'Correct '+correct+' · Wrong '+w+' · Timeout '+tm));
    const go=button(tr('查看相关原题 ▶','REVIEW ANSWERS ▶'),()=>{view.tab='review';view.topic=c;view.filter='all';view.attempt=rows[0].attempt;view.qi=rows[0].qi;draw()},'mb8-primary');
    cell.append(title,meter,nums,go);grid.append(cell);
  }
  if(!groups.size)grid.append(node('p','mb8-note',tr('本场没有可用的答题记录。','No answer records are available for this match.')));
  box.append(grid);return box;
}
function draw(){
  if(!dialog||!view||!available())return;
  const t=view.side;
  if(t&&(t==='teacher'?!state().spectator:!canOwn(state(),t))){close();return}
  view.lang=state().lang;
  const shell=node('div','mb8-shell');
  shell.append(header(t==='teacher'?tr('老师 · 全场复盘','TEACHER · MATCH REVIEW'):t?sideName(t)+' · '+tr('学习复盘','LEARNING REVIEW'):tr('逐题复盘','ANSWER REVIEW')));
  if(!t){shell.append(chooseView());dialog.replaceChildren(shell);return}
  if(t==='teacher'){drawTeacher(shell);dialog.replaceChildren(shell);return}
  const stats=totals(t);shell.classList.add('side-'+t);
  shell.append(statBar(t,stats),tabbar());
  if(!stats.exact)shell.append(node('p','mb8-record-warning',tr('部分记录未完整确认。本机仅显示已记录、已确认范围内的题目，不补造答案。','Some records are incomplete. Only locally recorded answers within the confirmed range are shown.')));
  shell.append(view.tab==='report'?report(stats):review(stats));
  dialog.replaceChildren(shell);
}
// Teacher reports are a separate, post-match, role-validated projection.
// Existing teacher ask/sync still works. Each player publishes only their own
// committed attempt records when a teacher is present. No new database access.
function sendTeacherReport(){
  const s=state(),m=s?.match,a=store;
  if(!s?.online||s.spectator||!sid(s.me)||s.phase!=='over'||!m?.done||m.id!==a?.id||
     !Object.values(s.peers||{}).some(p=>p.spec)||sendTimer||Date.now()-lastSend<1800)return;
  lastSend=Date.now();const me=s.me,rows=[...a.rounds.values()].filter(r=>r.final&&r.reports?.[me]);
  const send=i=>{
    sendTimer=null;const cur=state();if(!cur?.online||cur.spectator||cur.me!==me||cur.match?.id!==m.id||!cur.match.done||i>=rows.length)return;
    const r=rows[i],report=r.reports[me],packet={t:'learningReport',...Match.tag(),s:me,attempt:r.attempt,round:r.round,winner:r.winner,
      answered:report.answered,correct:report.correct,rows:[...r.entries[me].values()].sort((x,y)=>x.qi-y.qi)};
    // One round per packet, bounded size and paced sends. Excessively large
    // arbitrary questions are never sent as a new report packet.
    try{if(JSON.stringify(packet).length<=50000)netSend(packet)}catch(_){}
    if(i+1<rows.length)sendTimer=setTimeout(()=>send(i+1),180);
  };
  send(0);
}
function teacherRounds(){return available()&&state()?.spectator?[...store.rounds.values()].filter(r=>r.final).sort((a,b)=>a.attempt-b.attempt):[]}
function requestTeacherReport(){
  if(askTimer||askCount>=4||!available()||!state().spectator)return;
  if(totals('L').exact&&totals('R').exact)return;
  const mid=state().match.id;
  askTimer=setTimeout(()=>{
    askTimer=null;
    if(!available()||!state().spectator||state().match.id!==mid||totals('L').exact&&totals('R').exact)return;
    askCount++;try{netSend({t:'ask'})}catch(_){}
    requestTeacherReport();
  },askCount?2200:350);
}
const ownKeys=(x,keys)=>SecurityGuard.record(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const stringIn=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
function sameQuestion(a,b){
  return a&&b&&['id','c','a'].every(k=>a[k]===b[k])&&['zh','en'].every(l=>a[l].q===b[l].q&&a[l].e===b[l].e&&a[l].o.every((v,i)=>v===b[l].o[i]));
}
function validSource(e){
  const q=BANK.find(q=>q.id===e.id);
  if(q){
    if(e.c!==q.c||!['zh','en'].every(l=>e[l].q===q[l].q&&e[l].e===q[l].e))return false;
    const p=e.zh.o.map(v=>q.zh.o.indexOf(v));
    return p.every(i=>i>=0)&&new Set(p).size===3&&p[e.a]===q.a&&p.every((i,j)=>e.en.o[j]===q.en.o[i]);
  }
  const family=QTemplates.find(t=>e.id.startsWith('dyn-'+t.id+'-')&&e.c===t.c);
  if(!family)return false;
  let h=2166136261,str=e.zh.q+'|'+e.en.q;
  for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);
  return e.id==='dyn-'+family.id+'-'+(h>>>0).toString(36);
}
function validReviewRow(e,n){
  return ownKeys(e,['qi','id','c','a','result','selected','zh','en'])&&
    SecurityGuard.int(e.qi,0,n-1)&&stringIn(e.id,160)&&Object.hasOwn(CAT,e.c)&&SecurityGuard.int(e.a,0,2)&&
    ['correct','wrong','timeout'].includes(e.result)&&(e.result==='timeout'?e.selected===null:SecurityGuard.int(e.selected,0,2)&&(e.selected===e.a)===(e.result==='correct'))&&
    ['zh','en'].every(l=>ownKeys(e[l],['q','o','e'])&&stringIn(e[l].q,2048)&&stringIn(e[l].e,4096)&&Array.isArray(e[l].o)&&e[l].o.length===3&&[0,1,2].every(i=>stringIn(e[l].o[i],1024))&&new Set(e[l].o).size===3)&&validSource(e);
}
function receiveTeacherRound(p){
  const s=state(),m=s?.match;
  if(!s?.spectator||!s.online||s.phase!=='over'||!m?.done||p.mid!==m.id||p.ra!==m.attempt||p.mv!==Match.VERSION||
    !sid(p.s)||!SecurityGuard.int(p.attempt,1,m.attempt)||!SecurityGuard.int(p.round,1,3)||!SecurityGuard.winner(p.winner)||
    !SecurityGuard.int(p.answered,0,CONFIG.ROUNDS)||!SecurityGuard.int(p.correct,0,p.answered)||!Array.isArray(p.rows)||p.rows.length>p.answered||
    JSON.stringify(p).length>50050)return false;
  const now=Date.now(),rate=reportRates.get(p.s);
  if(rate&&now-rate.at<2000){if(rate.n>=16)return false;rate.n++;}else reportRates.set(p.s,{at:now,n:1});
  if(!Array.from(p.rows).every(e=>validReviewRow(e,p.answered))||new Set(p.rows.map(e=>e.qi)).size!==p.rows.length||
     p.rows.filter(e=>e.result==='correct').length>p.correct)return false;
  // The current/last attempt is directly verifiable against the accepted host
  // result and current deck. Earlier observed attempts are cross-checked below.
  const last=m.last;
  if(p.attempt===m.attempt&&(p.round!==last.round||p.winner!==last.winner||p.answered!==last.reports[p.s].answered||p.correct!==last.reports[p.s].correct||
      p.rows.some(e=>!sameQuestion(e,s.order[e.qi]))))return false;
  const a=ensure();if(!a)return false;
  let r=a.rounds.get(p.attempt);
  if(r?.final&&(r.round!==p.round||r.winner!==p.winner))return false;
  const prev=r?.reports?.[p.s];
  if(prev&&(prev.answered!==p.answered||prev.correct!==p.correct))return false;
  // A report cannot exceed the total for this role in the authoritative match.
  const others=[...a.rounds.values()].filter(x=>x.attempt!==p.attempt&&x.final&&x.reports?.[p.s]);
  if(others.reduce((n,x)=>n+x.reports[p.s].answered,0)+p.answered>m.total[p.s].answered||
     others.reduce((n,x)=>n+x.reports[p.s].correct,0)+p.correct>m.total[p.s].correct)return false;
  if(!r&&a.rounds.size>=MAX_ROUNDS)return false;
  if(!r){r={attempt:p.attempt,round:p.round,winner:p.winner,final:true,entries:{L:new Map(),R:new Map()},reports:{}};a.rounds.set(p.attempt,r)}
  if(!r.reports)r.reports={};
  // Do not overwrite anything already observed live with contradictory data.
  const own=r.entries[p.s],rival=r.entries[p.s==='L'?'R':'L'];
  for(const e of p.rows){
    const live=own.get(e.qi),peer=rival.get(e.qi);
    if(live&&(!sameQuestion(live,e)||live.selected!==e.selected||live.result!==e.result)||peer&&!sameQuestion(peer,e))return false;
  }
  const before=own.size;
  for(const e of p.rows)if(!own.has(e.qi))own.set(e.qi,JSON.parse(JSON.stringify(e)));
  const rows=[...own.values()].filter(e=>e.qi<p.answered).sort((x,y)=>x.qi-y.qi);
  const correct=rows.filter(e=>e.result==='correct').length;
  const exact=rows.length===p.answered&&rows.every((e,i)=>e.qi===i)&&correct===p.correct;
  r.final=true;r.round=p.round;r.winner=p.winner;r.reports[p.s]={answered:p.answered,correct:p.correct,exact};
  // Update only the teacher's already-open report; preserve reading position.
  if(dialog?.open&&view?.side==='teacher'&&(!prev||prev.exact!==exact||own.size!==before)){const y=dialog.scrollTop;draw();dialog.scrollTop=y}
  return true;
}
function teacherQuestions(r){
  const keys=[...new Set([...r.entries.L.keys(),...r.entries.R.keys()])].sort((a,b)=>a-b),rows=[];
  for(const qi of keys){
    const l=r.entries.L.get(qi)||null,rr=r.entries.R.get(qi)||null;
    // Rows that were never confirmed as answered are not exposed as questions.
    const L=r.reports.L&&qi<r.reports.L.answered?l:null,R=r.reports.R&&qi<r.reports.R.answered?rr:null;
    const q=L||R;if(!q)continue;
    const both=!!L&&!!R,disagree=both&&!sameQuestion(L,R);
    const mode=disagree?'missing':both?(L.result==='correct'&&R.result==='correct'?'both-correct':L.result!=='correct'&&R.result!=='correct'?'both-wrong':'mixed'):'missing';
    rows.push({q,qi,L,R,mode,attempt:r.attempt,round:r.round});
  }
  return rows;
}
const teacherLabel=k=>k==='both-correct'?tr('双方答对','BOTH CORRECT'):k==='both-wrong'?tr('双方未答对','NEITHER CORRECT'):k==='mixed'?tr('一对一错','ONE CORRECT'):tr('仅一方有记录','ONE RECORD');
function teacherStat(t){
  const a=totals(t),box=node('section','mb8-teacher-stat side-'+t);box.append(playerCard(t));
  const line=node('div','mb8-teacher-totals');
  for(const [v,label,cls] of [[a.correct,tr('答对','CORRECT'),'correct'],[a.wrong,tr('答错','WRONG'),'wrong'],[a.timeout,tr('超时','TIMEOUT'),'timeout']]){
    const cell=node('div',cls);cell.append(node('b','',String(v)),node('span','',label));line.append(cell);
  }
  box.append(line);if(!a.exact)box.append(node('p','mb8-note',tr('记录 '+a.total+' / '+a.confirmed,'Records '+a.total+' / '+a.confirmed)));
  return box;
}
function teacherFilters(r,all){
  const nav=panel(null,'mb8-nav'),select=node('select','mb8-round-select');select.setAttribute('aria-label',tr('选择比赛局数','Select round'));
  nav.append(node('h3','mb8-panel-title',tr('共同答题地图','SHARED QUESTION MAP')));
  for(const x of teacherRounds()){const o=node('option','',roundLabel(x));o.value=String(x.attempt);select.append(o)}
  if(r)select.value=String(r.attempt);
  select.addEventListener('change',()=>{view.attempt=Number(select.value);view.qi=null;draw()});
  nav.append(select);
  const filters=node('div','mb8-teacher-filters');
  for(const [key,txt] of [['all',tr('全部','ALL')],['both-correct',tr('双方答对','BOTH CORRECT')],['mixed',tr('一对一错','ONE CORRECT')],['both-wrong',tr('双方未答对','NEITHER CORRECT')],['missing',tr('仅一方有记录','ONE RECORD')]]){
    const b=button(txt,()=>{view.filter=key;view.qi=null;draw()});b.setAttribute('aria-pressed',String(view.filter===key));filters.append(b);
  }
  nav.append(filters);
  const list=all.filter(e=>view.filter==='all'||e.mode===view.filter),pick=list.find(e=>e.qi===view.qi)||list[0];
  view.qi=pick?.qi??null;
  const map=node('div','mb8-map');
  for(const e of list){const symbols=(e.L?symbol(e.L.result):'·')+(e.R?symbol(e.R.result):'·');const b=button('',()=>{view.qi=e.qi;draw();if(innerWidth<621)dialog.querySelector('#mb8Detail')?.scrollIntoView({block:'start'})},'mb8-mapcell mb8-teacher-cell '+e.mode);
    b.append(node('span','',String(e.qi+1).padStart(2,'0')),node('small','',symbols));
    b.setAttribute('aria-current',String(e===pick));b.setAttribute('aria-label',tr('第 '+(e.qi+1)+' 题：','Question '+(e.qi+1)+': ')+teacherLabel(e.mode));map.append(b)}
  nav.append(map,node('p','mb8-note',tr('每格左边为 P1，右边为 P2。· 表示没有可确认的记录。','Left mark is P1; right mark is P2. · means no confirmed record.')));
  return {nav,list,pick};
}
function teacherDetail(e,list,r){
  const box=panel(null,'mb8-detail');box.id='mb8Detail';
  if(!e){box.append(node('h3','mb8-panel-title',tr('暂无符合条件的题目','NO MATCHING QUESTIONS')),node('p','mb8-note',tr('选择其他局数或筛选条件。','Choose another round or filter.')));return box}
  const q=e.q,v=langData(q),head=node('div','mb8-detail-head');
  head.append(node('span','mb8-dim',roundLabel(r)+' · '+tr('题目 ','QUESTION ')+String(e.qi+1).padStart(2,'0')),node('span','mb8-topic',catLabel(q.c)),node('span','mb8-status '+e.mode,teacherLabel(e.mode)));
  box.append(head,node('h3','mb8-question',v.q));
  const playerResults=node('div','mb8-teacher-results');
  for(const t of SIDES){
    const a=e[t],card=node('div','mb8-teacher-answer side-'+t);
    card.append(node('b','',sideName(t)),node('span',a?.result||'mb8-dim',a?symbol(a.result)+' '+statusLabel(a.result):tr('无记录','NO RECORD')));
    card.append(node('p','',a&&a.selected!==null?'ABC'[a.selected]+' · '+langData(a).o[a.selected]:a?.result==='timeout'?tr('没有锁定答案','NO LOCKED ANSWER'):tr('未答或记录缺失','NOT ANSWERED / MISSING')));
    playerResults.append(card);
  }
  box.append(playerResults);
  const opts=node('div','mb8-options');
  v.o.forEach((o,i)=>{
    const row=node('div','mb8-option'+(i===q.a?' right':''));row.append(node('b','mb8-letter','ABC'[i]),node('span','mb8-opt-text',o));
    const tags=node('span','mb8-teacher-tags');
    if(i===q.a)tags.append(node('span','correct',tr('✓ 正确答案','✓ CORRECT')));
    for(const t of SIDES)if(e[t]&&e[t].selected===i)tags.append(node('span','side-'+t,sideName(t)+' '+(e[t].result==='correct'?'✓':'×')));
    if(tags.childNodes.length)row.append(tags);opts.append(row);
  });box.append(opts);
  const why=node('section','mb8-explain');why.append(node('h4','',tr('为什么这是正确答案','WHY THIS IS CORRECT')),node('p','',v.e));box.append(why);
  const recap=approvedRecap(q);if(recap){const extra=node('section','mb8-recap');extra.append(node('h4','',tr('课堂知识点复盘','CLASSROOM RECAP')),node('p','',recap));box.append(extra)}
  const idx=list.indexOf(e),foot=node('div','mb8-detail-actions');
  const prev=button(tr('◀ 上一题','◀ PREVIOUS'),()=>{view.qi=list[idx-1].qi;draw()});prev.disabled=idx<=0;
  const next=button(tr('下一题 ▶','NEXT ▶'),()=>{view.qi=list[idx+1].qi;draw()},'mb8-primary');next.disabled=idx===list.length-1;foot.append(prev,node('span','mb8-dim',(idx+1)+' / '+list.length),next);box.append(foot);
  return box;
}
function teacherSummary(){
  const box=panel(tr('整场共同答题汇总','MATCH QUESTION SUMMARY'),'mb8-report'),all=teacherRounds().flatMap(teacherQuestions);
  const groups=[['both-correct',tr('双方答对','BOTH CORRECT')],['mixed',tr('一对一错','ONE CORRECT')],['both-wrong',tr('双方未答对','NEITHER CORRECT')],['missing',tr('仅一方有记录','ONE RECORD')]],grid=node('div','mb8-report-grid');
  for(const [key,label] of groups){const rows=all.filter(e=>e.mode===key),card=node('section','mb8-report-cell');card.append(node('h4','',label),node('strong','mb8-teacher-big',String(rows.length)));
    const b=button(tr('查看题目 ▶','REVIEW QUESTIONS ▶'),()=>{view.tab='review';view.filter=key;view.attempt=rows[0].attempt;view.qi=rows[0].qi;draw()},'mb8-primary');b.disabled=!rows.length;card.append(b);grid.append(card)}
  box.append(grid,node('p','mb8-note',tr('统计仅包含有实际记录的题目；双方未答对包含答错与超时。','Counts cover questions with actual records only. Neither correct includes wrong answers and timeouts.')));return box;
}
function drawTeacher(shell){
  const all=teacherRounds(),r=all.find(x=>x.attempt===view.attempt)||all[0];if(r)view.attempt=r.attempt;
  const bar=node('div','mb8-teacher-bar');bar.append(teacherStat('L'),teacherStat('R'));shell.append(bar);
  const tabs=node('nav','mb8-tabs');for(const [key,txt] of [['review',tr('共同答题复盘','SHARED REVIEW')],['report',tr('整场汇总','MATCH SUMMARY')]]){let b=button(txt,()=>{view.tab=key;draw()});b.setAttribute('aria-pressed',String(view.tab===key));tabs.append(b)}shell.append(tabs);
  if(!totals('L').exact||!totals('R').exact)shell.append(node('p','mb8-record-warning',tr('正在汇总已确认记录。若有玩家离线或中途加入造成缺失，将保留无记录状态，不补造答案。','Collecting confirmed records. Missing records due to disconnection or late joining remain unknown.')));
  if(view.tab==='report'){shell.append(teacherSummary());return}
  const rows=r?teacherQuestions(r):[],{nav,list,pick}=teacherFilters(r,rows),wrap=node('div','mb8-review-grid');wrap.append(nav,teacherDetail(pick,list,r));shell.append(wrap);
}

function sync(){
  const g=game();if(!g)return;
  if(!g.Learning)g.Learning=Object.freeze({version:VERSION,audit});
  const ok=available();
  if(!ok&&dialog?.open)close();
  if(ok&&dialog?.open&&view&&view.lang!==state().lang)draw();
  if(ok&&state().spectator)requestTeacherReport();
  // The normal canvas result owns its own aligned REVIEW button. If its assets
  // fail to load, the existing original result UI still has a review entry.
  if(ok&&!fallback){
    const end=document.querySelector('#endBar');
    if(end){fallback=node('button','mb8-fallback');fallback.type='button';fallback.addEventListener('click',open);fallback.id='mb8FallbackReview';end.prepend(fallback)}
  }
  if(fallback){fallback.hidden=!ok;fallback.parentElement?.classList.toggle('mb8-has-review',ok);fallback.textContent=state()?.spectator?tr('课堂复盘','CLASS REVIEW'):tr('逐题复盘','REVIEW')}
}
function audit(){
  const s=state(),ok=available();
  // Diagnostic contains counts only, never pre-match answer keys, rival answers,
  // question text, invite codes or tokens.
  const info={version:VERSION,available:ok,open:!!dialog?.open,role:s?.spectator?'teacher':s?.online?sideName(s.me):'local',side:view?.side==='teacher'?'teacher':view?.side?sideName(view.side):null,practice:false};
  if(ok&&s.spectator){const a=totals('L'),b=totals('R');Object.assign(info,{teacherReport:true,complete:a.exact&&b.exact,recorded:{L:a.total,R:b.total},confirmed:{L:a.confirmed,R:b.confirmed},rounds:teacherRounds().length});}
  if(ok&&view?.side&&canOwn(s,view.side)){
    const a=totals(view.side);Object.assign(info,{recorded:a.total,correct:a.correct,wrong:a.wrong,timeout:a.timeout,confirmed:a.confirmed,complete:a.exact,rounds:roundsFor(view.side).length});
  }
  return info;
}
window.MoneyBattleLearning=Object.freeze({version:VERSION,begin,capture,captureRemote,commit,reset,available,open,sync,audit,sendTeacherReport,receiveTeacherRound});
})();
