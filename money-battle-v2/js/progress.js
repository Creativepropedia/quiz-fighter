// 玩家进度（存在这台设备的 localStorage）：连胜、最高连胜、已解锁角色
// 网址加 ?unlock=all 可以在测试时临时解锁全部角色。
const Progress = (() => {
  const KEY = 'mb-progress-v2', DEV = /[?&]unlock=all/.test(location.search);
  const p = { streak:0, best:0, flawless:false, wins:0, played:0, unlocked:[] };
  try { Object.assign(p, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} };
  const met = u => p.streak >= u.streak && (!u.perfect || p.flawless);
  const breakStreak = () => { if (p.streak || p.flawless) { p.streak = 0; p.flawless = false; save(); } };
  return {
    get: () => p,
    isUnlocked: c => !c.unlock || DEV || p.unlocked.includes(c.id),
    breakStreak,
    // 一场结束：won = 我赢了；flawless = 我这场没答错也没超时。返回这次新解锁的角色。
    record(won, flawless) {
      p.played++;
      if (won) { p.wins++; p.streak++; p.flawless = p.flawless || flawless; p.best = Math.max(p.best, p.streak); }
      else breakStreak();
      const fresh = CHARS.filter(c => c.unlock && !p.unlocked.includes(c.id) && met(c.unlock));
      fresh.forEach(c => p.unlocked.push(c.id)); save(); return fresh;
    },
  };
})();
