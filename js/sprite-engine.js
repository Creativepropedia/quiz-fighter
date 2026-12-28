// 通用精灵动画引擎：按 character.json 的 sprite 设定生成每个动作的图层，再按姿势显示。
// 换角色只需要换 characters/<id>/ 里的图片和 json，不用改代码。P2 由 .flip 自动左右镜像（素材一律朝右）。
const Sprite = (() => {
  const url = (c, f) => new URL(`characters/${c.id}/${f}`, document.baseURI).href;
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
    const N = a.frames, nativeRatio = window.MoneyBattleMobile?.frameRatio(c, a) ?? a.ratio, cnt = a.count || N, from = a.from || 0, mode = a.mode || 'once';
    const poses = posesOverride ?? [...new Set([...Object.keys(c.sprite.poses || {}), ...Object.keys(aliases)])].filter(p => actionName(c, p) === name).join(' ');
    const x0 = -from / N * 100, x1 = -(from + cnt - (mode === 'loop' ? 0 : 1)) / N * 100;
    return `<div class="act m-${mode}${name === 'idle' ? ' on' : ''}" data-a="${name}" data-p="${poses}" style="--r:${a.ratio};--mb-native-r:${nativeRatio};--N:${N};--cnt:${cnt};--dur:${a.dur * rate(c, name)}s;--from:${x0}%;--to:${x1}%;--src:url(${url(c, a.file)})"><i class="sprs"></i></div>`;
  }
  return {
    duration(c, pose, finisher=false) {
      if (pose === 'draw') return drawAction(c) ? DRAW_MS : 0;
      const name = actionName(c, pose), a = c?.sprite?.actions?.[name];
      return a ? Math.round((Number(a.dur) || 0) * (finisher && finisherSlow[pose] || rate(c, name)) * 1000) : 0;
    },
    html: (c, flip) => `<div class="art sprw${flip ? ' flip' : ''}" style="--h:${c.sprite.scale * 100}%">${Object.entries(c.sprite.actions).map(([n, a]) => layer(c, n, a)).join('')}</div>`,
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
