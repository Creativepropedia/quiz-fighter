// 音效：默认用 WebAudio 合成。角色的 character.json 里 "sfx" 写了文件名时，优先播放 characters/<id>/ 下的音频文件。
// 事件名：click lock count go hit special wrong ko win
const Sfx = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, muted = false;
  try { muted = localStorage.getItem('mb-mute') === '1'; } catch (e) {}
  // [波形, 起始频率, 结束频率, 时长, 音量, 延迟]；noise 是噪音
  const SOUNDS = {
    click:   [['square', 660, 440, .06, .07, 0]],
    lock:    [['triangle', 330, 660, .12, .16, 0]],
    count:   [['square', 440, 440, .12, .12, 0]],
    go:      [['sawtooth', 330, 880, .35, .16, 0]],
    hit:     [['square', 220, 70, .18, .22, 0], ['noise', 0, 0, .12, .2, 0]],
    special: [['sawtooth', 200, 900, .4, .18, 0], ['square', 900, 300, .25, .18, .25], ['noise', 0, 0, .3, .22, .3]],
    wrong:   [['sawtooth', 300, 120, .3, .16, 0]],
    ko:      [['square', 400, 60, .7, .25, 0], ['noise', 0, 0, .5, .28, 0]],
    win:     [['square', 523, 523, .12, .16, 0], ['square', 659, 659, .12, .16, .12], ['square', 784, 784, .12, .16, .24], ['square', 1047, 1047, .3, .16, .36]],
  };
  function synth(name) {
    if (!AC) return; ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
    for (const [type, f0, f1, dur, vol, delay] of SOUNDS[name] || []) {
      const t0 = ctx.currentTime + delay, g = ctx.createGain(); g.connect(ctx.destination);
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
      let src;
      if (type === 'noise') {
        const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        src = ctx.createBufferSource(); src.buffer = buf;
      } else {
        src = ctx.createOscillator(); src.type = type;
        src.frequency.setValueAtTime(f0, t0); src.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      }
      src.connect(g); src.start(t0); src.stop(t0 + dur);
    }
  }
  return {
    muted: () => muted,
    toggle() { muted = !muted; try { localStorage.setItem('mb-mute', muted ? '1' : '0'); } catch (e) {} },
    play(name, c) {
      if (muted) return;
      try {
        const file = c && c.sfx && c.sfx[name];
        if (file) { new Audio(`characters/${c.id}/${file}`).play().catch(() => synth(name)); return; }
        synth(name);
      } catch (e) {}
    },
  };
})();
