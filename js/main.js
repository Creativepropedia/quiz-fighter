// 启动：读取角色名册，生成面板，显示主选单
(async function boot() {
  // Progress has two compatible implementations: the legacy version is
  // initialized synchronously from localStorage; the newer version exposes init().
  // Never overwrite/reset player progress just to initialize the menu.
  let step = '角色资料';
  try {
    await loadRoster();
    step = '玩家储存'; if (typeof Store.init === 'function') await Store.init();
    step = '游戏进度'; if (typeof Progress.init === 'function') await Progress.init();
  } catch (e) {
    console.error('[Money Battle] startup failed at ' + step, e);
    const msg = document.createElement('div');
    msg.className = 'bootErr';
    msg.textContent = '游戏初始化失败：' + step + '。请刷新页面；若仍失败，请检查 Console 的 startup failed 信息。';
    document.body.appendChild(msg);
    return;
  }
  // 面板是同一个模板生成的，左右各一份
  for (const t of TEAMS) {
    $('#bottom').insertAdjacentHTML('beforeend', `<section class="pad" id="pad-${t}" hidden>
      <div class="mb-pad-scroll"><div class="padhead"><b>${t === 'L' ? 'P1' : 'P2'}</b><span class="progress"></span><span class="cat"></span></div>
      <p class="q"></p>
      <div class="opts">${[0, 1, 2].map(i => `<button class="opt" data-act="choose" data-team="${t}" data-i="${i}"><b>${LETTER[i]}</b><span></span></button>`).join('')}</div>
      <div class="feedback" aria-live="polite"></div></div>
      <button class="lock" data-act="lock" data-team="${t}"></button></section>`);
    $('#selmid').insertAdjacentHTML(t === 'L' ? 'beforebegin' : 'afterend', `<div class="sel ${t}" id="sel-${t}">
      <div class="selname"><span class="pn"></span><span class="pname"></span></div>
      <div class="selprev"><div class="pv"></div><div class="cname"></div><div class="cmove"></div><div class="cquote"></div></div>
      <div class="selgrid">${CHARS.map((c, i) => `<button class="tile" data-act="pick" data-team="${t}" data-c="${i}">${fighterSVG(c, false, '44 -8 80 80')}<span class="tn"></span></button>`).join('')}</div>
      <button class="rdy" data-act="ready" data-team="${t}"></button></div>`);
  }
  $('#bottom').insertBefore($('#pad-L'), $('#bottom').firstChild);
  try { $('#nameIn').value = localStorage.getItem('mb-name') || ''; } catch (e) {}
  window.__game = { S, CONFIG, CHARS, Sprite, Progress:Object.freeze({get:Progress.get,isUnlocked:Progress.isUnlocked}), Match:Object.freeze({VERSION:Match.VERSION,audit:Match.audit,snapshot:Match.snapshot,round:Match.round,point:Match.point,doublePerfect:Match.doublePerfect}), Sfx, Security:Object.freeze({audit:SecurityGuard.audit}), Room:Object.freeze({audit:RoomAccess.audit}) };
  render();
})();
