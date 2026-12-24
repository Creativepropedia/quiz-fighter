// V7.5.1: preserve valid V7.4 device/P1/P2 progress, no production URL unlock bypass.
// This is local persistence, not a tamper-proof server entitlement.
const Progress = (() => {
  const KEY='mb-progress-v2', KEY2='mb-progress-v2-p2', MAX=100000000;
  const fresh=()=>({streak:0,best:0,flawless:false,wins:0,played:0,unlocked:[]});
  const number=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX?x:0;
  function read(key){const p=fresh();try{
    const x=JSON.parse(localStorage.getItem(key));if(!x||typeof x!=='object'||Array.isArray(x))return p;
    p.played=number(x.played);p.wins=Math.min(number(x.wins),p.played);
    p.streak=Math.min(number(x.streak),p.wins);p.best=Math.max(p.streak,Math.min(number(x.best),p.wins));
    p.flawless=x.flawless===true&&p.streak>0;
    p.unlocked=Array.isArray(x.unlocked)?[...new Set(x.unlocked.slice(0,64).filter(id=>typeof id==='string'&&id.length<=80))]:[];
  }catch(e){}return p}
  const p=read(KEY),p2=read(KEY2);
  const slot=t=>!S.online&&t==='R'?p2:p, key=t=>slot(t)===p2?KEY2:KEY;
  const save=t=>{try{localStorage.setItem(key(t),JSON.stringify(slot(t)))}catch(e){}};
  const met=(p,u)=>p.streak>=u.streak&&(!u.perfect||p.flawless);
  const breakStreak=t=>{const p=slot(t);if(p.streak||p.flawless){p.streak=0;p.flawless=false;save(t)}};
  const view=t=>{const x=slot(t);return Object.freeze({...x,unlocked:Object.freeze(x.unlocked.slice())})};
  return Object.freeze({
    get:view,isUnlocked:(c,t)=>!!c&&(!c.unlock||slot(t).unlocked.includes(c.id)),breakStreak,
    record(won,flawless,t){
      if(typeof won!=='boolean'||typeof flawless!=='boolean'||!TEAMS.includes(t))return [];
      const p=slot(t);p.played=Math.min(MAX,p.played+1);
      if(won){p.wins=Math.min(MAX,p.wins+1);p.streak=Math.min(MAX,p.streak+1);p.flawless=p.flawless||flawless;p.best=Math.max(p.best,p.streak)}
      else {p.streak=0;p.flawless=false}
      const fresh=CHARS.filter(c=>c.unlock&&!p.unlocked.includes(c.id)&&met(p,c.unlock));
      fresh.forEach(c=>p.unlocked.push(c.id));save(t);return fresh;
    }
  });
})();
