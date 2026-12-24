// Money Battle · Question Engine V2
// The host builds a complete bilingual deck once. Remote devices receive it unchanged.
// History is deliberately memory-only, consistent with guest mode.
const QuestionEngine = (() => {
  const VERSION=2;
  const RULES={history:100, recentFamilies:25, dynamicRatio:0.4};
  let history=[];
  const random=Math.random;
  const shuffled=(arr,rng)=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36);};
  const text=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
  const validText=x=>x&&text(x.q,2048)&&Array.isArray(x.o)&&x.o.length===3&&[0,1,2].every(i=>text(x.o[i],1024))&&new Set(x.o).size===3&&text(x.e,4096);
  const validQuestion=q=>q&&text(q.id,160)&&text(q.family,160)&&Object.hasOwn(CAT,q.c)&&[1,2,3].includes(q.d)&&Number.isInteger(q.a)&&q.a>=0&&q.a<3&&validText(q.zh)&&validText(q.en);
  function isDeck(deck,n=CONFIG.ROUNDS) {
    return Array.isArray(deck)&&deck.length===n&&Array.from(deck).every(validQuestion)&&new Set(deck.map(q=>q.id)).size===deck.length&&new Set(deck.map(q=>q.zh.q)).size===deck.length&&new Set(deck.map(q=>q.en.q)).size===deck.length;
  }
  function remember(deck) {
    // Reserve the entire agreed deck, even when KO occurs early; avoids future repeats.
    for(const q of deck) {
      history=history.filter(x=>x.id!==q.id&&x.zh!==q.zh.q&&x.en!==q.en.q);
      history.push({id:q.id,family:q.family,zh:q.zh.q,en:q.en.q});
    }
    history=history.slice(-RULES.history);
  }
  function permute(q,rng) {
    const p=shuffled([0,1,2],rng);
    return {id:q.id,family:q.family,c:q.c,d:q.d,a:p.indexOf(q.a),
      zh:{q:q.zh.q,o:p.map(i=>q.zh.o[i]),e:q.zh.e},
      en:{q:q.en.q,o:p.map(i=>q.en.o[i]),e:q.en.e}};
  }
  const dynamicQ=(t,rng)=>{const q=t.fn(rng);return {id:'dyn-'+t.id+'-'+hash(q.zh.q+'|'+q.en.q),family:t.id,c:t.c,d:t.d,...q};};
  function slots(n) {
    // At 15 rounds: 6 easy / 6 medium / 3 hard; 9 fixed / 6 dynamic.
    const easy=Math.round(n*.4), medium=Math.round(n*.4);
    return Array.from({length:n},(_,i)=>({d:i<easy?1:i<easy+medium?2:3,
      dynamic:Math.floor((i+1)*RULES.dynamicRatio+1e-9)>Math.floor(i*RULES.dynamicRatio+1e-9)}));
  }
  function create(n=CONFIG.ROUNDS,rng=random) {
    if(!Number.isInteger(n)||n<1||n>BANK.length)throw Error('Invalid question count');
    const deck=[], ids=new Set(), zh=new Set(), en=new Set(), families=new Set(), count={};
    const oldIds=new Set(history.map(x=>x.id)), oldZh=new Set(history.map(x=>x.zh)), oldEn=new Set(history.map(x=>x.en));
    const recentFamilies=new Set(history.slice(-RULES.recentFamilies).map(x=>x.family));
    const fixedZh=new Set(BANK.map(q=>q.zh.q)),fixedEn=new Set(BANK.map(q=>q.en.q));
    let last=null;
    for(const slot of slots(n)) {
      const fixed=BANK.filter(q=>q.d===slot.d);
      let dynamic=[];
      for(const t of QTemplates.filter(t=>t.d===slot.d)){
        // Try independent numerical/context variants. Keep a fresh variant if possible.
        let candidate=null;
        for(let j=0;j<12;j++) {
          let q=dynamicQ(t,rng);
          if(!validQuestion(q))continue;
          if(!candidate)candidate=q;
          if(!oldIds.has(q.id)&&!oldZh.has(q.zh.q)&&!oldEn.has(q.en.q)&&!fixedZh.has(q.zh.q)&&!fixedEn.has(q.en.q)){candidate=q;break;}
        }
        if(candidate)dynamic.push(candidate);
      }
      const unused=q=>!ids.has(q.id)&&!zh.has(q.zh.q)&&!en.has(q.en.q);
      const fresh=q=>!oldIds.has(q.id)&&!oldZh.has(q.zh.q)&&!oldEn.has(q.en.q);
      const sameSource=slot.dynamic?dynamic:fixed;
      const pools=[sameSource.filter(q=>unused(q)&&fresh(q)&&!families.has(q.family)),
                   sameSource.filter(q=>unused(q)&&fresh(q)),
                   sameSource.filter(q=>unused(q)&&!families.has(q.family)),
                   sameSource.filter(unused),
                   [...fixed,...dynamic].filter(q=>unused(q)&&fresh(q)),
                   BANK.filter(q=>unused(q)&&fresh(q)),
                   BANK.filter(unused)];
      const candidates=pools.find(p=>p.length);
      if(!candidates)throw Error('Not enough unique questions');
      const score=q=>{
        // Avoid consecutive categories, prefer underrepresented categories and fresh families.
        let k=(q.c===last?100:0)+(count[q.c]||0)*18+(families.has(q.family)?45:0)+(recentFamilies.has(q.family)?4:0);
        // Prefer authored context questions when choosing fixed questions, without sacrificing variety.
        if(!slot.dynamic&&q.id.startsWith('preset-'))k+=3;
        return k+rng()*3;
      };
      const ranked=candidates.map(q=>[score(q),q]).sort((a,b)=>a[0]-b[0]);
      const q=permute(ranked[0][1],rng);
      deck.push(q);ids.add(q.id);zh.add(q.zh.q);en.add(q.en.q);families.add(q.family);
      count[q.c]=(count[q.c]||0)+1;last=q.c;
    }
    if(!isDeck(deck,n))throw Error('Generated invalid deck');
    return deck;
  }
  // Match identity includes order and answers, so a late spectator cannot merge another deck.
  const sameDeck=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((q,i)=>{const r=b[i];return !!r&&['id','family','c','d','a'].every(k=>q[k]===r[k])&&['zh','en'].every(l=>q[l].q===r[l]?.q&&q[l].e===r[l]?.e&&q[l].o.every((v,j)=>v===r[l]?.o[j]))});
  return {VERSION,RULES,create,isDeck,remember,sameDeck,historySize:()=>history.length};
})();
