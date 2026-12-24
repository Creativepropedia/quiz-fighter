// V7.4: preserve existing device/P1 progress; local P2 uses an independent storage key.
const Progress = (() => {
  const KEY='mb-progress-v2', KEY2='mb-progress-v2-p2', DEV=/[?&]unlock=all/.test(location.search);
  const fresh=()=>({streak:0,best:0,flawless:false,wins:0,played:0,unlocked:[]});
  function read(key){const p=fresh();try{Object.assign(p,JSON.parse(localStorage.getItem(key))||{})}catch(e){};if(!Array.isArray(p.unlocked))p.unlocked=[];return p}
  const p=read(KEY),p2=read(KEY2);
  const slot=t=>!S.online&&t==='R'?p2:p, key=t=>slot(t)===p2?KEY2:KEY;
  const save=t=>{try{localStorage.setItem(key(t),JSON.stringify(slot(t)))}catch(e){}};
  const met=(p,u)=>p.streak>=u.streak&&(!u.perfect||p.flawless);
  const breakStreak=t=>{const p=slot(t);if(p.streak||p.flawless){p.streak=0;p.flawless=false;save(t)}};
  return {
    get:t=>slot(t),isUnlocked:(c,t)=>!c.unlock||DEV||slot(t).unlocked.includes(c.id),breakStreak,
    record(won,flawless,t){
      const p=slot(t);p.played++;
      if(won){p.wins++;p.streak++;p.flawless=p.flawless||flawless;p.best=Math.max(p.best,p.streak)}
      else {p.streak=0;p.flawless=false}
      const fresh=CHARS.filter(c=>c.unlock&&!p.unlocked.includes(c.id)&&met(p,c.unlock));
      fresh.forEach(c=>p.unlocked.push(c.id));save(t);return fresh;
    }
  };
})();
