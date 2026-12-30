// 通用精灵动画引擎：按 character.json 的 sprite 设定生成每个动作的图层，再按姿势显示。
// 换角色只需要换 characters/<id>/ 里的图片和 json，不用改代码。P2 由 .flip 自动左右镜像（素材一律朝右）。
const Sprite = (() => {
  const url = (c, f) => new URL(`characters/${c.id}/${f}`, document.baseURI).href;
  // V8.5: 120 original source sheets calibrated offline. One scale and one
  // stable stance anchor/floor per sheet, never a per-frame rescale.
  // [cellW,cellH,frames,anchorX,ground,referenceHeight,minX,maxX,minY]
  const geometryTable=Object.freeze({
    "ah-chye":{"idle.png":[230,336,6,121.5,330,240,18,224,58],"dash.png":[253,336,6,120.0,332,240,2,246,89],"punch.png":[344,336,5,187.5,330,265,75,341,65],"kick.png":[415,336,6,225.5,331,286,4,339,27],"special.png":[367,336,10,168.0,332,253,5,365,77],"hit.png":[312,336,3,145.0,332,294,4,252,35],"down.png":[460,336,7,223.5,330,295,5,351,26],"whiff.png":[326,336,4,162.5,330,270,5,317,24],"win.png":[264,336,6,110.5,332,241,2,186,37],"intro.png":[230,336,8,76.5,331,230.5,4,169,87]},
    "penny":{"idle.png":[230,336,6,102.0,330,288,20,184,31],"dash.png":[313,336,6,150.5,332,288,4,247,70],"punch.png":[260,336,5,118.5,330,287,33,255,43],"kick.png":[320,336,6,150.5,332,284,5,237,42],"special.png":[392,336,10,184.5,331,286,82,388,2],"hit.png":[368,336,3,169.0,332,284,4,295,29],"down.png":[381,336,7,200.0,332,289,4,320,19],"whiff.png":[315,336,4,139.75,330,269,5,281,47],"win.png":[254,336,6,106.5,330,250,4,181,20],"intro.png":[418,336,6,183.5,332,289.5,5,289,38]},
    "boss-lim":{"idle.png":[248,336,6,136.5,332,243,13,246,55],"dash.png":[248,336,6,109.5,332,243,4,222,109],"punch.png":[396,336,5,207.0,331,244,103,393,86],"kick.png":[274,336,6,138.0,332,232,3,236,84],"special.png":[346,336,10,175.5,330,241,65,344,82],"hit.png":[247,336,3,115.5,332,248,4,221,82],"down.png":[295,336,7,147.0,332,247,4,245,83],"whiff.png":[250,336,4,125.5,330,232,7,246,74],"win.png":[237,336,6,98.0,330,242,2,183,61],"intro.png":[234,336,8,88.75,330,225.5,3,207,80]},
    "budget-queen":{"idle.png":[230,336,6,109.5,332,252,10,200,76],"dash.png":[376,336,6,184.25,330,252,4,293,78],"punch.png":[238,336,5,117.5,332,252,22,234,73],"kick.png":[314,336,6,149.0,332,251,4,238,72],"special.png":[469,336,10,230.5,332,250,136,465,80],"hit.png":[354,336,3,151.5,332,253,4,264,79],"down.png":[314,336,7,170.5,332,254,5,283,67],"whiff.png":[249,336,4,108.75,330,251,4,227,73],"win.png":[230,336,6,93.5,330,251,18,175,64],"intro.png":[261,336,8,84.75,332,245.0,3,206,79]},
    "scam-buster":{"idle.png":[230,336,6,115.5,332,300,18,211,25],"dash.png":[537,336,6,260.0,334,300,5,395,23],"punch.png":[380,336,5,190.0,332,302,95,378,30],"kick.png":[277,336,6,133.0,332,302,6,273,30],"special.png":[310,336,10,144.0,332,277,58,306,1],"hit.png":[301,336,3,150.0,332,301,4,287,29],"down.png":[344,336,7,186.5,333,299,5,296,29],"whiff.png":[403,336,4,229.5,330,297,106,401,11],"win.png":[230,336,6,107.0,332,303,4,201,23],"intro.png":[230,336,8,100.75,332,279.0,8,200,20]},
    "startup-kid":{"idle.png":[230,336,6,107.0,332,268,7,199,44],"dash.png":[344,336,6,175.25,332,268,4,307,48],"punch.png":[385,336,5,196.5,332,268,95,382,64],"kick.png":[289,336,6,144.5,332,267,2,256,54],"special.png":[234,336,10,104.0,332,235,20,232,15],"hit.png":[262,336,3,128.0,330,268,4,228,62],"down.png":[349,336,7,176.0,332,268,5,288,60],"whiff.png":[373,336,4,188.25,330,266,4,328,45],"win.png":[230,336,6,115.0,332,268,20,210,21],"intro.png":[230,336,8,101.0,332,243.5,17,213,4]},
    "rich-auntie":{"idle.png":[249,336,6,86.0,330,247,4,209,81],"dash.png":[312,336,6,107.75,332,247,2,254,110],"punch.png":[313,336,5,120.0,332,248,15,309,82],"kick.png":[258,336,6,107.0,332,247,4,237,82],"special.png":[330,336,10,130.5,332,246,5,296,54],"hit.png":[346,336,3,129.0,330,231,4,230,99],"down.png":[303,336,7,162.5,332,247,2,255,76],"whiff.png":[321,336,4,159.5,331,246,33,317,75],"win.png":[277,336,6,100.5,330,248,4,180,80],"intro.png":[309,336,8,95.75,332,249.0,4,216,79]},
    "boxing-kangaroo":{"idle.png":[256,336,6,107.5,332,248,4,235,25],"dash.png":[294,336,6,128.0,330,248,2,271,76],"punch.png":[264,336,5,106.5,331,248,14,259,73],"kick.png":[271,336,6,106.0,330,251,4,209,79],"special.png":[230,336,10,79.5,332,218,3,203,5],"hit.png":[338,336,3,139.0,330,265,4,265,65],"down.png":[285,336,7,144.0,332,268,2,256,64],"whiff.png":[254,336,4,111.75,332,251,4,238,68],"win.png":[322,336,6,131.5,332,250,4,226,22],"intro.png":[242,336,8,89.75,332,249,3,185,54]},
    "greedy-bear":{"idle.png":[259,336,6,144.0,332,217,16,255,90],"dash.png":[283,336,6,150.75,332,217,30,281,129],"punch.png":[402,336,5,206.5,332,277,88,398,54],"kick.png":[295,336,6,143.5,330,256,4,279,60],"special.png":[346,336,10,183.0,332,271,44,341,14],"hit.png":[318,336,3,178.5,332,268,19,313,63],"down.png":[280,336,7,136.0,332,219,2,236,109],"whiff.png":[435,336,4,263.5,332,278,112,431,54],"win.png":[230,336,6,105.0,332,264,6,204,46],"intro.png":[297,336,8,146.25,332,265,2,289,61]},
    "mr-worker":{"idle.png":[230,336,6,100.5,332,246,15,192,77],"dash.png":[454,336,6,186.5,332,246,4,329,93],"punch.png":[230,336,5,87.0,330,249,18,222,80],"kick.png":[355,336,6,168.0,331,246,3,254,78],"special.png":[289,336,10,104.0,332,256,19,285,36],"hit.png":[320,336,3,138.0,331,235,4,231,94],"down.png":[296,336,7,159.5,332,241,2,246,91],"whiff.png":[350,336,4,198.75,332,249,79,345,83],"win.png":[231,336,6,80.5,330,251,3,149,59],"intro.png":[231,336,8,82.5,332,250.0,4,183,80]},
    "money-god":{"idle.png":[271,336,6,98.0,330,247,4,186,57],"dash.png":[266,336,6,93.0,332,247,4,219,104],"punch.png":[379,336,5,160.5,332,248,52,375,84],"kick.png":[300,336,6,123.5,332,226,4,228,102],"special.png":[366,336,10,170.5,330,246,51,362,44],"hit.png":[280,336,3,122.5,332,245,4,260,84],"down.png":[283,336,7,138.5,335,248,4,248,87],"whiff.png":[300,336,4,146.25,332,248,24,296,83],"win.png":[232,336,6,97.0,332,273,3,199,3],"intro.png":[304,336,8,117.5,332,248,3,287,46]},
    "mr-million":{"idle.png":[346,336,6,110.5,333,246,3,253,35],"dash.png":[256,336,6,123.75,332,246,5,227,129],"punch.png":[394,336,5,197.5,332,251,79,392,81],"kick.png":[310,336,6,138.5,332,245,21,306,29],"special.png":[337,336,10,153.0,333,255,46,335,10],"hit.png":[384,336,3,171.5,332,250,4,287,82],"down.png":[308,336,7,161.0,333,246,4,256,75],"whiff.png":[321,336,4,170.0,332,247,4,309,84],"win.png":[261,336,6,101.0,332,226,4,241,5],"intro.png":[274,336,8,107.5,332,248,3,234,61]}
  });
  function geometry(c,a){
    const p=geometryTable[c?.id]?.[a?.file];
    if(!p||p[2]!==a.frames)return null;
    const [w,h,n,x,floor,ref,lo,hi,top]=p;
    return {w,h,n,x,floor,ref,lo,hi,top};
  }
  function geometryStyle(g){
    return g?'--mb85-cell-height:'+g.h/g.ref*100+'%;--mb85-anchor:'+(-g.x/g.w*100)+'%;--mb85-cell-bottom:'+((g.floor-g.h)/g.ref*100)+'%;':'';
  }
  // 展示速度倍率：只修改出场、胜利和必杀 KO 的动作；普通战斗速度不变。
  const slow = { intro:2.2, win:2, special:2, launch:2, ko:2 };
  // V7.2 only: cinematicKO opts in; all other poses keep the original timing.
  const finisherSlow = Object.freeze({special:4, launch:4, ko:3.5});
  const aliases = { guard:['idle'], miss:['whiff','miss'], win:['win','victory'], intro:['intro'], special:['special'], launch:['launch'], ko:['ko'] };
  function actionName(c, pose) {
    const actions = c?.sprite?.actions || {}, configured = c?.sprite?.poses?.[pose];
    if (configured && actions[configured]) return configured;
    return (aliases[pose] || [pose]).find(n => actions[n]);
  }
  function rate(c, name) {
    const p = Object.keys(slow).find(p => actionName(c, p) === name);
    return p ? slow[p] : 1;
  }
  // 平局使用独立的 Whiff 图层，完全不经过普通答错时的 miss 映射。
  const DRAW_MS = 1600;
  const drawLoaded = new WeakMap(), drawPromises = new WeakMap(), preloadPromises = new WeakMap();
  const validDraw = a => a && typeof a.file === 'string' && a.file.length && Number.isInteger(a.frames) && a.frames >= 1 && Number(a.ratio) > 0;
  const isWhiffFile = f => /(?:^|\/)(whiff|miss|wrong|draw)\.(png|webp|gif|jpe?g)$/i.test(f || '');
  function declaredDraw(c) {
    const actions = c?.sprite?.actions || {}, poses = c?.sprite?.poses || {};
    const entries = Object.entries(actions);
    // 标准动作名优先：即使某角色把 miss 错绑到 idle，也不影响平局。
    const named = ['whiff','draw','miss','wrong'].flatMap(n => entries.filter(([k]) => k.toLowerCase() === n));
    const byFile = entries.filter(([,a]) => isWhiffFile(a?.file));
    const reserved = /^(idle|guard|dash|punch|jab|kick|hit|hurt|launch|down|ko|win|victory|intro|special)$/i;
    const mapped = [poses.whiff, poses.miss, poses.draw].filter(n => n && !reserved.test(n) && ![poses.guard,poses.jab,poses.kick,poses.hurt,poses.win,poses.ko,poses.special,poses.intro,poses.dash,poses.launch].includes(n)).map(n => [n,actions[n]]);
    return [...named, ...byFile, ...mapped].find(([,a]) => validDraw(a) && !reserved.test(a.file.split('/').pop().replace(/\.[^.]+$/, '')))?.[1] || null;
  }
  function drawAction(c) { return drawLoaded.has(c) ? drawLoaded.get(c) : declaredDraw(c); }
  function probe(c, file) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img); img.onerror = () => resolve(null);
      img.src = url(c, file);
    });
  }
  // 倒数时仅检查本场角色；缺少配置但已有标准 whiff.png 时，按约定的 4 帧自动补齐。
  function prepareDraw(c) {
    if (!c?.sprite) return Promise.resolve(null);
    if (drawPromises.has(c)) return drawPromises.get(c);
    const pending = (async () => {
      const a = declaredDraw(c);
      if (a) {
        const img = await probe(c, a.file);
        if (img) {
          const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / a.frames / img.naturalHeight : a.ratio;
          const ready = { ...a, ratio };
          drawLoaded.set(c, ready); return ready;
        }
      }
      if (a?.file !== 'whiff.png') {
        const img = await probe(c, 'whiff.png');
        if (img?.naturalWidth && img?.naturalHeight) {
          const ready = { file:'whiff.png', frames:4, ratio:img.naturalWidth / 4 / img.naturalHeight, dur:DRAW_MS/1000, mode:'once' };
          drawLoaded.set(c, ready); return ready;
        }
      }
      drawLoaded.set(c, null); return null;
    })();
    drawPromises.set(c, pending); return pending;
  }
  function layer(c, name, a, posesOverride) {
    const g=geometry(c,a), N = a.frames, nativeRatio = g ? g.w/g.h : (window.MoneyBattleMobile?.frameRatio(c, a) ?? a.ratio), cnt = a.count || N, from = a.from || 0, mode = a.mode || 'once';
    const poses = posesOverride ?? [...new Set([...Object.keys(c.sprite.poses || {}), ...Object.keys(aliases)])].filter(p => actionName(c, p) === name).join(' ');
    const x0 = -from / N * 100, x1 = -(from + cnt - (mode === 'loop' ? 0 : 1)) / N * 100;
    return `<div class="act${g ? ' mb85-layer' : ''} m-${mode}${name === 'idle' ? ' on' : ''}" data-a="${name}" data-p="${poses}" style="${geometryStyle(g)}--r:${a.ratio};--mb-native-r:${nativeRatio};--N:${N};--cnt:${cnt};--dur:${a.dur * rate(c, name)}s;--from:${x0}%;--to:${x1}%;--src:url(${url(c, a.file)})"><i class="sprs"></i></div>`;
  }
  return {
    geometry,
    auditSizing(chars=typeof CHARS==='undefined'?[]:CHARS) {
      const rows=chars.map(c=>({id:c.id,actions:Object.entries(c.sprite?.actions||{}).map(([action,a])=>({action,file:a.file,ref:geometry(c,a)?.ref??null,mapped:!!geometry(c,a)}))}));
      return {version:'8.5.0',roles:rows.length,sheets:Object.values(geometryTable).reduce((n,r)=>n+Object.keys(r).length,0),actions:rows.flatMap(r=>r.actions).length,mapped:rows.flatMap(r=>r.actions).filter(a=>a.mapped).length,rows};
    },
    duration(c, pose, finisher=false) {
      if (pose === 'draw') return drawAction(c) ? DRAW_MS : 0;
      const name = actionName(c, pose), a = c?.sprite?.actions?.[name];
      return a ? Math.round((Number(a.dur) || 0) * (finisher && finisherSlow[pose] || rate(c, name)) * 1000) : 0;
    },
    html: (c, flip) => `<div class="art sprw${geometry(c,c.sprite.actions.idle)?' mb85-sized':''}${flip ? ' flip' : ''}" data-role="${c.id}" style="--h:${c.sprite.scale * 100}%">${Object.entries(c.sprite.actions).map(([n, a]) => layer(c, n, a)).join('')}</div>`,
    portrait: c => `<img class="portrait" src="${url(c, 'portrait.png')}" alt="" draggable="false">`,
    // 显示某个姿势对应的动作；每次都重新开始播放
    show(f, pose, durationMs=0) {
      const w = f.querySelector('.sprw'); if (!w) return;
      const t = w.querySelector(`.act[data-p~="${pose}"]`) || w.querySelector('.act[data-a="idle"]');
      w.querySelectorAll('.act.on').forEach(x => {
        x.classList.remove('on');
        const strip=x.querySelector('.sprs');
        if(strip?.style.animationDuration)strip.style.animationDuration='';
      });
      if(t && durationMs>0){const strip=t.querySelector('.sprs');if(strip)strip.style.animationDuration=durationMs+'ms';}
      void w.offsetWidth; if (t) t.classList.add('on');
    },
    // 平局结算：每个角色都使用独立图层，以统一 1.6 秒从头播放一次，停在最后帧。
    showDraw(f, c) {
      const w = f.querySelector('.sprw'), a = drawAction(c);
      if (!w || !a) {
        console.warn('[Money Battle] Whiff 素材缺失或无法加载:', c?.id);
        this.show(f, 'guard'); return false;
      }
      const old = w.querySelector('.act[data-a="__draw_whiff"]');
      if (old) old.remove();
      w.insertAdjacentHTML('beforeend', layer(c, '__draw_whiff', { ...a, dur:DRAW_MS/1000, mode:'once' }, 'draw'));
      const target = w.querySelector('.act[data-a="__draw_whiff"]');
      if (!target) return false;
      w.querySelectorAll('.act.on').forEach(x => x.classList.remove('on'));
      void w.offsetWidth; target.classList.add('on'); return true;
    },
    // 可选：通过 window.__game.Sprite.auditDraw(window.__game.CHARS) 检查全部角色的平局素材。
    async auditDraw(chars) {
      const rows = await Promise.all(chars.map(async c => {
        const a = await prepareDraw(c);
        return { character:c.id, file:a?.file || '未找到', frames:a?.frames ?? 0, status:a ? 'OK' : '缺少/无法加载 Whiff' };
      }));
      console.table(rows); return rows;
    },
    // 只预加载这个角色的动作图（开战倒数时调用）
    preload(c,options=null) {
      if (!c?.sprite) return Promise.resolve();
      const valid=typeof options?.valid==='function'?options.valid:null;
      const existing=preloadPromises.get(c);
      // A confirmed battle upgrades speculative work; only obsolete queued work can stop.
      if(existing){if(!valid)existing.valid=null;else if(existing.valid)existing.valid=valid;return existing.promise}
      const first=['intro','idle','punch','kick'].map(k=>c.sprite.actions[k]?.file).filter(Boolean);
      const files = [...new Set([...first,...Object.values(c.sprite.actions).map(a => a.file)])];
      const record={valid,promise:null};
      const pending=(async()=>{
        let ok=true;
        for(let n=0;n<files.length;n+=3){
          if(record.valid&&!record.valid()){ok=false;break}
          const batch=await Promise.all(files.slice(n,n+3).map(f=>new Promise(r=>{
            const i=new Image();i.decoding='async';i.onload=()=>r(true);i.onerror=()=>r(false);i.src=url(c,f);
          })));
          if(batch.includes(false))ok=false;
        }
        if(!record.valid||record.valid())await prepareDraw(c);
        else ok=false;
        if(!ok&&preloadPromises.get(c)===record)preloadPromises.delete(c);
      })();
      record.promise=pending;preloadPromises.set(c,record);return pending;
    },

  };
})();
