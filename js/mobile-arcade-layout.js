/* Money Battle V6.0.4 — visual-only mobile layout. No timers, network,
   scoring, game actions, audio, or progress changes. */
(() => {
 const VERSION='6.0.4';
 const nativeSizes=Object.freeze({"ah-chye":{"idle.png":[1380,336,6],"dash.png":[1518,336,6],"punch.png":[1720,336,5],"kick.png":[2490,336,6],"special.png":[3670,336,10],"hit.png":[936,336,3],"down.png":[3220,336,7],"whiff.png":[1304,336,4],"win.png":[1584,336,6],"intro.png":[1840,336,8]},"boss-lim":{"idle.png":[1488,336,6],"dash.png":[1488,336,6],"punch.png":[1980,336,5],"kick.png":[1644,336,6],"special.png":[3460,336,10],"hit.png":[741,336,3],"down.png":[2065,336,7],"whiff.png":[1000,336,4],"win.png":[1422,336,6],"intro.png":[1872,336,8]},"boxing-kangaroo":{"idle.png":[1536,336,6],"dash.png":[1764,336,6],"punch.png":[1320,336,5],"kick.png":[1626,336,6],"special.png":[2300,336,10],"hit.png":[1014,336,3],"down.png":[1995,336,7],"whiff.png":[1016,336,4],"win.png":[1932,336,6],"intro.png":[1936,336,8]},"budget-queen":{"idle.png":[1380,336,6],"dash.png":[2256,336,6],"punch.png":[1190,336,5],"kick.png":[1884,336,6],"special.png":[4690,336,10],"hit.png":[1062,336,3],"down.png":[2198,336,7],"whiff.png":[996,336,4],"win.png":[1380,336,6],"intro.png":[2088,336,8]},"greedy-bear":{"idle.png":[1554,336,6],"dash.png":[1698,336,6],"punch.png":[2010,336,5],"kick.png":[1770,336,6],"special.png":[3460,336,10],"hit.png":[954,336,3],"down.png":[1960,336,7],"whiff.png":[1740,336,4],"win.png":[1380,336,6],"intro.png":[2376,336,8]},"money-god":{"idle.png":[1626,336,6],"dash.png":[1596,336,6],"punch.png":[1895,336,5],"kick.png":[1800,336,6],"special.png":[3660,336,10],"hit.png":[840,336,3],"down.png":[1981,336,7],"whiff.png":[1200,336,4],"win.png":[1392,336,6],"intro.png":[2432,336,8]},"mr-million":{"idle.png":[2076,336,6],"dash.png":[1536,336,6],"punch.png":[1970,336,5],"kick.png":[1860,336,6],"special.png":[3370,336,10],"hit.png":[1152,336,3],"down.png":[2156,336,7],"whiff.png":[1284,336,4],"win.png":[1566,336,6],"intro.png":[2192,336,8]},"mr-worker":{"idle.png":[1380,336,6],"dash.png":[2724,336,6],"punch.png":[1150,336,5],"kick.png":[2130,336,6],"special.png":[2890,336,10],"hit.png":[960,336,3],"down.png":[2072,336,7],"whiff.png":[1400,336,4],"win.png":[1386,336,6],"intro.png":[1848,336,8]},"penny":{"idle.png":[1380,336,6],"dash.png":[1878,336,6],"punch.png":[1300,336,5],"kick.png":[1920,336,6],"special.png":[3920,336,10],"hit.png":[1104,336,3],"down.png":[2667,336,7],"whiff.png":[1260,336,4],"win.png":[1524,336,6],"intro.png":[2508,336,6]},"rich-auntie":{"idle.png":[1494,336,6],"dash.png":[1872,336,6],"punch.png":[1565,336,5],"kick.png":[1548,336,6],"special.png":[3300,336,10],"hit.png":[1038,336,3],"down.png":[2121,336,7],"whiff.png":[1284,336,4],"win.png":[1662,336,6],"intro.png":[2472,336,8]},"scam-buster":{"idle.png":[1380,336,6],"dash.png":[3222,336,6],"punch.png":[1900,336,5],"kick.png":[1662,336,6],"special.png":[3100,336,10],"hit.png":[903,336,3],"down.png":[2408,336,7],"whiff.png":[1612,336,4],"win.png":[1380,336,6],"intro.png":[1840,336,8]},"startup-kid":{"idle.png":[1380,336,6],"dash.png":[2064,336,6],"punch.png":[1925,336,5],"kick.png":[1734,336,6],"special.png":[2340,336,10],"hit.png":[786,336,3],"down.png":[2443,336,7],"whiff.png":[1492,336,4],"win.png":[1380,336,6],"intro.png":[1840,336,8]}});
 function frameRatio(c,a){
  const measured=nativeSizes[c?.id]?.[a?.file];
  return measured && measured[2]===a.frames ? measured[0]/a.frames/measured[1] : Number(a?.ratio)||1;
 }
 function assign(el,k,v){ if(el && el.dataset[k]!==v)el.dataset[k]=v; }
 let lastFault=null;
 function refresh(){
  try{
   const player=S.online&&!S.spectator&&TEAMS.includes(S.me);
   for(const t of TEAMS){
    const sel=$('#sel-'+t);assign(sel,'mobileOwn',player&&t===S.me?'1':'0');assign(sel,'mobileRival',player&&t!==S.me?'1':'0');
    const pad=$('#pad-'+t);assign(pad,'mobileStatus',S.intro?'intro':S.teams[t].status);
   }
   assign($('#stage'),'mobileView',player?S.me:'both');
   const screen=$('#scr-fight'),opening=S.screen==='fight'&&!!S.intro;
   assign(screen,'mobileEnded',S.screen==='fight'&&S.phase==='over'&&S.resultReady?'1':'0');
   assign(screen,'mobileOpening',opening?'1':'0');
   if(!opening)return;
   let card=$('#mb604-opening-card');
   if(!card){
    card=document.createElement('div');card.id='mb604-opening-card';
    card.innerHTML='<div class="mb604-opening-title"></div><div class="mb604-matchup"><div class="mb604-card-side L"><img alt="" draggable="false"><b></b><small></small></div><span class="mb604-vs">VS</span><div class="mb604-card-side R"><img alt="" draggable="false"><b></b><small></small></div></div><div class="mb604-opening-help"></div>';
    $('#bottom').append(card);
   }
   const label=(el,value)=>{if(el.textContent!==value)el.textContent=value};
   label(card.querySelector('.mb604-opening-title'),S.lang==='zh'?'准备战斗':'GET READY');
   label(card.querySelector('.mb604-opening-help'),S.lang==='zh'?'FIGHT 后开始答题':'Answer when FIGHT appears');
   for(const t of TEAMS){
    const c=CHARS[S.chars[t]],el=card.querySelector('.mb604-card-side.'+t);
    if(!c)continue;
    const im=el.querySelector('img'),url='characters/'+c.id+'/portrait.png';
    if(im.getAttribute('src')!==url)im.src=url;
    label(el.querySelector('b'),c[S.lang].name);label(el.querySelector('small'),c[S.lang].move);
   }
  }catch(e){lastFault=String(e);console.warn('[Money Battle Mobile]',e)}
 }
 function audit(){
  const roles=Object.keys(nativeSizes),actions=typeof CHARS==='undefined'?[]:CHARS.flatMap(c=>Object.entries(c.sprite?.actions||{}).map(([name,a])=>({character:c.id,action:name,mapped:!!nativeSizes[c.id]?.[a.file],nativeRatio:frameRatio(c,a)})));
  const portrait=matchMedia('(max-width:820px) and (orientation:portrait)').matches;
  return {version:VERSION,portrait,roles:roles.length,sheets:roles.reduce((n,id)=>n+Object.keys(nativeSizes[id]).length,0),actions:actions.length,mapped:actions.filter(a=>a.mapped).length,lastFault};
 }
 window.MoneyBattleMobile=Object.freeze({version:VERSION,frameRatio,refresh,audit});
})();
