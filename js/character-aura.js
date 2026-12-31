/* Money Battle V8.9.0 – cosmetic, event-driven Combo Aura.
 * Never writes S, HP, team counters, network messages, Sprite, or combat timers.
 * 5 / 7 existing verified streak; draw only after real contact (teacher snapshot
 * imports are an explicit restore). One strip per active side, no animation loop.
 */
(function(){
 'use strict';
 const VERSION='8.9.0', PERIOD=Object.freeze({
  'ah-chye':850,'penny':920,'boss-lim':1060,'budget-queen':1100,'scam-buster':760,'startup-kid':820,
  'rich-auntie':980,'boxing-kangaroo':840,'greedy-bear':1150,'mr-worker':1080,'money-god':1250,'mr-million':720
 });
 const SIDES=['L','R'],slots={L:make(),R:make()},images=new Map();
 function make(){return {team:null,role:null,desired:0,breakAt:0,node:null,actor:null,rendered:0};}
 let closed=false,selected='',root=null,fault=null,activations=0,upgrades=0,clears=0,contacts=0,restores=0,maxActive=0;
 const safe=(fn,alt)=>{try{return fn()}catch(e){fault=String(e?.message||e);return alt}};
 const tier=n=>n>=7?7:n>=5?5:0;
 const count=t=>window.MoneyBattleHUD?.count(t)||0;
 const game=()=>typeof S==='undefined'?null:S;
 const character=(s,t)=>typeof CHARS==='undefined'?null:CHARS[s.chars[t]]?.id;
 const valid=t=>SIDES.includes(t);
 const known=id=>Object.prototype.hasOwnProperty.call(PERIOD,id);
 const key=(id,n)=>id+'-'+n;
 const url=(id,n)=>new URL('effects/aura/'+key(id,n)+'.png?v='+VERSION,document.baseURI).href;
 function nodeRoot(){return root?.isConnected?root:(root=document.getElementById('stage'))}
 function remove(t){
  const p=slots[t];
  if(p.node){p.node.remove();clears++;}
  p.actor?.classList.remove('mb89-aura-active');p.node=null;p.actor=null;p.rendered=0;
 }
 function clearNodes(){for(const t of SIDES){slots[t].desired=0;remove(t)}nodeRoot()?.classList.remove('mb89-close')}
 function clear(){return safe(()=>{closed=false;clearNodes()})}
 function finishRound(){return safe(()=>{closed=true;clearNodes()})}
 function resetSlot(t,team,role){remove(t);slots[t]=make();slots[t].team=team;slots[t].role=role;}
 function warm(id,n){
  const k=key(id,n);if(images.has(k))return;
  const img=new Image(),rec={state:'loading',img,url:url(id,n)};images.set(k,rec);
  img.onload=()=>{if(images.get(k)!==rec)return;rec.state='ready';safe(sync)};
  img.onerror=()=>{if(images.get(k)!==rec)return;rec.state='failed';safe(sync)};
  img.src=rec.url;
 }
 function prepare(ids){
  const sig=[...new Set(ids.filter(known))].sort().join('|');if(sig===selected)return;
  selected=sig;const desired=new Set(sig?sig.split('|').flatMap(id=>[key(id,5),key(id,7)]):[]);
  for(const [k,v] of images){if(!desired.has(k)){v.img.onload=v.img.onerror=null;images.delete(k);}}
  if(sig)for(const id of sig.split('|')){warm(id,5);warm(id,7);}
 }
 function renderSide(t){
  const p=slots[t],n=p.desired,rec=images.get(key(p.role,n));
  if(!n||!rec||rec.state!=='ready'){if(p.node)remove(t);return;}
  const f=document.getElementById('f-'+t),art=f?.querySelector('.sprw[data-role]');
  if(!f||!art||art.dataset.role!==p.role){remove(t);return;}
  if(p.node?.parentElement!==f){remove(t);const el=document.createElement('div');el.className='mb89-aura';el.setAttribute('aria-hidden','true');
   const strip=document.createElement('i');strip.className='mb89-aura-strip';el.appendChild(strip);
   el.dataset.role=p.role;el.style.setProperty('--mb89-aura-period',PERIOD[p.role]+'ms');
   f.insertBefore(el,art);f.classList.add('mb89-aura-active');p.node=el;p.actor=f;activations++;
  }
  if(p.rendered!==n){if(p.rendered===5&&n===7)upgrades++;p.node.dataset.tier=String(n);p.node.style.setProperty('--mb89-aura-image','url("'+rec.url+'")');p.rendered=n;}
  maxActive=Math.max(maxActive,SIDES.filter(t=>!!slots[t].node).length);
 }
 // Trigger only on the original fighter's pose change, not on a frame timer.
 function pose(){return safe(()=>{const st=nodeRoot();if(!st)return;
  if(!slots.L.node&&!slots.R.node){if(st.classList.contains('mb89-close'))st.classList.remove('mb89-close');return;}
  const close=SIDES.some(t=>['dash','jab','kick','special','hurt','launch'].includes(document.getElementById('f-'+t)?.dataset.pose));
  st.classList.toggle('mb89-close',close);
 })}
 function update(){
  const s=game();if(!s)return null;const st=nodeRoot();
  const preparing=s.screen==='select'&&s.starting, fight=s.screen==='fight';
  if(!preparing&&!fight){clearNodes();prepare([]);return null;}
  if(preparing||fight)prepare(SIDES.map(t=>character(s,t)));
  if(!fight){clearNodes();return null;}
  let newRound=false;for(const t of SIDES){const role=character(s,t),team=s.teams[t];if(slots[t].team!==team||slots[t].role!==role){resetSlot(t,team,role);newRound=true;}}
  if(newRound)closed=false;
  if(st){const paused=s.paused||document.hidden?'1':'0';if(st.dataset.mb89Paused!==paused)st.dataset.mb89Paused=paused;}
  if(s.intro||s.phase==='idle'||closed||s.roundIntermission||s.resultReady){clearNodes();return null;}
  // A KO is accepted before the original cinematic has finished; keep the
  // winner's existing Aura until the real KO cue. Do not create more after it.
  if(s.phase==='over'){
   const w=s.winner||s.koWinner;
   if(!valid(w)||s.hp[otherSide(w)]!==0){clearNodes();return null;}
   for(const t of SIDES)if(t!==w){slots[t].desired=0;remove(t)}
  }
  for(const t of SIDES){const p=slots[t],n=count(t),answered=s.teams[t]?.answered||0,b=answered-n;
   if(b>p.breakAt){p.breakAt=b;p.desired=0;remove(t);}
   if(tier(n)<p.desired){p.desired=tier(n);if(!p.desired)remove(t);}
  }
  return s;
 }
 const otherSide=t=>t==='L'?'R':'L';
 function sync(){return safe(()=>{const s=update();if(!s)return;for(const t of SIDES)if(slots[t].desired)renderSide(t);pose()})}
 function contact(t,streak,answer){return safe(()=>{
  if(!valid(t))return;const s=update();if(!s||s.phase==='over'&&(s.winner||s.koWinner)!==t)return;
  const p=slots[t],n=count(t),answered=s.teams[t]?.answered||0;
  // Old queued contact cannot resurrect a streak after wrong/timeout/round reset.
  if(!Number.isInteger(answer)||answer<=answered-n||answer>answered||!Number.isInteger(streak))return;
  const v=Math.min(tier(streak),tier(n));if(v){p.desired=Math.max(p.desired,v);contacts++;renderSide(t);pose();}
 })}
 function restore(t){return safe(()=>{const s=update();if(!s||!s.spectator||!valid(t)||s.phase!=='playing'||s.intro)return;
  slots[t].desired=tier(count(t));restores++;if(slots[t].desired)renderSide(t);else remove(t);pose();
 })}
 function audit(){return safe(()=>({version:VERSION,screen:game()?.screen,closed,
  L:{role:slots.L.role,streak:count('L'),desired:slots.L.desired,tier:slots.L.rendered,active:!!slots.L.node},
  R:{role:slots.R.role,streak:count('R'),desired:slots.R.desired,tier:slots.R.rendered,active:!!slots.R.node},
  activeLayers:SIDES.filter(t=>slots[t].node?.isConnected).length,maxActive,
  cachedAssets:images.size,assets:[...images].map(([key,v])=>({key,state:v.state})),activations,upgrades,clears,contacts,restores,
  addedRenderLoops:0,addedCanvases:0,fault}),null)}
 const api=Object.freeze({version:VERSION,sync,contact,restore,pose,clear,finishRound,audit});
 window.MoneyBattleAura=api;
 document.addEventListener('visibilitychange',sync);
})();
