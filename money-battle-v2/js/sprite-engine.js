// 通用精灵动画引擎：按 character.json 的 sprite 设定生成每个动作的图层，再按姿势显示。
// 换角色只需要换 characters/<id>/ 里的图片和 json，不用改代码。P2 由 .flip 自动左右镜像（素材一律朝右）。
const Sprite = (() => {
  const url = (c, f) => new URL(`characters/${c.id}/${f}`, document.baseURI).href;
  function layer(c, name, a) {
    const N = a.frames, cnt = a.count || N, from = a.from || 0, mode = a.mode || 'once';
    const poses = Object.keys(c.sprite.poses).filter(p => c.sprite.poses[p] === name).join(' ');
    const x0 = -from / N * 100, x1 = -(from + cnt - (mode === 'loop' ? 0 : 1)) / N * 100;
    return `<div class="act m-${mode}${name === 'idle' ? ' on' : ''}" data-a="${name}" data-p="${poses}" style="--r:${a.ratio};--N:${N};--cnt:${cnt};--dur:${a.dur}s;--from:${x0}%;--to:${x1}%;--src:url(${url(c, a.file)})"><i class="sprs"></i></div>`;
  }
  return {
    html: (c, flip) => `<div class="art sprw${flip ? ' flip' : ''}" style="--h:${c.sprite.scale * 100}%">${Object.entries(c.sprite.actions).map(([n, a]) => layer(c, n, a)).join('')}</div>`,
    portrait: c => `<img class="portrait" src="${url(c, 'portrait.png')}" alt="" draggable="false">`,
    // 显示某个姿势对应的动作；每次都重新开始播放
    show(f, pose) {
      const w = f.querySelector('.sprw'); if (!w) return;
      const t = w.querySelector(`.act[data-p~="${pose}"]`) || w.querySelector('.act[data-a="idle"]');
      w.querySelectorAll('.act.on').forEach(x => x.classList.remove('on'));
      void w.offsetWidth; t.classList.add('on');
    },
    // 只预加载这个角色的动作图（开战倒数时调用）
    preload(c) {
      if (!c.sprite) return Promise.resolve();
      const files = [...new Set(Object.values(c.sprite.actions).map(a => a.file))];
      return Promise.all(files.map(f => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = url(c, f); })));
    },
  };
})();
