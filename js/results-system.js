/* Money Battle V7.3 — result presentation, confirmed-answer counters, optional spectator metadata.
   No changes to combat damage, question timers, sprite engine, VFX or network decisions. */
(function(){
 'use strict';
 const VERSION='7.4.1',engine=window.MBResults,meta=window.MBResultsAssets;
 if(!engine||!meta)return;
 engine.configure(meta.glyphs);
 const sides=['L','R'],valid=t=>sides.includes(t),num=x=>Number.isInteger(x)&&x>=0;
 const statMap=new WeakMap();
 let active=null,round=null,load=null,assets=null,poseLoad=null,poseReadyKey='',failed=null,epoch=0,raf=0,started=0,lastDraw=0,shownKey='',lastAudit=null,renderFault=null;
 let ui=null,observer=null,drawFrames=0;
 // The review dialog has a fully opaque backdrop. Nothing below it is visible.
 const reviewCovered=()=>document.getElementById('mb8Review')?.open===true;
 const getGame=()=>window.__game;
 function entry(t){
  const team=getGame()?.S?.teams?.[t];if(!team)return null;
  if(!statMap.has(team))statMap.set(team,{through:0,correct:0,current:0,max:0,exact:true});
  return statMap.get(team);
 }
 function accept(t,result){
  const team=getGame()?.S?.teams?.[t],q=entry(t);if(!q||!num(team?.answered)||!['correct','wrong','timeout'].includes(result))return;
  const n=team.answered;if(n<=q.through)return;
  if(n!==q.through+1){q.exact=false;q.current=0;}
  if(result==='correct'){q.correct++;q.current++;q.max=Math.max(q.max,q.current);}else q.current=0;
  q.through=n;
 }
 function snapshot(t){
  const team=getGame()?.S?.teams?.[t],q=entry(t);
  if(!q?.exact||q.through!==team?.answered)return null;
  return {through:q.through,correct:q.correct,current:q.current,max:q.max};
 }
 function importStats(t,s,answered){
  if(!valid(t)||!s||!num(answered)||!num(s.through)||s.through!==answered||!num(s.correct)||!num(s.current)||!num(s.max)||s.correct>answered||s.max>s.correct||s.current>s.max)return;
  const q=entry(t);if(!q||q.through>answered)return;
  Object.assign(q,s,{exact:true});
 }
 function report(t){
  const S=getGame()?.S;if(!S)return {answered:0,correct:null,combo:null};
  const team=S.teams[t],q=entry(t),n=Math.max(0,Number(team.answered)||0);
  // For players, the existing game tracks wrong answers and timeouts; spectators joining late
  // require a complete optional snapshot. Unknown history is displayed as "--", never invented.
  if(q&&q.exact&&q.through===n)return {answered:n,correct:q.correct,combo:q.max};
  if(!S.spectator&&num(S.stats?.[t]?.bad)&&S.stats[t].bad<=n)return {answered:n,correct:n-S.stats[t].bad,combo:null};
  return {answered:n,correct:null,combo:null};
 }
 function isPerfect(w,S=getGame()?.S){
  if(!S||!valid(w)||S.hp[w]!==getGame()?.CONFIG?.HP)return false;
  const r=report(w);return r.answered>0&&r.correct===r.answered;
 }
 function kind(S=getGame()?.S){
  if(!S?.winner)return 'draw';
  if(S.online&&!S.spectator&&S.winner!==S.me)return 'lose';
  return Match.doublePerfect()?'perfect':'win';
 }
 function data(){
  const g=getGame(),S=g?.S;if(!S)return null;
  const left=g.CHARS[S.chars.L]?.id,right=g.CHARS[S.chars.R]?.id;if(!left||!right)return null;
  const match=S.match,w=S.winner==='L'?0:S.winner==='R'?1:-1,k=kind(S),neutral=!S.online||S.spectator;
  const reports=match?.done?sides.map(t=>({answered:match.total[t].answered,correct:match.total[t].correct,combo:match.total[t].max})):sides.map(report);
  const titles={win:neutral?'P'+(w+1)+' WINS!':'YOU WIN!',lose:'YOU LOSE!',draw:'DRAW!',perfect:'DOUBLE PERFECT!'},zh={win:'整场胜利',lose:'失利',draw:'双方同分',perfect:'双重满分'},en={win:'MATCH WINNER',lose:'DEFEAT',draw:'TIE GAME',perfect:'2 PERFECT ROUNDS'};
  const arena=match?.arena||window.MoneyBattleArena?.pickFor?.(S.order,[left,right])||g.Arena?.audit?.().scene||'money-street';
  return {id:k,palette:k,title:titles[k],zh:zh[k],en:en[k],arena,left,right,winner:w,hp:sides.map(t=>S.hp[t]),
    score:sides.map(t=>match?.wins[t]||0),correct:reports.map(r=>r.correct),answers:reports.map(r=>r.answered),combo:reports.map(r=>r.combo),
    streak:g.Progress.get().streak,streakBefore:sides.map(t=>match?.streakBefore?.[t]??null),streakAfter:sides.map(t=>match?.streakAfter?.[t]??null),local:S.online&&!S.spectator?(S.me==='L'?0:1):null,spectator:!!S.spectator,review:!!window.MoneyBattleLearning?.available?.()};
 }
 function image(path){
  return new Promise((resolve,reject)=>{const im=new Image();im.decoding='async';
   im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing result asset: '+path));im.src=new URL(path,document.baseURI).href});
 }
 function roleFor(c){
  const r=meta.roles[c?.id];if(!r)return null;
  // Do not use stale crop metadata if changed sprite files/config have been uploaded.
  for(const pose of ['win','ko','whiff']){
   const a=c.sprite?.actions?.[pose],m=r.actions[pose];
   if(!a||a.file!==m.file||a.frames!==m.frames||(a.from||0)!==(m.from||0)||(a.count||a.frames)!==(m.count||m.frames))return null;
  }
  return {...r,zh:c.zh,en:c.en,geometry:Object.fromEntries(['win','ko','whiff'].map(p=>[p,typeof Sprite!=='undefined'?Sprite.geometry?.(c,c.sprite.actions[p]):null]))};
 }
 function prepare(){
  const g=getGame(),S=g?.S,d=data();
  if(!d||!S)return;
  const token=epoch,left=g.CHARS[S.chars.L],right=g.CHARS[S.chars.R],roles={};
  for(const c of [left,right]){const r=roleFor(c);if(!r){failed='Sprite configuration changed: '+c?.id;return;}roles[c.id]=r;}
  const list=[['arena/'+d.arena,'arenas/'+d.arena+'/stage.webp']];
  for(const id of Object.keys(roles))list.push([id+'/portrait.png','characters/'+id+'/portrait.png']);
  const unique=[...new Map(list).entries()],images={};
  // Only the chosen two characters and the current arena. Load serially, yield between decodes.
  load=(async()=>{for(const [key,path] of unique){if(token!==epoch)return;images[key]=await image(path);if(token!==epoch)return;await new Promise(r=>setTimeout(r,16));}
   if(token!==epoch)return;assets={roles,images,arena:d.arena};failed=null;if(S.phase==='over'&&S.resultReady)sync();
  })().catch(e=>{if(token===epoch){failed=e.message;console.warn('[Money Battle Results]',failed);}});
 }
 function poseFiles(d){
  return [d.left,d.right].map((id,i)=>{const pose=d.winner<0?'whiff':d.winner===i?'win':d.hp[i]===0?'ko':'whiff';const f=assets.roles[id].actions[pose].file;
   return [id+'/'+f,'characters/'+id+'/'+f];});
 }
 function ensurePoses(d){
  if(!assets||!d)return false;
  const list=[...new Map(poseFiles(d)).entries()],key=list.map(([k])=>k).join('|');
  if(poseReadyKey===key)return true;
  if(poseLoad?.key===key)return false;
  const token=epoch,pack=assets,request={key};
  poseLoad=request;
  // Only decode the two strips actually used by this outcome. All are original battle assets.
  // This avoids retaining six extra decoded sprite sheets on lower-memory iPhones.
  (async()=>{const loaded={};for(const [k,path] of list){if(token!==epoch||poseLoad!==request)return;loaded[k]=pack.images[k]||await image(path);await new Promise(r=>setTimeout(r,16));}
   if(token!==epoch||poseLoad!==request)return;
   for(const k of Object.keys(pack.images))if(!k.startsWith('arena/')&&!k.endsWith('/portrait.png')&&!loaded[k])delete pack.images[k];
   Object.assign(pack.images,loaded);poseReadyKey=key;poseLoad=null;sync();
  })().catch(e=>{if(token===epoch&&poseLoad===request){poseLoad=null;failed=e.message;console.warn('[Money Battle Results]',failed);}});
  return false;
 }
 function mount(){
  const fight=document.querySelector('#scr-fight');if(!fight)return false;
  if(ui)return true;
  let root=document.createElement('section');root.id='mb73Results';root.hidden=true;root.setAttribute('aria-label','Match results');
  root.innerHTML='<div id="mb73Surface"><div id="mb73Board"><canvas id="mb73Canvas" aria-hidden="true"></canvas><div id="mb73Top"><button type="button" id="mb73Lang" data-act="lang" aria-label="Change language">EN</button><button type="button" id="mb73Audio" aria-label="Audio settings">♫</button></div><button type="button" class="mb73-hit" id="mb8ResultReview" hidden>REVIEW</button><button type="button" class="mb73-hit" id="mb73Rematch" data-act="rematch" hidden>REMATCH</button><button type="button" class="mb73-hit" id="mb73Menu" data-act="menu" hidden>MAIN MENU</button><div id="mb73Unlock" role="status" hidden><span></span><button type="button" aria-label="Dismiss">×</button></div><div id="mb73Summary" class="mb73-sr" role="status" aria-live="polite"></div></div></div>';
  fight.appendChild(root);
  const find=s=>root.querySelector(s),canvas=find('#mb73Canvas'),ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx){root.remove();return false;}
  ui={fight,root,surface:find('#mb73Surface'),board:find('#mb73Board'),canvas,ctx,review:find('#mb8ResultReview'),rematch:find('#mb73Rematch'),menu:find('#mb73Menu'),lang:find('#mb73Lang'),audio:find('#mb73Audio'),top:find('#mb73Top'),unlock:find('#mb73Unlock'),summary:find('#mb73Summary'),dismissed:false,W:0,H:0,scale:1};
  mountStats();
  ui.review.addEventListener('click',()=>window.MoneyBattleLearning?.open());
  ui.audio.addEventListener('click',()=>{const b=document.querySelector('#mbAudioFight');if(b)b.click();});
  ui.unlock.querySelector('button').addEventListener('click',()=>{ui.dismissed=true;ui.unlock.hidden=true});
  if(typeof ResizeObserver==='function'){observer=new ResizeObserver(()=>{if(active)paint(true)});observer.observe(ui.surface);}
  return true;
 }
 // V7.4.1 stats typography is drawn at real CSS pixel sizes, not squeezed into the
 // low-resolution scene canvas. Existing pixel stage/title animation remains intact.
 function mountStats(){
  const el=document.createElement('section');el.id='mb741Stats';el.hidden=true;
  el.setAttribute('aria-label','Match statistics');
  el.innerHTML='<h2 class="mb741-title"></h2><div class="mb741-players"></div><div class="mb741-metrics"></div><div class="mb741-streak"><div class="mb741-streak-label"></div><div class="mb741-streak-values"><span></span><span></span></div></div>';
  ui.board.append(el);
  const players=el.querySelector('.mb741-players'),metrics=el.querySelector('.mb741-metrics');
  const cards=sides.map((side,i)=>{const node=document.createElement('div');node.className='mb741-player side-'+side;node.innerHTML='<img alt=""><div><b>P'+(i+1)+'</b><span></span></div>';players.append(node);return {node,im:node.querySelector('img'),name:node.querySelector('span')};});
  const rows=Array.from({length:5},()=>{const row=document.createElement('div');row.className='mb741-metric';row.innerHTML='<strong class="side-L"></strong><span></span><strong class="side-R"></strong>';metrics.append(row);return [...row.children];});
  ui.stats={el,cards,rows,title:el.querySelector('.mb741-title'),streakLabel:el.querySelector('.mb741-streak-label'),streak:[...el.querySelector('.mb741-streak-values').children],lastSize:'',contentKey:''};
 }
 const setText=(el,value)=>{const v=String(value);if(el.textContent!==v)el.textContent=v;};
 function paintStats(d,t,lang,audit){
  const st=ui.stats,b=audit.statsBox;if(!st||!b||audit.statsAlpha<=0){if(st)st.el.hidden=true;return;}
  const el=st.el,k=ui.scale;
  // Round all geometry to whole CSS pixels, including the initial slide-in.
  const pad=Math.max(3,Math.round(k*4)),x=Math.round(b.x*k)+pad,y=Math.round(b.y*k)+pad;
  const w=Math.max(1,Math.round((b.x+b.w)*k)-x-pad),h=Math.max(1,Math.round((b.y+b.h)*k)-y-pad);
  const key=[x,y,w,h,lang].join('|');if(key!==st.lastSize){
   Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});st.lastSize=key;
   // Fusion Pixel is a real 12px grid: use integer multiples; the smaller rows always retain 12px.
   // Latin digits use a separate pixel face at 8px increments, never transform/scale text.
   const tight=h<215,mini=h<175,gap=h<250?2:Math.min(6,Math.floor(h*.012));
   const titleH=Math.max(17,Math.min(36,Math.floor(h*.095))),cardH=Math.max(30,Math.min(74,Math.floor(h*.19))),streakH=Math.max(28,Math.min(56,Math.floor(h*.15)));
   const rowH=Math.floor((h-titleH-cardH-streakH-3*gap-4*gap)/5);
   const label=rowH>=30&&w>=350?24:12;
   const num=rowH>=42&&w>=400?32:rowH>=28&&w>=330?24:rowH>=16?16:12;
   const name=cardH>=69&&w>=500?24:12, face=Math.min(Math.max(24,Math.floor(cardH-6)),Math.floor(w*.19),62);
   for(const [k,v] of Object.entries({'--mb741-gap':gap,'--mb741-title-h':titleH,'--mb741-card-h':cardH,'--mb741-streak-h':streakH,'--mb741-label':label,'--mb741-value':num,'--mb741-name':name,'--mb741-face':face,'--mb741-small':mini?12:tight?12:rowH>=32?24:12}))el.style.setProperty(k,v+'px');
   el.dataset.compact=mini?'mini':tight?'tight':'normal';
  }
  el.hidden=false;el.style.opacity=String(audit.statsAlpha);
  el.style.setProperty('--mb741-edge',engine.P[d.palette]?.edge||'#f7b447');el.style.setProperty('--mb741-back',engine.P[d.palette]?.back||'#2a1d22');el.style.setProperty('--mb741-light',engine.P[d.palette]?.light||'#fff8c5');
  setText(st.title,lang==='zh'?'答题统计':'MATCH STATS');
  setText(st.streakLabel,lang==='zh'?'双方连胜':'WIN STREAK');
  const ids=[d.left,d.right];
  st.cards.forEach((card,i)=>{
   const id=ids[i],name=assets.roles[id][lang].name.toUpperCase(),src=assets.images[id+'/portrait.png']?.src;
   if(src&&card.im.src!==src)card.im.src=src;
   setText(card.name,name);card.im.alt=name;card.node.dataset.winner=d.winner===i?'1':'0';
  });
  const labels=lang==='zh'?['局数','答对','正确率','最高连击','剩余 HP']:['ROUNDS','CORRECT','ACCURACY','MAX COMBO','FINAL HP'];
  const vals=d.correct.map((n,i)=>[d.score?.[i]??0,n,n===null||!d.answers[i]?null:Math.round(n/d.answers[i]*100),d.combo[i],d.hp[i]]);
  const ease=q=>1-Math.pow(1-Math.max(0,Math.min(1,q)),3);
  st.rows.forEach((row,j)=>{
   const ratio=j===0?1:ease((t-2.18-j*.12)/.55);
   setText(row[1],labels[j]);
   for(let i=0;i<2;i++){const n=vals[i][j]===null?null:Math.round(vals[i][j]*ratio),v=n===null?'--':j===1?n+'/'+d.answers[i]:j===2?n+'%':String(n);
    setText(row[i*2],v);row[i*2].dataset.long=v.length>=6?'1':'0';}
  });
  st.streak.forEach((e,i)=>{const before=d.streakBefore?.[i],after=t>2.9?d.streakAfter?.[i]:before;setText(e,'P'+(i+1)+' '+(before??'--')+' > '+(after??'--'));});
 }
 function dimensions(){
  const w=ui.surface.clientWidth,h=ui.surface.clientHeight;if(w<100||h<100)return null;
  // Integer scaling on normal devices. On very short landscape safe-area viewports,
  // keep a minimum logical height so the comparison rows still fit.
  let k=Math.max(1,Math.floor(Math.min(w/160,h/180))),portrait=h>w*1.14;
  if(portrait)k=Math.max(1,Math.floor(w/160));else k=Math.max(1,Math.min(3,k));
  k=Math.min(k,Math.max(1,Math.ceil(Math.max(w,h)/576)));
  // 390px phone => 2x source pixel grid. Desktop => 2x/3x.
  if(portrait&&w>=300&&w<520)k=2;
  if(!portrait&&w>=800&&w<1600&&h>=350)k=2;
  if(!portrait&&h>=350&&h<=520)k=2;
  const W=Math.max(150,Math.floor(w/k)),H=Math.max(portrait?265:180,Math.floor(h/k));
  const scale=Math.min(w/W,h/H);
  if(W!==ui.W||H!==ui.H||Math.abs(ui.scale-scale)>.01){ui.W=W;ui.H=H;ui.scale=scale;ui.canvas.width=W;ui.canvas.height=H;ui.board.style.width=Math.floor(W*scale)+'px';ui.board.style.height=Math.floor(H*scale)+'px';}
  return {W,H,scale};
 }
 function place(el,b,k){el.style.left=b.x*k+'px';el.style.top=b.y*k+'px';el.style.width=b.w*k+'px';el.style.height=b.h*k+'px';}
 function resetView(){
  cancelAnimationFrame(raf);raf=0;active=null;started=0;shownKey='';lastDraw=0;
  if(ui){ui.root.hidden=true;ui.fight.removeAttribute('data-mb73-result');ui.review.hidden=true;ui.rematch.hidden=true;ui.menu.hidden=true;ui.unlock.hidden=true;ui.dismissed=false;if(ui.stats){ui.stats.el.hidden=true;ui.stats.lastSize='';}}
 }
 function discardRound(){
  resetView();round=null;load=null;assets=null;poseLoad=null;poseReadyKey='';failed=null;epoch++;lastAudit=null;renderFault=null;
  if(ui){ui.canvas.width=ui.canvas.height=1;ui.W=ui.H=0;}
 }
 function paint(force=false){
  if(!active||!ui||ui.root.hidden||document.hidden||reviewCovered())return false;
  const g=getGame(),S=g?.S;if(!S||S.phase!=='over'||!S.resultReady||S.screen!=='fight'){resetView();return false;}
  const d=data();if(!d||!assets)return false;
  const size=dimensions();if(!size)return false;
  const {W,H,scale}=size;
  const elapsed=Math.min(7,(performance.now()-started)/1000);
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const t=reduced?6.9:Math.min(6.95,elapsed);
  try{
   lastAudit=engine.render(ui.ctx,W,H,d,t,S.lang,assets,{domStats:true});drawFrames++;
   paintStats(d,t,S.lang,lastAudit);
   if(ui.fight.dataset.mb73Result!=='1')ui.fight.dataset.mb73Result='1';const langLabel=S.lang==='zh'?'EN':'中';if(ui.lang.textContent!==langLabel)ui.lang.textContent=langLabel;
   ui.audio.setAttribute('aria-label',S.lang==='zh'?'音频设置':'Audio settings');
   const slots=engine.footerSlots?engine.footerSlots(lastAudit.layout.footer,d):null,buttons=t>=3.05;
   // Defensive fallback if a browser still has the previous renderer cached.
   const footer=lastAudit.layout.footer,firstW=Math.floor((footer.w-5)*.59);
   if(slots?.review)place(ui.review,slots.review,scale);
   place(ui.rematch,slots?.rematch||{x:footer.x,y:footer.y,w:firstW,h:footer.h},scale);
   place(ui.menu,slots?.menu||(d.spectator?footer:{x:footer.x+firstW+5,y:footer.y,w:footer.w-firstW-5,h:footer.h}),scale);
   ui.review.hidden=!buttons||!slots?.review;ui.review.textContent=S.lang==='zh'?(d.spectator?'课堂复盘':'逐题复盘'):(d.spectator?'Class review':'Answer review');
   ui.rematch.hidden=!buttons||d.spectator;ui.menu.hidden=!buttons;
   ui.rematch.textContent=S.lang==='zh'?'再战一局':'Rematch';ui.menu.textContent=S.lang==='zh'?'返回首页':'Main menu';
   if(buttons&&!ui.dismissed&&S.unlockedNow?.length){
    const names=S.unlockedNow.map(c=>c[S.lang].name).join(' / ');
    ui.unlock.querySelector('span').textContent=S.lang==='zh'?'隐藏角色已解锁：'+names:'CHARACTER UNLOCKED: '+names;ui.unlock.hidden=false;
   }
   const summary=d.title+' — '+sides.map((side,i)=>'P'+(i+1)+' '+(S.online?S.names[side]+' ':'')+g.CHARS[S.chars[side]][S.lang].name+', '+d.hp[i]+' HP, '+(d.correct[i]??'--')+'/'+d.answers[i]+', Combo '+(d.combo[i]??'--')).join(' | ');
   if(ui.summary.textContent!==summary&&buttons)ui.summary.textContent=summary;
   return elapsed<7&&!reduced;
  }catch(e){renderFault=String(e?.message||e);console.warn('[Money Battle Results]',renderFault);resetView();return false;}
 }
 function loop(now){
  raf=0;if(!active||document.hidden||reviewCovered())return;
  if(now-lastDraw<31){raf=requestAnimationFrame(loop);return;}
  lastDraw=now;if(paint())raf=requestAnimationFrame(loop);
 }
 function show(key){
  if(!mount()||!assets||failed||renderFault)return;
  const changed=!active||shownKey!==key;
  if(changed){resetView();active=true;shownKey=key;started=performance.now();ui.root.hidden=false;ui.dismissed=false;}
  if(paint(true)&&!raf)raf=requestAnimationFrame(loop);
 }
 function sync(){
  try{
   const g=getGame(),S=g?.S;if(!S)return;
   if(!g.Results)g.Results=api;
   if(S.screen!=='fight'||S.phase==='idle'){if(round||active)discardRound();return;}
   if(round!==S.teams){
    discardRound();round=S.teams;
   }
   // Warm only the cached arena/portraits during intro. Never decode new result strips during KO.
   // Late spectators wait until the original resultReady gate.
   if(!load&&!failed&&(S.intro||S.phase==='over'&&S.resultReady))prepare();
   if(S.phase==='over'&&S.resultReady&&S.match?.done&&assets){
    const d=data(),key=(S.winner||'draw')+'|'+d?.id,posesReady=!failed&&ensurePoses(d);
    if(S.resultReady&&posesReady&&d&&assets.images['arena/'+d.arena])show(key);
    else if(active)resetView();
   }else if(active)resetView();
  }catch(e){renderFault=String(e?.message||e);resetView();}
 }
 function audit(){
  const d=data();return {version:VERSION,active:!!active,kind:d?.id||null,winner:getGame()?.S?.winner??null,
   ready:!!assets&&!!poseReadyKey,pending:(!assets&&!!load||!!poseLoad)&&!failed,fallback:!!failed||!!renderFault,fault:failed||renderFault,
   data:d?{title:d.title,score:d.score,hp:d.hp,correct:d.correct,answered:d.answers,maxCombo:d.combo,streak:d.streak,streakBefore:d.streakBefore,streakAfter:d.streakAfter,arena:d.arena,spectator:d.spectator}:null,
   drawFrames,reviewCovered:reviewCovered(),drawing:!!raf,dimensions:ui?{logicalWidth:ui.W,logicalHeight:ui.H,scale:ui.scale}:null,statsTypography:ui?.stats&&!ui.stats.el.hidden?{mode:'native-pixel-font',width:ui.stats.el.clientWidth,height:ui.stats.el.clientHeight,compact:ui.stats.el.dataset.compact}:null,render:lastAudit};
 }
 const api=Object.freeze({version:VERSION,accept,snapshot,importStats,kind,isPerfect,sync,audit});
 window.MoneyBattleResults=api;
 addEventListener('resize',()=>{if(active)paint(true)},{passive:true});
 // Close doesn't bubble, so listen in capture. Restore the correct elapsed frame,
 // including a completed celebration, rather than restarting or extending it.
 document.addEventListener('close',e=>{if(e.target?.id==='mb8Review'&&active&&!document.hidden&&!reviewCovered()){
  if(paint(true)&&!raf)raf=requestAnimationFrame(loop);
 }},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(active){if(paint(true)&&!raf)raf=requestAnimationFrame(loop);}});
 let n=0;const timer=setInterval(()=>{const g=getGame();if(g){g.Results=api;clearInterval(timer);sync();}else if(++n>100)clearInterval(timer);},80);
})();
