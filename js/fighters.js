function hairSVG(c) {
  const { dark, accent } = c;
  return [
    [`<path class="tails" d="M66 34 q-22 2 -38 14 M66 37 q-18 10 -28 26" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/>`, ''],
    [`<path d="M62 24 L64 4 L74 16 L82 -2 L92 15 L102 2 L106 24 Z" fill="${dark}"/>`, ''],
    ['', `<path d="M62 28 Q62 6 84 6 Q106 6 106 28 Z" fill="${accent}"/><rect x="96" y="22" width="26" height="7" rx="3.5" fill="${accent}"/>`],
    [`<circle cx="66" cy="14" r="10" fill="${dark}"/><circle cx="104" cy="14" r="10" fill="${dark}"/>`, `<path d="M64 26 Q84 8 106 26 L106 20 Q84 4 64 20 Z" fill="${dark}"/>`],
    ['', `<path d="M72 18 L76 -4 L84 12 L90 -6 L98 12 L102 0 L104 18 Z" fill="${accent}"/>`],
    ['', `<line x1="84" y1="16" x2="84" y2="4" stroke="${dark}" stroke-width="4"/><circle cx="84" cy="2" r="6" fill="#ffc83d"/>`],
  ][c.hair];
}
function fighterSVG(c, flip, view) {
  if (c.sprite) return view ? Sprite.portrait(c) : Sprite.html(c, flip);   // 有素材的角色用精灵图，没有的用下面的占位机器人
  const { main, dark, accent } = c, [pre, post] = hairSVG(c);
  return `<svg class="art" viewBox="${view || '0 0 160 200'}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g${flip ? ' transform="translate(160 0) scale(-1 1)"' : ''}>
  <ellipse cx="82" cy="196" rx="46" ry="5" fill="#000" opacity=".4"/>
  <g class="bob"><g class="part rig" style="transform-origin:82px 196px">
    <g class="part armB" style="transform-origin:68px 72px"><rect x="66" y="65" width="42" height="14" rx="7" fill="${dark}"/><circle cx="112" cy="72" r="10" fill="${dark}" stroke="#0b0a1f" stroke-width="2"/></g>
    <g class="part legB" style="transform-origin:72px 124px"><rect x="63" y="120" width="18" height="66" rx="9" fill="${dark}"/><rect x="62" y="183" width="30" height="11" rx="5" fill="#14122a"/></g>
    <g class="part legF" style="transform-origin:94px 124px"><rect x="85" y="120" width="18" height="66" rx="9" fill="${main}"/><rect x="85" y="148" width="18" height="9" fill="${dark}"/><rect x="84" y="183" width="30" height="11" rx="5" fill="#14122a"/></g>
    <g class="part torso" style="transform-origin:84px 124px"><path d="M58 62 Q84 52 110 62 L104 126 L64 126 Z" fill="${main}"/><path d="M84 60 L84 112" stroke="${dark}" stroke-width="3" opacity=".5"/><rect x="62" y="112" width="44" height="12" rx="4" fill="#14122a"/><rect x="80" y="113" width="10" height="10" rx="2" fill="${accent}"/><circle cx="94" cy="86" r="11" fill="#ffc83d" stroke="#c98a00" stroke-width="3"/><circle cx="94" cy="86" r="5" fill="none" stroke="#c98a00" stroke-width="2"/><ellipse cx="62" cy="66" rx="11" ry="8" fill="${dark}"/></g>
    <g class="part head" style="transform-origin:84px 58px">${pre}<rect x="64" y="16" width="42" height="42" rx="14" fill="${main}"/><rect x="64" y="28" width="42" height="8" fill="${accent}"/><rect x="84" y="40" width="26" height="10" rx="5" fill="#0b0a1f"/><rect x="93" y="42.5" width="14" height="5" rx="2.5" fill="#bff6ff"/>${post}</g>
    <g class="part armF" style="transform-origin:104px 72px"><ellipse cx="104" cy="66" rx="13" ry="9" fill="${accent}"/><rect x="104" y="65" width="42" height="14" rx="7" fill="${main}"/><circle cx="148" cy="72" r="12" fill="${accent}" stroke="${dark}" stroke-width="3"/></g>
  </g></g></g></svg>`;
}
function mountFighters() {
  for (const t of TEAMS) {
    const f = fighter(t); f.querySelector('.art')?.remove();
    f.insertAdjacentHTML('beforeend', fighterSVG(CHARS[S.chars[t]], t === 'R'));
    f.classList.toggle('alt', t === 'R' && S.chars.R === S.chars.L);
  }
}
