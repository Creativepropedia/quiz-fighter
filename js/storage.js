// 玩家数据的读写，全部集中在这一个文件。
// 现在是「游客模式」：只存在页面内存里，刷新或关闭页面就清零（不使用 localStorage）。
// 以后接 Supabase Auth（Google 登录）时，只要改这里：isLoggedIn() 返回真实登录状态，
// init() 在登录后把云端数据读进 cache，save() 在登录时把数据写到云端；game.js / progress.js 都不用动。
const Store = (() => {
  let cache = null;
  return {
    isLoggedIn: () => false,
    async init() { /* 登录后：cache = await 从云端读取玩家数据 */ },
    async load() { return cache; },                       // 没有数据时返回 null
    save(data) { cache = JSON.parse(JSON.stringify(data)); /* 登录后：同时写到云端 */ },
  };
})();
