// Money Battle Audio V3.3 — approved Voicefinder cast + defeat quote — original combat SFX, optional character voice layer, BGM/SFX/voice volumes,
// opt-in browser playback, custom per-character overrides, no combat/network rules.
const Sfx = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const EVENTS = ['intro','punch','kick','hit','special','whiff','ko','win'];
  const CORE_VOICE_EVENTS = ['intro','punch','kick','hit','special','ko','win'];
  const VOICE_EVENTS = [...CORE_VOICE_EVENTS,'defeat'];
  const DEFEAT_MANIFEST = 'audio/voice/defeat-enabled.json';
  let defeatPacks = new Set(), manifestPromise = null;
  const VOICE_LEVEL = {intro:.72,punch:.58,kick:.58,hit:.30,special:.92,ko:.38,win:.86,defeat:.76};
  // Verified Voicefinder exports: seconds of usable audio, and non-destructive playback gain.
  const VOICE_MASTER = {
    "ah-chye":{"intro":{"seconds":1.861,"gain":1.016},"punch":{"seconds":0.661,"gain":0.656},"kick":{"seconds":0.709,"gain":0.924},"special":{"seconds":1.381,"gain":0.945},"hit":{"seconds":0.709,"gain":3.268},"ko":{"seconds":0.637,"gain":2.8},"win":{"seconds":1.597,"gain":1.042},"defeat":{"seconds":1.669,"gain":3.186}},
    "greedy-bear":{"intro":{"seconds":1.357,"gain":1.126},"punch":{"seconds":0.901,"gain":0.776},"kick":{"seconds":0.901,"gain":0.614},"special":{"seconds":1.501,"gain":0.86},"hit":{"seconds":0.829,"gain":0.842},"ko":{"seconds":0.805,"gain":1.68},"win":{"seconds":1.573,"gain":1.015},"defeat":{"seconds":0.997,"gain":2.329}},
    "penny":{"intro":{"seconds":1.717,"gain":0.907},"punch":{"seconds":0.973,"gain":0.99},"kick":{"seconds":0.781,"gain":0.962},"special":{"seconds":1.237,"gain":0.985},"hit":{"seconds":0.805,"gain":1.268},"ko":{"seconds":0.613,"gain":3.229},"win":{"seconds":1.861,"gain":1.014},"defeat":{"seconds":1.573,"gain":1.398}},
    "boss-lim":{"intro":{"seconds":1.597,"gain":0.969},"punch":{"seconds":0.613,"gain":0.862},"kick":{"seconds":0.925,"gain":0.933},"special":{"seconds":1.405,"gain":1.003},"hit":{"seconds":0.661,"gain":2.137},"ko":{"seconds":0.637,"gain":2.022},"win":{"seconds":1.189,"gain":1.0},"defeat":{"seconds":1.069,"gain":2.726}},
    "budget-queen":{"intro":{"seconds":1.789,"gain":0.894},"punch":{"seconds":0.733,"gain":0.768},"kick":{"seconds":0.925,"gain":0.984},"special":{"seconds":1.213,"gain":0.883},"hit":{"seconds":0.637,"gain":3.122},"ko":{"seconds":0.541,"gain":2.831},"win":{"seconds":1.405,"gain":1.006},"defeat":{"seconds":1.381,"gain":2.277}},
    "scam-buster":{"intro":{"seconds":1.693,"gain":1.021},"punch":{"seconds":0.973,"gain":0.893},"kick":{"seconds":0.733,"gain":0.914},"special":{"seconds":1.669,"gain":0.879},"hit":{"seconds":0.997,"gain":0.985},"ko":{"seconds":0.733,"gain":1.392},"win":{"seconds":1.741,"gain":0.991},"defeat":{"seconds":1.429,"gain":2.263}},
    "startup-kid":{"intro":{"seconds":1.669,"gain":0.975},"punch":{"seconds":0.877,"gain":0.747},"kick":{"seconds":0.973,"gain":0.871},"special":{"seconds":1.645,"gain":0.9},"hit":{"seconds":0.757,"gain":0.94},"ko":{"seconds":0.661,"gain":3.317},"win":{"seconds":1.525,"gain":1.0},"defeat":{"seconds":1.405,"gain":0.936}},
    "boxing-kangaroo":{"intro":{"seconds":1.741,"gain":0.997},"punch":{"seconds":0.733,"gain":0.703},"kick":{"seconds":0.709,"gain":1.049},"special":{"seconds":1.237,"gain":1.024},"hit":{"seconds":0.805,"gain":0.92},"ko":{"seconds":0.637,"gain":1.905},"win":{"seconds":0.877,"gain":0.962},"defeat":{"seconds":1.237,"gain":2.99}},
    "mr-worker":{"intro":{"seconds":2.125,"gain":1.023},"punch":{"seconds":0.685,"gain":0.474},"kick":{"seconds":0.877,"gain":0.524},"special":{"seconds":1.333,"gain":0.878},"hit":{"seconds":0.733,"gain":0.937},"ko":{"seconds":0.541,"gain":1.594},"win":{"seconds":1.021,"gain":0.93},"defeat":{"seconds":1.357,"gain":2.406}},
    "money-god":{"intro":{"seconds":1.957,"gain":0.735},"punch":{"seconds":0.685,"gain":0.677},"kick":{"seconds":0.829,"gain":0.802},"special":{"seconds":1.477,"gain":0.873},"hit":{"seconds":0.637,"gain":1.003},"ko":{"seconds":0.733,"gain":1.183},"win":{"seconds":1.861,"gain":0.699},"defeat":{"seconds":1.453,"gain":2.177}},
    "rich-auntie":{"intro":{"seconds":1.881,"gain":0.897},"punch":{"seconds":0.732,"gain":0.405},"kick":{"seconds":0.796,"gain":0.534},"special":{"seconds":1.422,"gain":0.721},"hit":{"seconds":0.61,"gain":0.724},"ko":{"seconds":0.621,"gain":0.761},"win":{"seconds":1.517,"gain":0.73},"defeat":{"seconds":0.803,"gain":3.933}},
    "mr-million":{"intro":{"seconds":1.743,"gain":0.954},"punch":{"seconds":0.644,"gain":0.573},"kick":{"seconds":0.71,"gain":0.556},"special":{"seconds":1.755,"gain":1.162},"hit":{"seconds":0.592,"gain":1.066},"ko":{"seconds":0.625,"gain":1.88},"win":{"seconds":1.571,"gain":1.671},"defeat":{"seconds":1.312,"gain":2.51}}
  };
  const VICTORY_FILE = 'audio/common/victory-v72.mp3';
  const LEGACY_VICTORY_FILE = 'audio/common/victory.mp3';
  let victoryPlays=0,lastVictory=null;
  const RESULT_FILES=Object.freeze({lose:'audio/common/defeat-v73.mp3',draw:'audio/common/draw-v73.mp3',perfect:'audio/common/perfect-v73.mp3'});
  let lastResultCue=null,outcomeEpoch=0,outcomeJob=null;const resultPlays={win:0,lose:0,draw:0,perfect:0};
  const PACKS = new Set(['ah-chye','penny','boss-lim','budget-queen','scam-buster','startup-kid',
    'rich-auntie','boxing-kangaroo','greedy-bear','mr-worker','money-god','mr-million']);
  const PACK_ALIASES = { 'abacus-master':'budget-queen', 'budget-bear':'greedy-bear' };
  const LEGACY = { punch:'hit', kick:'hit', whiff:'wrong' };
  const DUCK_MS = { intro:1200, special:1450, ko:1200, win:1500, defeat:1000 };
  const BGM_FILE = 'audio/bgm/battle.mp3';
  const MENU_TRACKS=['01-neon-bazaar','02-market-rush','03-midnight-circuit'].map(n=>'audio/menu/'+n+'.mp3');
  const UI_FILES=Object.freeze(Object.fromEntries(['click','mode','pick','ready','cancel','shutter','vs-boom','fight-impact'].map(n=>[n,'audio/ui/'+n+'.mp3'])));
  const ANNOUNCER_FILES=Object.fromEntries(['ready','fight','round-one','round-two','final-round','match-point','perfect','double-perfect','p1-wins','p2-wins','you-win','you-lose','draw'].map(n=>[n,'audio/announcer/'+n+'.mp3?v=7.4.1']));
  ANNOUNCER_FILES.ko='audio/announcer/ko.mp3?v=8.4.2';
  // Keep the provider's complete MP3; only skip its measured quiet head/tail at playback.
  const KO_ANNOUNCER_OFFSET=.045,KO_ANNOUNCER_LENGTH=.99;
  const koCueDuration=b=>b?Math.max(0,Math.min(KO_ANNOUNCER_LENGTH,b.duration-KO_ANNOUNCER_OFFSET)):0;
  let menuIndex=0,musicFamily='',musicEpoch=0;
  const openingAudio={ui:{},announcer:{}};
  const clamp = n => Math.max(0,Math.min(1,Number(n)||0));
  const read = (key, fallback) => {
    try { const raw = localStorage.getItem(key); return raw === null || !Number.isFinite(Number(raw)) ? fallback : clamp(raw); }
    catch(e) { return fallback; }
  };
  const save = (key,value) => { try { localStorage.setItem(key,String(value)); } catch(e) {} };
  let muted = read('mb-mute',0) === 1, bgmVolume = read('mb-bgm-volume',.30), sfxVolume = read('mb-sfx-volume',.75), voiceVolume = read('mb-voice-volume',.75);
  let ctx = null, sfxBus = null, voiceBus = null, limiter = null, interacted = false;
  let music = null, musicPending = false, musicBlocked = false, scene = 'menu', paused = false, lang = 'zh';
  let duckUntil = 0, duckTimer = null, fadeTimer = null, musicTarget = null;
  let controls = null;
  const decoded = new Map(), loading = new Map(), failed = new Set(), active = new Set();
  // Bounded in-memory PCM cache. UI, announcer, both chosen fighters and playing sources are protected.
  const PCM_BUDGET=20*1024*1024, MAX_DECODE=3, decodeQueue=[], rawOpening=new Map();
  let decoding=0,pcmBytes=0,peakPcm=0,audioEvicted=0,audioCancelled=0,roleSignature='',protectedAudio=new Set();
  const pendingAudio=new Map();
  const bufferBytes=b=>b.length*b.numberOfChannels*4;
  function touch(path){if(!decoded.has(path))return;const b=decoded.get(path);decoded.delete(path);decoded.set(path,b)}
  function trimAudio(){
    const live=new Set([...active].map(a=>a.buffer));
    if(pcmBytes<=PCM_BUDGET)return;
    for(const [path,b] of decoded){
      if(pcmBytes<=PCM_BUDGET)break;
      if(protectedAudio.has(path)||live.has(b))continue;
      decoded.delete(path);pcmBytes-=bufferBytes(b);audioEvicted++;
    }
  }
  const voiceActive = new Map(), outcomeSources = new Set(), sourceGain=new WeakMap();
  let lastAttackVoice = -Infinity, lastHitVoice = -Infinity, introVoiceUntil = 0;
  const url = path => new URL(path,document.baseURI).href;

  // Built-in combat SFX MP3 files were synthesized from oscillators and filtered noise;
  // no third-party sound recordings. Files in the character's sfx configuration take precedence.
  function packId(c) {
    const id = String(c?.id || '').toLowerCase().trim().replace(/[ ._]+/g,'-');
    return PACK_ALIASES[id] || id;
  }
  function paths(name,c) {
    if (!c) return [];
    const custom = c.sfx?.[name] || c.sfx?.[LEGACY[name]];
    const pack = packId(c), files = [];
    if (typeof custom === 'string' && custom) files.push(url(`characters/${c.id}/${custom}`));
    if (name==='win') files.push(url(VICTORY_FILE),url(LEGACY_VICTORY_FILE)); // new fanfare, old shared sound as fallback; custom wins retain priority
    if (PACKS.has(pack) && EVENTS.includes(name)) files.push(url(`audio/sfx/${pack}/${name}.mp3`));
    return [...new Set(files)];
  }
  function voicePaths(name,c) {
    if (!c || !VOICE_EVENTS.includes(name)) return [];
    const pack=packId(c), custom=c.voice?.[name], files=[];
    if(typeof custom==='string'&&custom)files.push(url(`characters/${c.id}/${custom}`));
    if(PACKS.has(pack) && (name!=='defeat' || defeatPacks.has(pack)))files.push(url(`audio/voice/${pack}/${name}.mp3`));
    return [...new Set(files)];
  }
  // Optional manifest avoids 404 requests for roles without a defeat recording.
  function loadDefeatManifest() {
    if(!manifestPromise)manifestPromise=fetch(url(DEFEAT_MANIFEST)).then(r=>r.ok?r.json():null)
      .then(d=>{defeatPacks=new Set((Array.isArray(d?.packs)?d.packs:[]).filter(p=>PACKS.has(p)));syncAudioRoles();})
      .catch(()=>{defeatPacks=new Set();});
    return manifestPromise;
  }
  function allRolePaths(c){
    return [...new Set([...EVENTS.flatMap(n=>paths(n,c)),...VOICE_EVENTS.flatMap(n=>voicePaths(n,c))])];
  }
  function syncAudioRoles(){
    const game=window.__game,st=game?.S;
    const roles=st&&['select','fight'].includes(st.screen)?['L','R'].map(t=>game.CHARS[(st.screen==='fight'||st.starting)?st.chars[t]:(typeof pickOf==='function'?pickOf(t)?.c:st.pick[t]?.c)]).filter(Boolean):[];
    const signature=roles.map(c=>c.id).sort().join('|')+'|'+defeatPacks.size;
    if(signature===roleSignature)return;
    roleSignature=signature;
    protectedAudio=new Set([...Object.values(UI_FILES),...Object.values(ANNOUNCER_FILES),VICTORY_FILE,LEGACY_VICTORY_FILE,...Object.values(RESULT_FILES)].map(url));
    for(const c of roles)for(const f of allRolePaths(c))protectedAudio.add(f);
    trimAudio();
  }
  function ensureContext() {
    if (!AC) return null;
    try {
      if (!ctx) {
        ctx = new AC();
        sfxBus = ctx.createGain(); sfxBus.gain.value = muted ? 0 : sfxVolume;
        voiceBus = ctx.createGain(); voiceBus.gain.value = muted ? 0 : voiceVolume;
        limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -15; limiter.knee.value = 16; limiter.ratio.value = 4;
        limiter.attack.value = .005; limiter.release.value = .14;
        sfxBus.connect(limiter); voiceBus.connect(limiter); limiter.connect(ctx.destination);
      }
      if (interacted && ctx.state === 'suspended') { const result = ctx.resume(); result?.catch?.(()=>{}); }
      return ctx;
    } catch(e) { return null; }
  }
  function rawBytes(path,retry=false){
    const primed=rawOpening.get(path);
    if(primed){rawOpening.delete(path);return primed.then(b=>b||fetchBytes(path,retry))}
    return fetchBytes(path,retry);
  }
  async function fetchBytes(path,retry=false){
    const r=await fetch(path,retry?{cache:'reload'}:{});
    if(!r.ok)throw Error('Audio '+r.status);
    return r.arrayBuffer();
  }
  function pumpAudio(){
    while(decoding<MAX_DECODE&&decodeQueue.length){
      decodeQueue.sort((a,b)=>b.priority-a.priority);
      const job=decodeQueue.shift();
      if(job.guard&&!job.guard()){
        pendingAudio.delete(job.path);loading.delete(job.path);audioCancelled++;job.done(null);continue;
      }
      decoding++;job.running=true;
      rawBytes(job.path,job.retry).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
        if(!decoded.has(job.path)){decoded.set(job.path,buffer);pcmBytes+=bufferBytes(buffer);peakPcm=Math.max(peakPcm,pcmBytes)}
        job.done(buffer);
      }).catch(()=>{failed.add(job.path);job.done(null)}).finally(()=>{
        decoding--;loading.delete(job.path);pendingAudio.delete(job.path);trimAudio();pumpAudio();
      });
    }
  }
  function loadSample(path,retry=false,options=null) {
    retry=retry===true; // Array.map may pass its index.
    const priority=Number.isFinite(options?.priority)?options.priority:3,guard=typeof options?.valid==='function'?options.valid:null;
    if(decoded.has(path)){touch(path);return Promise.resolve(decoded.get(path))}
    if(loading.has(path)){
      const job=pendingAudio.get(path);
      if(job){job.priority=Math.max(job.priority,priority);if(!guard)job.guard=null;else if(job.guard)job.guard=guard}
      return loading.get(path);
    }
    if(retry)failed.delete(path);
    if(failed.has(path)||!ensureContext())return Promise.resolve(null);
    let done;const pending=new Promise(r=>done=r);
    const job={path,retry,priority,guard,done,running:false};
    pendingAudio.set(path,job);loading.set(path,pending);decodeQueue.push(job);pumpAudio();return pending;
  }
  function playBuffer(buffer,level,bus=sfxBus,delay=0,voiceEvent=null,outcome=false,duration=null,offset=0) {
    if (!ctx || !bus) return;
    for(const [path,b] of decoded)if(b===buffer){touch(path);break}
    const a = ctx.createBufferSource(), gain = ctx.createGain();
    a.buffer = buffer; gain.gain.value = level; a.connect(gain); gain.connect(bus);sourceGain.set(a,gain.gain);
    active.add(a);
    if(voiceEvent)voiceActive.set(a,voiceEvent);
    if(outcome||voiceEvent==='win'||voiceEvent==='defeat')outcomeSources.add(a);
    a.onended = () => { active.delete(a); voiceActive.delete(a); outcomeSources.delete(a); try { a.disconnect(); gain.disconnect(); } catch(e) {} trimAudio(); };
    if(Number.isFinite(duration)&&duration>0)a.start(ctx.currentTime+Math.max(0,delay),offset,Math.min(buffer.duration-offset,duration));
    else a.start(ctx.currentTime+Math.max(0,delay));
    return a;
  }
  // Optional, independent voice bus. Never generate a synthetic fallback grunt on a failed load.
  function playVoice(name,c,options={}) {
    if(muted||voiceVolume===0||document.hidden||paused||!c||!VOICE_EVENTS.includes(name))return;
    try {
      if(!ensureContext()||!voiceBus||ctx.state!=='running')return;
      const files=voicePaths(name,c), selected=files.find(f=>decoded.has(f)), buffer=decoded.get(selected);
      for(const f of files)if(!decoded.has(f)&&!failed.has(f))loadSample(f);
      if(!buffer)return; // no late/stale voice and no interruption to combat
      const master=selected===url(`audio/voice/${packId(c)}/${name}.mp3`)?VOICE_MASTER[packId(c)]?.[name]:null;
      const duration=Math.min(buffer.duration,master?.seconds??buffer.duration);
      const level=clamp(VOICE_LEVEL[name]*clamp(options.level??1))*(master?.gain??1);
      if(!level)return;
      const now=ctx.currentTime, isAttack=name==='punch'||name==='kick';
      if(isAttack&&(now-lastAttackVoice<.10||voiceActive.size>=3))return;
      if(name==='hit'&&(now-lastHitVoice<.12||voiceActive.size>=3))return;
      if(isAttack)lastAttackVoice=now;
      if(name==='hit')lastHitVoice=now;
      let delay=0;
      // Both intro sprites start together, but their short spoken lines alternate.
      if(name==='intro'){
        delay=Math.max(0,introVoiceUntil-now);
        if(delay>5)return; // guard only against pathological repeated calls, not normal dialogue
        introVoiceUntil=now+delay+duration+.075;
      }else if(name==='win'){
        delay=Math.max(.85,Number(options.delay)||0); // let the new brass fanfare make its opening impact before the character voice
      }else if(name==='defeat'){
        delay=Math.max(0,Number(options.delay)||0);
      }
      if(name==='special'||name==='ko'||name==='win'){
        // Clear only low-priority voice layers, not the physical impacts.
        for(const [a,e] of voiceActive)if(e==='punch'||e==='kick'||e==='hit'){
          try{a.stop();}catch(err){} voiceActive.delete(a);active.delete(a);
        }
      }
      if(DUCK_MS[name])duck(Math.max(DUCK_MS[name],Math.min(8000,(duration+delay)*1000+100)));
      playBuffer(buffer,level,voiceBus,delay,name,false,duration);
      return delay+duration;
    }catch(e){} // voice is cosmetic; gameplay is always independent
  }

  // Common arcade sounds and instant fallback if a file is unavailable or not yet decoded.
  // [wave, frequency start, frequency end, seconds, gain, delay].
  const SOUNDS = {
    'menu-press':[['triangle',190,54,.11,.30,0],['noise',0,0,.045,.13,0],['square',520,220,.045,.07,0]],
    'menu-slash':[['triangle',130,38,.19,.27,0],['noise',0,0,.14,.22,0]],
    click:[['square',660,440,.06,.07,0]], lock:[['triangle',330,660,.12,.16,0]],
    count:[['square',440,440,.12,.12,0]], go:[['sawtooth',330,880,.35,.16,0]],
    intro:[['triangle',220,440,.16,.13,0],['triangle',440,660,.23,.12,.15]],
    punch:[['square',220,70,.18,.22,0],['noise',0,0,.12,.20,0]],
    kick:[['triangle',180,55,.23,.24,0],['noise',0,0,.13,.22,0]],
    hit:[['square',200,65,.14,.14,0],['noise',0,0,.1,.14,0]],
    special:[['sawtooth',200,900,.4,.18,0],['square',900,300,.25,.18,.25],['noise',0,0,.3,.22,.3]],
    whiff:[['triangle',360,180,.2,.15,0],['triangle',180,115,.22,.13,.18]],
    wrong:[['sawtooth',300,120,.3,.16,0]],
    ko:[['square',400,60,.7,.25,0],['noise',0,0,.5,.28,0]],
    win:[['square',523,523,.12,.13,0],['square',659,659,.12,.13,.12],['square',784,784,.12,.13,.24],['square',1047,1047,.3,.13,.36]],
  };
  function synth(name,level=1) {
    if (!ensureContext()) return;
    for (const [type,f0,f1,dur,vol,delay] of SOUNDS[name] || []) {
      const t0 = ctx.currentTime + delay, g = ctx.createGain(); g.connect(sfxBus);
      g.gain.setValueAtTime(Math.max(.0001,vol*level),t0);
      g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
      let a;
      if (type === 'noise') {
        const b = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate), d=b.getChannelData(0);
        for (let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        a=ctx.createBufferSource();a.buffer=b;
      } else {
        a=ctx.createOscillator();a.type=type;
        a.frequency.setValueAtTime(f0,t0);a.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t0+dur);
      }
      active.add(a);if(name==='win')outcomeSources.add(a);a.onended=()=>{active.delete(a);outcomeSources.delete(a);try{a.disconnect();g.disconnect();}catch(e){}};
      a.connect(g);a.start(t0);a.stop(t0+dur);
    }
  }
  function cancelOutcome() {
    outcomeEpoch++;if(outcomeJob){clearTimeout(outcomeJob.timer);outcomeJob=null;}
    const hadOutcome=outcomeSources.size>0;
    for(const a of [...outcomeSources]){try{a.stop();}catch(e){}active.delete(a);voiceActive.delete(a);}
    outcomeSources.clear();
    if(hadOutcome)resetDuck();
  }
  function stopVoices() {
    for(const a of voiceActive.keys()){try{a.stop();}catch(e){}active.delete(a);}
    for(const a of [...outcomeSources])if(!active.has(a))outcomeSources.delete(a);
    voiceActive.clear();lastAttackVoice=-Infinity;lastHitVoice=-Infinity;introVoiceUntil=0;
  }
  function stopSfx() {
    for(const a of active)if(!voiceActive.has(a)){try{a.stop();}catch(e){}active.delete(a);}
  }
  function stopEffects() {
    stopVoices();stopSfx();active.clear();outcomeSources.clear();
  }
  function setBusLevel() {
    for(const [bus,volume] of [[sfxBus,sfxVolume],[voiceBus,voiceVolume]]){
      if(!bus)continue;
      try {bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.015);}
      catch(e){bus.gain.value=muted?0:volume;}
    }
  }

  function wantsMusic() { return interacted && !muted && bgmVolume>0 && !paused && !document.hidden && ['menu','join','select','fight'].includes(scene); }
  function getMusic() {
    const family=scene==='fight'?'battle':'menu';
    if(music&&musicFamily===family)return music;
    try {
      if(music){music.pause();clearInterval(fadeTimer);fadeTimer=null;}
      musicEpoch++;musicPending=false;musicBlocked=false;musicTarget=null;musicFamily=family;
      const m=new Audio(url(family==='battle'?BGM_FILE:MENU_TRACKS[menuIndex]));
      music=m; m.loop=family==='battle';m.preload='auto';m.volume=0;
      m.addEventListener('error',()=>{if(music===m)musicBlocked=true;});
      m.addEventListener('ended',()=>{if(music!==m||musicFamily!=='menu')return;menuIndex=(menuIndex+1)%MENU_TRACKS.length;musicFamily='';syncMusic();});
      return m;
    }catch(e){return null;}
  }
  function updateMusicVolume(immediate=false) {
    if (!music) return;
    const target = wantsMusic() ? bgmVolume*(Date.now()<duckUntil? .32 : 1) : 0;
    // Don't restart interpolation every render; only change targets.
    if (target===musicTarget && !immediate) return;
    musicTarget=target;clearInterval(fadeTimer);fadeTimer=null;
    if (immediate || music.paused || target===0) { music.volume=target;return; }
    const initial=music.volume, start=Date.now();
    fadeTimer=setInterval(()=>{
      const p=Math.min(1,(Date.now()-start)/220);
      music.volume=clamp(initial+(target-initial)*p);
      if (p===1) {clearInterval(fadeTimer);fadeTimer=null;}
    },25);
  }
  function duck(ms) {
    duckUntil=Math.max(duckUntil,Date.now()+ms);
    clearTimeout(duckTimer);duckTimer=setTimeout(()=>{duckUntil=0;updateMusicVolume();},Math.max(0,duckUntil-Date.now()));
    updateMusicVolume();
  }
  function resetDuck() { clearTimeout(duckTimer);duckTimer=null;duckUntil=0;updateMusicVolume(); }
  function syncMusic() {
    if (!wantsMusic()) {
      if (music) {updateMusicVolume(true);music.pause();}
      return;
    }
    const m=getMusic();if (!m) return;
    updateMusicVolume();
    if (!m.paused || musicPending || musicBlocked) return;
    musicPending=true;const epoch=musicEpoch;
    try{
      Promise.resolve(m.play()).then(()=>{if(music!==m||!wantsMusic())m.pause();},()=>{if(epoch===musicEpoch)musicBlocked=true;})
      .finally(()=>{if(epoch===musicEpoch)musicPending=false;});
    }catch(e){if(epoch===musicEpoch){musicPending=false;musicBlocked=true;}}
  }
  function gesture(e) {
    // iOS grants user activation on touchend/pointerup, not touch pointerdown.
    if(e?.type==='pointerdown'&&e.pointerType==='touch')return;
    interacted=true;musicBlocked=false;ensureContext();syncMusic();warmOpening();retryOutcome();
  }
  document.addEventListener('pointerdown',gesture,true);
  document.addEventListener('pointerup',gesture,true);
  document.addEventListener('touchend',gesture,{capture:true,passive:true});
  document.addEventListener('click',gesture,true);
  document.addEventListener('keydown',gesture,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEffects();else retryOutcome();syncMusic();});
  window.addEventListener('pagehide',()=>{stopEffects();if(music)music.pause();});

  let openingWarm=null,openingPrime=null,koAnnouncement=null;
  // Fetch tiny files without constructing a suspended AudioContext before an actual gesture.
  function primeOpening(){
    if(!openingPrime)openingPrime=(async()=>{
      for(const file of [...Object.values(UI_FILES),...Object.values(ANNOUNCER_FILES)]){
        if(interacted||document.hidden)break;
        const path=url(file);if(decoded.has(path)||loading.has(path)||rawOpening.has(path))continue;
        // At most the small opening clips. Share bytes with warmOpening instead of fetching twice.
        const pending=fetchBytes(path).catch(()=>null);rawOpening.set(path,pending);await pending;
      }
    })();
    return openingPrime;
  }
  function warmOpening(){
    if(!ensureContext())return Promise.resolve([]);
    if(!openingWarm)openingWarm=(async()=>{
      // Space out small UI decodes instead of piling them on top of VFX startup.
      for(const path of [...Object.values(UI_FILES),...Object.values(ANNOUNCER_FILES)]){
        await loadSample(url(path),false,{priority:4});await new Promise(r=>setTimeout(r,24));
      }
    })();
    return openingWarm;
  }
  function playUI(name,level=1){
    if(muted||sfxVolume===0||document.hidden||!UI_FILES[name]||!interacted)return false;
    try{
      if(!ensureContext()||ctx.state!=='running')return false;
      const f=url(UI_FILES[name]),buffer=decoded.get(f);
      if(!buffer){loadSample(f);if(name==='click'||name==='pick'||name==='mode'||name==='ready'||name==='cancel')synth('click',.7);return false;}
      playBuffer(buffer,clamp(level),sfxBus);
      openingAudio.ui[name]=(openingAudio.ui[name]||0)+1;
      if(name==='vs-boom')duck(650);
      return true;
    }catch(_){return false;}
  }
  // V8.3.3 home-only: same approved mode/shutter samples; a short impact
  // fallback when the first touch has unlocked audio but the sample is not decoded.
  // All existing playUI/combat/announcer/BGM routes remain untouched.
  function playHomeUI(name,level=1){
    if(!['mode','shutter'].includes(name)||muted||sfxVolume===0||document.hidden||!interacted)return 'silent';
    try{
      if(!ensureContext()||ctx.state!=='running')return 'unavailable';
      const f=url(UI_FILES[name]),buffer=decoded.get(f);
      if(buffer){playUI(name,level);return 'asset'}
      loadSample(f,false,{priority:4});
      synth(name==='mode'?'menu-press':'menu-slash',clamp(level));
      return 'fallback';
    }catch(_){return 'unavailable'}
  }
  function playAnnouncer(name,delay=0,outcome=false,track=null){
    if(muted||voiceVolume===0||document.hidden||paused||!ANNOUNCER_FILES[name])return false;
    try{
      if(!ensureContext()||ctx.state!=='running')return false;
      const f=url(ANNOUNCER_FILES[name]),buffer=decoded.get(f);
      if(!buffer){loadSample(f);return false;}
      // Preserve the original Clifford export. Skip only near-silent lead-in so READY fits its existing 600ms window.
      const offset=name==='ready'?.17:name==='fight'?.025:name==='draw'?.085:name==='ko'?KO_ANNOUNCER_OFFSET:0,duration=name==='ready'?.70:name==='fight'?.85:name==='draw'?Math.min(.89,buffer.duration-offset):name==='ko'?koCueDuration(buffer):buffer.duration;
      const node=playBuffer(buffer,.94,voiceBus,delay,'announcer',outcome,duration,offset);
      if(!node)return false;
      if(track){const endTime=ctx.currentTime+delay+Math.min(buffer.duration-offset,duration);track.status='scheduled';track.duration=duration;
        node.addEventListener('ended',()=>{if(track.status==='scheduled')track.status=ctx.currentTime>=endTime-.06?'completed':'interrupted'},{once:true});}
      openingAudio.announcer[name]=(openingAudio.announcer[name]||0)+1;
      duck(Math.max(900,(delay+duration)*1000+150));return true;
    }catch(_){return false;}
  }
  // V7.4.1: retry only requested outcome files, never replay a stale match.
  // Keep the visual sequence independent of loading/decoding and make actual cue completion auditable.
  const outcomeEnabled=()=>!muted&&!document.hidden&&!paused&&scene==='fight';
  function retryOutcome(){
    const job=outcomeJob;
    if(!job||job.busy||job.started||job.epoch!==outcomeEpoch)return;
    clearTimeout(job.timer);job.timer=null;
    if(!outcomeEnabled()){job.audit.announcerStatus=muted?'muted':'waiting';return;}
    job.busy=true;const c=ensureContext();
    const run=async()=>{
      const wantVoice=voiceVolume>0, wantSfx=sfxVolume>0;
      const entries=wantVoice?job.cues:[];
      const paths=[...entries.map(n=>url(ANNOUNCER_FILES[n]))];
      if(wantSfx)paths.push(url(job.file));
      // Initial attempts reuse preloaded data. Transient failures get a fresh network retry.
      await Promise.all(paths.map(f=>decoded.has(f)?decoded.get(f):loadSample(f,job.attempts>0)));
      if(c?.state==='suspended'&&interacted){try{await Promise.race([c.resume(),new Promise(r=>setTimeout(r,400))])}catch(_){}}
      if(job!==outcomeJob||job.epoch!==outcomeEpoch)return;
      job.busy=false;if(!outcomeEnabled()){job.audit.announcerStatus=muted?'muted':'waiting';return;}
      if(!c||c.state!=='running'||(voiceVolume>0&&entries.some(n=>!decoded.has(url(ANNOUNCER_FILES[n]))))||(wantSfx&&!decoded.has(url(job.file)))){
        job.attempts++;job.audit.attempts=job.attempts;job.audit.announcerStatus='retrying';
        if(job.attempts<5){job.timer=setTimeout(retryOutcome,250*job.attempts);return;}
        if(!c||c.state!=='running'){job.audit.announcerStatus='blocked';return;}
        // One missing file must not silence another available cue or the existing result sting.
      }
      job.started=true;startOutcome(job);
    };
    run().catch(()=>{if(job===outcomeJob){job.busy=false;job.audit.announcerStatus='retrying';if(++job.attempts<5)job.timer=setTimeout(retryOutcome,300);else job.audit.announcerStatus='failed';}});
  }
  function startOutcome(job){
    const {winner,loser,kind,file,cues,audit}=job;
    let end=0,at=.12,stinger=null;
    if(sfxVolume>0){const b=decoded.get(url(file));if(b){stinger=playBuffer(b,kind==='draw'?.82:.48,sfxBus,0,null,true);audit.played=!!stinger;end=b.duration;duck(Math.min(5000,end*1000+150));}}
    if(voiceVolume>0){
      for(const n of cues){const track={name:n,status:'missing'};audit.cues.push(track);if(playAnnouncer(n,at,true,track))at+=(decoded.get(url(ANNOUNCER_FILES[n]))?.duration||1.4)+.13;}
    }
    const scheduled=audit.cues.some(q=>q.status==='scheduled');
    audit.announcerStatus=scheduled?'scheduled':voiceVolume===0?'voice-muted':cues.length?'missing':'not-required';
    // The original triumphant sting still hits first; duck only while Clifford is speaking.
    if(stinger&&scheduled){const g=sourceGain.get(stinger),now=ctx.currentTime,level=kind==='draw'?.82:.48;if(g){g.setValueAtTime(level,now);g.setTargetAtTime(level*.32,now+.07,.025);g.setTargetAtTime(level,now+at,.09);}}
    if(winner&&loser){
      const voiceEnd=playVoice('win',winner,{delay:Math.max(at+.12,1)})||at;
      playVoice('defeat',loser,{delay:Math.max(end,voiceEnd,at)+.25});
    }
  }
  const wording = {
    zh:{settings:'音频设置',bgm:'背景音乐',sfx:'战斗音效',voice:'角色语音',mute:'全部静音',unmute:'取消静音',close:'完成',test:'试听音效',note:'调节音量不会暂停联机或答题。'},
    en:{settings:'Audio settings',bgm:'Background music',sfx:'Sound effects',voice:'Character voices',mute:'Mute all',unmute:'Unmute',close:'Done',test:'Test SFX',note:'Changing volume does not pause the match.'}
  };
  function updateControls() {
    if (!controls) return;
    const t=wording[lang]||wording.en;
    controls.title.textContent=t.settings;
    controls.bgmLabel.textContent=t.bgm;controls.sfxLabel.textContent=t.sfx;controls.voiceLabel.textContent=t.voice;
    controls.bgm.value=String(Math.round(bgmVolume*100));controls.sfx.value=String(Math.round(sfxVolume*100));
    controls.bgmValue.textContent=controls.bgm.value+'%';controls.sfxValue.textContent=controls.sfx.value+'%';
    controls.voice.value=String(Math.round(voiceVolume*100));controls.voiceValue.textContent=controls.voice.value+'%';
    const main=document.getElementById('muteBtn');if(main)main.textContent=lang==='zh'?(muted?'全部声音：关':'全部声音：开'):(muted?'All sound: off':'All sound: on');
    controls.mute.textContent=muted?t.unmute:t.mute;controls.mute.setAttribute('aria-pressed',String(muted));
    controls.close.textContent=t.close;controls.test.textContent=t.test;controls.note.textContent=t.note;
    controls.note.hidden=scene!=='fight';
    for (const b of controls.buttons) { b.title=t.settings;b.setAttribute('aria-label',t.settings);b.textContent=b.id==='mbAudioMenu'?t.settings:'♫'; }
  }
  function mountControls() {
    if (controls) return;
    const root=document.querySelector('#game'), menu=document.querySelector('#muteBtn'), tools=document.querySelector('#scr-fight .tools');
    if (!root || !menu || !tools) return;
    try {
      const link=document.createElement('link');link.rel='stylesheet';link.href=url('css/audio.css');document.head.appendChild(link);
      menu.insertAdjacentHTML('afterend','<button type="button" class="ghost" id="mbAudioMenu" aria-haspopup="dialog">音频设置</button>');
      tools.insertAdjacentHTML('beforeend','<button type="button" class="tool mb-audio-icon" id="mbAudioFight" aria-haspopup="dialog">♫</button>');
      const back=document.querySelector('#scr-select .selhead [data-act="menu"]');
      if(back)back.insertAdjacentHTML('beforebegin','<button type="button" class="tool mb-audio-icon" id="mbAudioSelect" aria-haspopup="dialog">♫</button>');
      root.insertAdjacentHTML('beforeend',`<dialog id="mbAudioDialog" aria-labelledby="mbAudioTitle">
        <div class="mb-audio-panel"><h2 id="mbAudioTitle">音频设置</h2>
        <div class="mb-audio-row"><label for="mbBgm" id="mbBgmLabel">背景音乐</label><output id="mbBgmValue" for="mbBgm"></output></div>
        <input id="mbBgm" type="range" min="0" max="100" step="1">
        <div class="mb-audio-row"><label for="mbSfx" id="mbSfxLabel">战斗音效</label><output id="mbSfxValue" for="mbSfx"></output></div>
        <input id="mbSfx" type="range" min="0" max="100" step="1">
        <div class="mb-audio-row"><label for="mbVoice" id="mbVoiceLabel">角色语音</label><output id="mbVoiceValue" for="mbVoice"></output></div>
        <input id="mbVoice" type="range" min="0" max="100" step="1">
        <p id="mbAudioNote"></p><div class="mb-audio-actions">
        <button class="ghost" type="button" id="mbAudioMute">全部静音</button>
        <button class="ghost" type="button" id="mbAudioTest">试听音效</button>
        </div><button class="big" type="button" id="mbAudioClose">完成</button></div>
      </dialog>`);
      const q=id=>document.getElementById(id);
      controls={dialog:q('mbAudioDialog'),title:q('mbAudioTitle'),bgmLabel:q('mbBgmLabel'),sfxLabel:q('mbSfxLabel'),
        bgm:q('mbBgm'),sfx:q('mbSfx'),bgmValue:q('mbBgmValue'),sfxValue:q('mbSfxValue'),voiceLabel:q('mbVoiceLabel'),voice:q('mbVoice'),voiceValue:q('mbVoiceValue'),
        mute:q('mbAudioMute'),close:q('mbAudioClose'),test:q('mbAudioTest'),note:q('mbAudioNote'),
        buttons:[q('mbAudioMenu'),q('mbAudioSelect'),q('mbAudioFight')].filter(Boolean)};
      for(const b of controls.buttons)b.addEventListener('click',()=>{updateControls();if(!controls.dialog.open)controls.dialog.showModal();});
      controls.close.addEventListener('click',()=>controls.dialog.close());
      controls.mute.addEventListener('click',()=>api.toggle());
      controls.test.addEventListener('click',async()=>{
        controls.test.disabled=true;
        try {const c={id:'ah-chye'};await Promise.all([...paths('punch',c),...voicePaths('punch',c)].map(loadSample));api.play('punch',c);}
        finally{controls.test.disabled=false;}
      });
      controls.bgm.addEventListener('input',()=>api.setVolume('bgm',Number(controls.bgm.value)/100));
      controls.sfx.addEventListener('input',()=>api.setVolume('sfx',Number(controls.sfx.value)/100));
      controls.voice.addEventListener('input',()=>api.setVolume('voice',Number(controls.voice.value)/100));
      updateControls();
    } catch(e) { console.warn('[Money Battle] Audio settings:',e);controls=null; }
  }

  const api = {
    version:'3.3',
    // Fixed duration based on approved assets, independent of mute, network and decoding.
    // This extends only the pre-round presentation, never the quiz timer.
    introDuration(chars) {
      const seconds=chars.reduce((sum,c)=>sum+(VOICE_MASTER[packId(c)]?.intro.seconds||0),0);
      return seconds?Math.ceil((seconds+.30)*1000):0;
    },
    resetRound(){cancelOutcome();stopEffects();resetDuck();koAnnouncement=null;
      if(interacted&&!decoded.has(url(ANNOUNCER_FILES.ko)))loadSample(url(ANNOUNCER_FILES.ko),true,{priority:4});},
    playUI,playHomeUI,playAnnouncer,warmOpening,primeOpening,
    playKOAnnouncer(_voiceEnd=0, windowMs=1700) {
      // Same approved Clifford clip, now fires with its visual instead of
      // waiting for the victim grunt. Never block or replay combat.
      if(koAnnouncement||scene!=='fight')return false;
      const b=decoded.get(url(ANNOUNCER_FILES.ko));
      const duration=koCueDuration(b),delay=0;
      const track=koAnnouncement={name:'ko',status:'skipped',delay,at:Date.now(),windowMs};
      if(!playAnnouncer('ko',delay,false,track)){
        track.status=muted||!voiceVolume?'muted':document.hidden||paused?'inactive':!b?'not-ready':'blocked';
        return false;
      }
      // Retain the character's voice, but briefly make room for the announcer.
      // Existing per-source gains only: no new bus, decoder, file or timer.
      try {
        const now=ctx.currentTime;
        for(const [source,event] of voiceActive){
          if(event!=='special'&&event!=='hit')continue;
          const gain=sourceGain.get(source);if(!gain)continue;
          const level=gain.value;
          gain.cancelScheduledValues(now);gain.setValueAtTime(level,now);
          gain.linearRampToValueAtTime(level*.46,now+.035);
          gain.setValueAtTime(level*.46,now+Math.max(.04,duration-.12));
          gain.linearRampToValueAtTime(level,now+duration);
        }
      } catch(_) {}
      return true;
    },
    koAnnouncerAudit:()=>({version:'8.4.3',ready:decoded.has(url(ANNOUNCER_FILES.ko)),plays:openingAudio.announcer.ko||0,last:koAnnouncement?{...koAnnouncement}:null}),
    openingAudit:()=>({version:'8.4.3',context:ctx?.state||'not-started',musicFamily,menuTrack:MENU_TRACKS[menuIndex],musicPlaying:!!music&&!music.paused,ui:{...openingAudio.ui},announcer:{...openingAudio.announcer},filesReady:[...Object.values(UI_FILES),...Object.values(ANNOUNCER_FILES)].filter(f=>decoded.has(url(f))).length,totalFiles:Object.keys(UI_FILES).length+Object.keys(ANNOUNCER_FILES).length}),
    muted:()=>muted,
    volumes:()=>({bgm:bgmVolume,sfx:sfxVolume,voice:voiceVolume,muted}),
    setVolume(kind,value) {
      if(kind==='bgm'){bgmVolume=clamp(value);save('mb-bgm-volume',bgmVolume);musicBlocked=false;syncMusic();}
      else if(kind==='sfx'){sfxVolume=clamp(value);save('mb-sfx-volume',sfxVolume);setBusLevel();if(!sfxVolume)stopSfx();}
      else if(kind==='voice'){voiceVolume=clamp(value);save('mb-voice-volume',voiceVolume);setBusLevel();if(!voiceVolume)stopVoices();}
      updateControls();
    },
    toggle() {
      muted=!muted;save('mb-mute',muted?1:0);setBusLevel();if(muted){stopEffects();resetDuck();}
      musicBlocked=false;syncMusic();updateControls();
    },
    preload(c,options=null) {
      syncAudioRoles();
      const valid=typeof options?.valid==='function'?options.valid:null,opts={priority:valid?1:2,valid};
      const core=[...new Set([...EVENTS.flatMap(name=>paths(name,c)),...CORE_VOICE_EVENTS.flatMap(name=>voicePaths(name,c))])].map(f=>loadSample(f,false,opts));
      return Promise.all([...core,...Object.values(RESULT_FILES).map(f=>loadSample(url(f))),loadDefeatManifest().then(()=>valid&&!valid()?[]:Promise.all(voicePaths('defeat',c).map(f=>loadSample(f,false,opts))))]);
    },
    performanceAudit:()=>({version:'8.3.1',decoded:decoded.size,pcmBytes,peakPcm,budgetBytes:PCM_BUDGET,decoding,queued:decodeQueue.length,evicted:audioEvicted,cancelled:audioCancelled,protected:protectedAudio.size,primed:rawOpening.size}),
    cancelOutcome,
    playOutcome(winner,loser,options={}) {
      cancelOutcome();
      const kind=Object.prototype.hasOwnProperty.call(resultPlays,options.kind)?options.kind:winner?'win':'draw';
      resultPlays[kind]++;
      let sfxEnd=0,voiceEnd=0,played=false,file=kind==='win'?VICTORY_FILE:RESULT_FILES[kind];
      if(kind==='win'&&winner){
        // Approved V7.2 fanfare and winner voice, unchanged.
        const timing=api.play('win',winner)||{};
        sfxEnd=timing.sfxEnd||0;voiceEnd=timing.voiceEnd||0;
        played=sfxEnd>0;
      }else{
        // Distinct perspective-specific stings. No wrong victory fanfare fallback.
        if(!muted&&!document.hidden&&!paused&&sfxVolume>0&&ensureContext()){
          const path=url(file),b=decoded.get(path);
          if(b&&ctx.state==='running'){
            const level=kind==='draw'?.82:kind==='lose'?.98:1;
            playBuffer(b,level,sfxBus,0,null,true);sfxEnd=b.duration;played=true;
            duck(Math.min(5000,b.duration*1000+150));
          }else if(!failed.has(path))loadSample(path);
        }
        if(winner)voiceEnd=playVoice('win',winner)||0;
      }
      lastResultCue={kind,file,played,winner:winner?.id||null,loser:loser?.id||null,at:Date.now()};
      if(winner&&loser){
        // Retain approved winner voice + defeat quote, sequenced so they do not overlap.
        const delay=Math.max(.75,voiceEnd,sfxEnd)+.25;
        playVoice('defeat',loser,{delay});
      }
      return {kind,sfxEnd,voiceEnd};
    },
    // V7.4.1: verified per-result cue queue, idempotent within the match gate.
    playMatchOutcome(winner,loser,{kind='win',cue,double=false}={}){
      cancelOutcome();resultPlays[kind]++;
      const file=kind==='win'?VICTORY_FILE:RESULT_FILES[kind],cues=[...(double?['double-perfect']:[]),cue].filter(n=>ANNOUNCER_FILES[n]);
      const audit={kind,file,played:false,cue:cue||null,double,winner:winner?.id||null,loser:loser?.id||null,at:Date.now(),announcerStatus:'pending',attempts:0,cues:[]};
      lastResultCue=audit;
      outcomeJob={epoch:outcomeEpoch,kind,file,cues,winner,loser,audit,attempts:0,busy:false,started:false,timer:null};
      retryOutcome();return audit;
    },
    outcomeAudit(){
      const last=lastResultCue?{...lastResultCue,cues:lastResultCue.cues?.map(c=>({...c}))}:null;
      if(last?.cues?.length&&last.cues.every(c=>c.status==='completed'))last.announcerStatus='completed';
      return last;
    },
    async resultsAudit() {
      const files={win:VICTORY_FILE,...RESULT_FILES};
      const ready=Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k,f])=>{const b=await loadSample(url(f));return [k,{file:f,ready:!!b,seconds:b?.duration||0}]})));
      const last=lastResultCue?{...lastResultCue,cues:lastResultCue.cues?.map(c=>({...c}))}:null;
      if(last?.cues?.length&&last.cues.every(c=>c.status==='completed'))last.announcerStatus='completed';
      return {version:'7.4.1',files:ready,plays:{...resultPlays},last};
    },
    async victoryAudit() {
      const buffer=await loadSample(url(VICTORY_FILE));
      return {version:'7.2.0',file:VICTORY_FILE,ready:!!buffer,seconds:buffer?.duration??0,plays:victoryPlays,last:lastVictory};
    },
    async auditDefeat(chars) {
      await loadDefeatManifest();
      const rows=await Promise.all(chars.map(async c=>{
        const files=voicePaths('defeat',c);
        for(const file of files)if(await loadSample(file))return {character:c.id,pack:packId(c),defeat:'READY',source:file};
        return {character:c.id,pack:packId(c),defeat:files.length?'MISSING':'NOT ENABLED'};
      }));
      console.table(rows);return rows;
    },
    playVoice,
    async auditVoice(chars) {
      await loadDefeatManifest();
      const rows=await Promise.all(chars.map(async c=>{
        const results=await Promise.all(VOICE_EVENTS.map(async name=>{
          for(const file of voicePaths(name,c))if(await loadSample(file))return file.includes('/characters/')?'CUSTOM':'OK';
          return 'MISSING';
        }));
        return {character:c.id,pack:packId(c),ready:results.filter(x=>x!=='MISSING').length+'/8',...Object.fromEntries(VOICE_EVENTS.map((name,i)=>[name,results[i]]))};
      }));
      console.table(rows);return rows;
    },
    // Optional deployment check, independent of game state: exactly which role files can decode.
    async audit(chars) {
      const rows = await Promise.all(chars.map(async c=>{
        const results = await Promise.all(EVENTS.map(async name=>{
          for (const file of paths(name,c)) {
            if (await loadSample(file)) return file.includes('/characters/') ? 'CUSTOM' : 'OK';
          }
          return 'FALLBACK';
        }));
        return { character:c.id, pack:packId(c), ready:results.filter(x=>x!=='FALLBACK').length+'/8', ...Object.fromEntries(EVENTS.map((name,i)=>[name,results[i]])) };
      }));
      console.table(rows);return rows;
    },
    play(name,c,options={}) {
      if(muted || document.hidden || (paused && (EVENTS.includes(name)||name==='defeat')))return;
      if(name==='defeat')return playVoice(name,c,options);
      if(name==='go'){
        // Original FIGHT event and timer are untouched. New audio uses the existing SFX and voice buses.
        playAnnouncer('fight');try{if(!playUI('fight-impact',.72)&&sfxVolume>0)synth('go',.45)}catch(_){}
        return;
      }
      // The KO impact belongs to the attacking role; the KO voice is routed explicitly to the victim in fx.js.
      const voiceEnd=name!=='ko' && CORE_VOICE_EVENTS.includes(name)?playVoice(name,c):0;
      if(sfxVolume===0)return {voiceEnd,sfxEnd:0};
      try {
        const level=clamp(options.level??1);
        if(!level || !ensureContext())return;
        const files=paths(name,c), selected=files.find(f=>decoded.has(f)), buffer=decoded.get(selected);
        for(const f of files)if(!decoded.has(f) && !failed.has(f))loadSample(f);
        if(DUCK_MS[name])duck(Math.max(DUCK_MS[name],buffer?Math.min(8000,buffer.duration*1000+100):0));
        if(buffer)playBuffer(buffer,level,sfxBus,0,null,name==='win');else synth(name,level);
        const sfxEnd=buffer?.duration??Math.max(0,...(SOUNDS[name]||[]).map(v=>v[3]+v[5]));
        if(name==='win'){victoryPlays++;lastVictory={character:c?.id,file:selected??'synth',sfxEnd,voiceEnd:voiceEnd||0,at:Date.now()};}
        return {voiceEnd,sfxEnd};
      } catch(e) {}  // 音效失败不得影响战斗
    },
    sync(nextScene,nextPaused,nextLang) {
      const changed=scene!==nextScene, wasPaused=paused;
      if(scene==='fight'&&changed){stopEffects();resetDuck();}
      scene=nextScene;paused=!!nextPaused;lang=nextLang||'zh';syncAudioRoles();
      if(paused&&!wasPaused){stopEffects();resetDuck();}
      if(changed)musicBlocked=false;
      mountControls();updateControls();syncMusic();
    }
  };
  return api;
})();
