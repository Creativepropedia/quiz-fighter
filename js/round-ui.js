/* Presentation only, no game state mutations. Pixel art round overlay and two win pips. */
(function(){
 let root,cv,ctx,score,quit,key='';
 function mount(){
  if(root)return;
  const stage=document.querySelector('#stage'),mid=document.querySelector('.hud .mid');if(!stage||!mid)return;
  root=document.createElement('div');root.id='mb74RoundBanner';root.hidden=true;
  cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');ctx=cv.getContext('2d');root.appendChild(cv);stage.appendChild(root);
  quit=document.createElement('button');quit.id='mb74RoundExit';quit.type='button';quit.dataset.act='menu';quit.hidden=true;stage.appendChild(quit);
  score=document.createElement('span');score.id='mb74RoundScore';score.hidden=true;
  score.innerHTML='<span class="mb74-pips L"><i></i><i></i></span><b></b><span class="mb74-pips R"><i></i><i></i></span>';
  mid.querySelector('#round').after(score);
  if(window.ResizeObserver){new ResizeObserver(()=>{key='';sync()}).observe(stage)}
 }
 function sync(){
  const g=window.__game,S=g?.S;if(!S)return;mount();if(!root)return;
  const live=S.screen==='fight'&&!!S.match&&S.phase!=='idle';score.hidden=!live;
  if(live){const m=S.match;
   score.querySelector('b').textContent=m.wins.L+' : '+m.wins.R;
   for(const t of ['L','R'])score.querySelectorAll('.'+t+' i').forEach((e,i)=>e.classList.toggle('on',i<m.wins[t]));
   score.setAttribute('aria-label','P1 '+m.wins.L+' P2 '+m.wins.R+' · '+Match.label());
  }
  const banner=live&&!S.paused?(S.roundBanner|| (S.roundAwait?{title:'ROUND END',sub:'WAITING FOR MATCH RESULT',kind:'draw'}:null)):null;
  root.hidden=!banner;quit.hidden=!(live&&S.phase==='over'&&!S.match?.done&&(S.roundIntermission||S.roundAwait));
  quit.textContent=S.lang==='zh'?'返回首页':'MAIN MENU';
  if(!banner||!ctx){key='';return;}
  const box=root.parentElement.getBoundingClientRect(),scale=Math.max(1,Math.min(3,Math.floor(box.width/180))),W=Math.floor(box.width/scale),H=Math.max(46,Math.min(112,Math.floor(box.height*.52/scale)));
  const k=JSON.stringify([banner,W,H,scale]);if(k===key)return;key=k;
  cv.width=W;cv.height=H;cv.style.width=W*scale+'px';cv.style.height=H*scale+'px';
  try{window.MBResults.roundBanner(ctx,W,H,banner)}catch(e){key=''}
  root.setAttribute('aria-label',banner.title+' — '+banner.sub);
 }
 window.MoneyBattleRoundUI={sync};window.addEventListener('resize',()=>{key='';sync()});
})();
