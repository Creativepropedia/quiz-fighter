const TEAMS = ['L','R'], LETTER = ['A','B','C'];
const other = t => t === 'L' ? 'R' : 'L';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fighter = t => $('#f-' + t), stage = () => $('#stage');
const makeTeam = () => ({ index:0, selected:null, status:'active', result:null, deadline:0, remaining:CONFIG.TIME, advanceAt:0, token:0, answered:0 });
const CHARS = [];   // 由 js/roster.js 从 characters/ 读取
const S = {
  screen:'menu', spectator:false, lang:'zh', online:false, me:null, id:Math.random().toString(36).slice(2,10), name:'', room:'', joinedAt:0, joinMsg:'',
  peers:{}, pick:{ L:{ c:0, ready:false }, R:{ c:1, ready:false } }, names:{ L:'P1', R:'P2' }, chars:{ L:0, R:1 },
  starting:false, countdown:0, cdTimer:null, helloTimer:null,
  phase:'idle', order:[], hp:{ L:CONFIG.HP, R:CONFIG.HP }, teams:{ L:makeTeam(), R:makeTeam() }, winner:null, resultReady:false, stats:{ L:{ bad:0 }, R:{ bad:0 } }, unlockedNow:[], perfectNow:false,
  paused:null, pausedBy:'', pausedAt:0, pausedAnims:[], tickTimer:null, fxTimers:[], finishTimer:null,
};
const mine = t => !S.online || t === S.me;
const viewer = t => mine(t) || S.spectator;      // 这一边的作答面板是否显示（老师观战时两边都显示）
const armedAt = {};
const isArmed = k => Date.now() - (armedAt[k] || 0) < 3000;
function armed(k) { if (isArmed(k)) { armedAt[k] = 0; return true; } armedAt[k] = Date.now(); setTimeout(render, 3100); render(); return false; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const newOrder = () => shuffle(BANK.map((_, i) => i)).slice(0, Math.min(CONFIG.ROUNDS, BANK.length));
function getQuestion(t) { const tm = S.teams[t]; return tm.index < S.order.length ? BANK[S.order[tm.index]] : null; }
function go(screen) { S.screen = screen; render(); }
