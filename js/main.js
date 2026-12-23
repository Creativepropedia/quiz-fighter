// 启动：读取角色名册，生成面板，显示主选单
(async function boot() {
  try { await loadRoster(); await Store.init(); await Progress.init(); }
  catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="bootErr">读取角色资料失败。请通过网址打开（例如 GitHub Pages），不能直接双击 index.html。</div>'); return; }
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
  window.__game = { S, CONFIG, CHARS, BANK, ONLINE, Sprite, Progress, Sfx, choose, lock, pick, ready, pauseGame, resumeGame, roster, oppPeer, sendHello };
  render();
})();
