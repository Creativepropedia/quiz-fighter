// 角色名册：characters/roster.json 决定顺序和解锁条件，每个角色的资料在自己的 character.json
async function loadRoster() {
  const get = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); };
  const list = (await get('characters/roster.json')).characters;
  const chars = await Promise.all(list.map(async e => ({ ...(await get(`characters/${e.id}/character.json`)), id:e.id, unlock:e.unlock || null })));
  CHARS.length = 0;
  chars.forEach(c => CHARS.push({ ...c, ...c.palette }));   // palette 只给没有素材的占位机器人用
}
