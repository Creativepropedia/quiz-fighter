/* V8.8 — approved cinematic round presentation. One reused canvas,
   one flat subtitle and one native transform track. No quiz/net mutations. */
(function(){
'use strict';
const PIXEL=window.MBResultsAssets.glyphs.latin;
const THEMES={
 one:['#122d42','#235578','#69dfff','#e8fbff','#1c738d','#081521'],
 two:['#3f291a','#86502a','#ffb64b','#fff5bb','#b44e22','#201216'],
 final:['#421727','#8e2638','#ff6373','#fff1c3','#a32c42','#210d17'],
 ready:['#152d42','#244866','#a1ddff','#ffffff','#36769b','#0b1724'],
 fight:['#512319','#9f3d25','#ff773b','#fff6c5','#bc351c','#2b1113'],
 ko:['#491a29','#832c43','#ff687c','#fff0e9','#b3334c','#220d18'],
 perfect:['#103c37','#236e60','#61ffcf','#e6fff4','#249b80','#08251f'],
 draw:['#2c2946','#514d72','#c2b7ff','#f7efff','#8170ac','#191729'],
 p1:['#123145','#245b7c','#60dfff','#e1faff','#257caa','#0a1928'],
 p2:['#481b33','#823852','#ff8bb5','#ffebf5','#bb426d','#220f1d'],
 win:['#47301b','#805720','#ffd268','#fffbd0','#b07523','#21150b']
};
function measurePixels(s){return [...s].reduce((n,c)=>n+(c===' '?3:(PIXEL[c]||PIXEL['?'])[0].length+1),0)}
function mixColor(a,b,f){const x=parseInt(a.slice(1),16),z=parseInt(b.slice(1),16);return '#'+[16,8,0].map(sh=>Math.round(((x>>sh)&255)*(1-f)+((z>>sh)&255)*f).toString(16).padStart(2,'0')).join('')}
function drawPixelText(ctx,s,cx,y,scale,pal,italic=true){
 const w=measurePixels(s)*scale, x0=Math.round(cx-w/2-(italic?scale:0));
 let x=x0;const cells=[];
 for(const c of s){if(c===' '){x+=scale*3;continue}const rows=PIXEL[c]||PIXEL['?'];rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(p==='#')cells.push([x+i*scale+(italic?Math.floor((6-j)/2)*Math.max(1,Math.floor(scale*.55)):0),y+j*scale,j])}));x+=(rows[0].length+1)*scale}
 const sw=Math.max(1,Math.round(scale*.25)),depth=Math.max(2,Math.floor(scale*.8));
 // Block outline and stepped extrusion, rather than smoothing a display font.
 ctx.fillStyle='#060b15';for(const [a,b] of cells)ctx.fillRect(a-sw,b-sw,scale+2*sw,scale+2*sw+depth+1);
 ctx.fillStyle=pal[4];for(const [a,b] of cells)ctx.fillRect(a,b+depth,scale+Math.max(0,sw-1),scale);
 const mid=mixColor(pal[2],pal[4],.25);for(const [a,b,row] of cells){ctx.fillStyle=row<2?pal[3]:row<5?pal[2]:mid;ctx.fillRect(a,b,scale,scale);if(row===0&&scale>=3){ctx.fillStyle=pal[3];ctx.fillRect(a,b,scale,1)}}
}
function renderRoundArt(canvas,box,width,title,theme){
 const p=THEMES[theme]||THEMES.one,W=384,H=Math.max(36,Math.min(98,Math.round(box.height*.30*W/Math.max(1,width))));
 canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 const rise=Math.max(3,Math.round(H*.10));
 function upper(x){return 3+rise-Math.floor(x/24)*rise/16|0}
 // Stepped, edge-to-edge slashing panel with a double pixel bevel.
 for(let x=0;x<W;x+=2){const y=upper(x),bottom=H-3-Math.floor(x/24)*rise/16|0;
  ctx.fillStyle=p[0]+'da';ctx.fillRect(x,y+1,2,bottom-y);
  ctx.fillStyle='#060913';ctx.fillRect(x,y-1,2,2);ctx.fillRect(x,bottom,2,3);
  ctx.fillStyle=p[2];ctx.fillRect(x,y+1,2,2);ctx.fillRect(x,bottom-2,2,2);
  ctx.fillStyle=p[1];ctx.fillRect(x,y+3,2,2);ctx.fillRect(x,bottom-4,2,2);
  ctx.fillStyle=p[3];if(x%20<8)ctx.fillRect(x,y+1,2,1);
  ctx.fillStyle=p[4];ctx.fillRect(x,bottom-3,2,1);
 }
 // Pixel hatching, short speed streaks and angular chevrons. Draw once per cue.
 ctx.globalAlpha=.12;ctx.fillStyle=p[2];for(let y=12;y<H-9;y+=4)ctx.fillRect(0,y,W,1);
 ctx.globalAlpha=.65;
 for(let side of [-1,1])for(let i=0;i<10;i++){
  const len=9+(i*17%25),y=12+(i*11%Math.max(12,H-27)),x=side===-1?2+(i*13%40):W-5-(i*11%45)-len;
  ctx.fillStyle=i%3===0?p[3]:p[2];ctx.fillRect(x,y,len,1+(i%2));ctx.fillRect(x+(side===-1?0:len-4),y+2,4,1);
 }
 ctx.globalAlpha=1;
 const sc=Math.min(['ko','perfect-ko'].includes(theme)?5:title.length<=5?7:5,Math.max(2,Math.floor((H-16)/7)),Math.floor((W-64)/measurePixels(title)));
 const y=Math.max(8,Math.floor((H-(sc*7))/2)-1);
 // A darker central strip keeps the title readable but leaves the stage visible.
 ctx.fillStyle='#080d1a55';ctx.fillRect(Math.max(24,Math.floor((W-measurePixels(title)*sc)/2-12)),y-2,Math.min(W-48,measurePixels(title)*sc+24),7*sc+5);
 drawPixelText(ctx,title,W/2,y,sc,p);
 // Brackets accentuate the score and PERFECT but remain at the edges.
 if(['perfect','final','win'].includes(theme)){ctx.fillStyle=p[3];for(let i=0;i<4;i++){const y=H/2-10+i*5;ctx.fillRect(8+i*3,y,10,2);ctx.fillRect(W-18-i*3,y,10,2)}}
}

 let root,card,cv,caption,score,quit,stage,observer,animation,transient,shown,key='',scoreKey='',fault=null,observing=false,fallbackTimer;
 const counts={};let draws=0,presentations=0,last=null;
 const DUR=Object.freeze({one:2150,two:1800,final:1800,ready:800,fight:900,ko:1400,perfectKO:2150,hold:1600,perfectHold:2250,roundEnd:2200});
 function mount(){
  if(root)return true;
  stage=document.querySelector('#stage');const mid=document.querySelector('.hud .mid');if(!stage||!mid)return false;
  root=document.createElement('div');root.id='mb74RoundBanner';root.hidden=true;
  card=document.createElement('div');card.className='mb88-round-card';
  cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');
  caption=document.createElement('div');caption.className='mb88-round-caption';caption.hidden=true;
  card.append(cv,caption);root.append(card);stage.append(root);
  quit=document.createElement('button');quit.id='mb74RoundExit';quit.type='button';quit.dataset.act='menu';quit.hidden=true;stage.appendChild(quit);
  score=document.createElement('span');score.id='mb74RoundScore';score.hidden=true;
  score.innerHTML='<span class="mb74-pips L"><i></i><i></i></span><b></b><span class="mb74-pips R"><i></i><i></i></span>';
  mid.querySelector('#round').after(score);
  if(window.ResizeObserver)observer=new ResizeObserver(()=>{if(shown&&!root.hidden)paint(shown)});
  else addEventListener('resize',()=>{if(shown&&!root.hidden)paint(shown)},{passive:true});
  return true;
 }
 function observe(on){
  if(!observer||on===observing)return;observing=on;
  if(on)observer.observe(stage);else observer.disconnect();
 }
 function cancel(){
  clearTimeout(fallbackTimer);fallbackTimer=null;
  if(animation){animation.onfinish=null;animation.cancel();animation=null}
 }
 function hide(){
  if(!root)return;cancel();shown=null;key='';root.hidden=true;root.style.visibility='';
  stage.classList.remove('mb88-ready');observe(false);
 }
 function paint(b){
  const box=stage.getBoundingClientRect();if(box.width<1||box.height<1)return false;
  const ko=b.kind==='ko'||b.kind==='perfect-ko';
  // The same preview artwork; size it against BOTH stage axes. No camera-world
  // transforms and no fighter geometry changes, including compact landscape.
  const width=Math.max(1,Math.floor(Math.min(box.width,ko?820:1100,box.height*(ko?2.45:3.0))));
  const k=[b.title,b.sub,b.kind,width,Math.round(box.height)].join('|');if(k===key)return true;
  const theme=b.kind==='perfect-ko'?'perfect':b.kind;
  try{
   card.style.width=width+'px';renderRoundArt(cv,box,width,b.title,theme);
   caption.hidden=!b.sub;caption.textContent=b.sub||'';
   root.dataset.kind=b.kind;root.setAttribute('aria-label',b.title+(b.sub?' — '+b.sub:''));
   stage.classList.toggle('mb88-ready',b.kind==='ready');
   key=k;draws++;return true;
  }catch(e){fault=String(e);hide();return false}
 }
 function same(a,b){return a&&b&&a.title===b.title&&a.sub===b.sub&&a.kind===b.kind&&a.token===b.token}
 function play(b){
  if(same(shown,b))return true;
  cancel();shown=b;key='';root.hidden=false;root.style.visibility='';
  if(!paint(b)){hide();return false}
  observe(true);presentations++;counts[b.kind]=(counts[b.kind]||0)+1;
  last={title:b.title,kind:b.kind,sub:b.sub||'',at:Date.now(),ms:b.ms||null};
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let enter='translateX(-24%) scale(.98)',hit='translateX(3%) scale(1.025)',exit='translateX(7%) scale(.99)';
  if(b.kind==='two'||b.kind==='fight'){enter='translateX(24%) scale(.98)';hit='translateX(-3%) scale(1.025)';exit='translateX(-7%) scale(.99)'}
  if(['final','ko','perfect-ko'].includes(b.kind)){enter='translateY(-8%) scale(1.08)';hit='translateY(1%) scale(.985)';exit='translateY(-5%) scale(.99)'}
  if(b.kind==='draw'||b.kind==='ready'){enter='translateY(-6%) scale(.98)';hit='scale(1)';exit='translateY(-4%)'}
  const stay='translateX(0) translateY(0) scale(1)';
  const timed=!!b.ms,frames=rm?(timed?[{opacity:1},{opacity:1,offset:.85},{opacity:0}]:[{opacity:1},{opacity:1}]):timed?[
   {transform:enter,opacity:.65,offset:0,easing:'cubic-bezier(.13,.77,.22,1)'},{transform:hit,opacity:1,offset:.12,easing:'ease-out'},
   {transform:stay,opacity:1,offset:.21},{transform:stay,opacity:1,offset:.83,easing:'ease-in'},{transform:exit,opacity:0,offset:1}
  ]:[{transform:enter,opacity:.65},{transform:stay,opacity:1}];
  const ended=()=>{if(transient===b){transient=null;sync()}};
  if(typeof card.animate==='function'){
   animation=card.animate(frames,{duration:timed?b.ms:220,fill:'both'});animation.onfinish=ended;
  }else if(transient===b)fallbackTimer=setTimeout(ended,b.ms);
  return true;
 }
 function sync(){
  const g=window.__game,S=g?.S;if(!S||!mount())return false;
  if(!g.RoundUI)g.RoundUI=window.MoneyBattleRoundUI;
  const live=S.screen==='fight'&&!!S.match&&S.phase!=='idle';score.hidden=!live;
  if(live){const m=S.match,k2=m.wins.L+':'+m.wins.R+':'+Match.label();if(k2!==scoreKey){
   scoreKey=k2;score.querySelector('b').textContent=m.wins.L+' : '+m.wins.R;
   for(const t of ['L','R'])score.querySelectorAll('.'+t+' i').forEach((e,i)=>e.classList.toggle('on',i<m.wins[t]));
   score.setAttribute('aria-label','P1 '+m.wins.L+' P2 '+m.wins.R+' · '+Match.label());
  }}
  quit.hidden=!(live&&S.phase==='over'&&!S.match?.done&&(S.roundIntermission||S.roundAwait)&&!(S.koWinner&&combatBusy()));
  const label=S.lang==='zh'?'返回首页':'MAIN MENU';if(quit.textContent!==label)quit.textContent=label;
  if(!live||S.resultReady){transient=null;hide();return false}
  if(S.paused){if(!root.hidden)root.style.visibility='hidden';return false}
  root.style.visibility='';
  const stateBanner=S.roundBanner;
  const awaiting=S.roundAwait&&!(S.koWinner&&combatBusy())?{title:'ROUND END',sub:'WAITING FOR MATCH RESULT',kind:'draw'}:null;
  const banner=transient||stateBanner||awaiting;
  if(!banner){hide();return false}
  return play(banner);
 }
 function present(title,sub,kind,ms){
  try{if(!mount())return false;const S=window.__game?.S;if(!S||S.screen!=='fight')return false;
   const b={title,sub,kind,ms,token:++sequence};transient=b;
   if(sync())return true;transient=null;hide();return false;
  }catch(e){fault=String(e);transient=null;hide();return false}
 }
 let sequence=0;
 function reset(){transient=null;hide()}
 const audit=()=>({version:'8.8.0',active:!!shown&&!root?.hidden,kind:shown?.kind||null,title:shown?.title||null,
  caption:shown?.sub||null,presentations,counts:{...counts},last:last?{...last}:null,draws,renderLoops:0,
  newCanvases:0,reusedCanvases:root?1:0,tracks:animation&&animation.playState==='running'?1:0,observing,fault});
 window.MoneyBattleRoundUI=Object.freeze({sync,present,reset,DUR,audit});
 if(window.__game)window.__game.RoundUI=window.MoneyBattleRoundUI;
})();
