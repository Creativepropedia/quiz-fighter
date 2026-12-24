const TEAMS = ['L','R'], LETTER = ['A','B','C'];
const other = t => t === 'L' ? 'R' : 'L';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fighter = t => $('#f-' + t), stage = () => $('#stage');
const makeTeam = () => ({ index:0, selected:null, status:'active', result:null, deadline:0, remaining:CONFIG.TIME, advanceAt:0, token:0, answered:0 });
const CHARS = [];   // 由 js/roster.js 从 characters/ 读取
const S = {
  screen:'menu', spectator:false, lang:'zh', online:false, me:null, id:(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2,10)), name:'', room:'', joinedAt:0, joinMsg:'',
  peers:Object.create(null), pick:{ L:{ c:0, ready:false }, R:{ c:1, ready:false } }, names:{ L:'P1', R:'P2' }, chars:{ L:0, R:1 },
  starting:false, countdown:0, cdTimer:null, helloTimer:null,
  phase:'idle', order:[], hp:{ L:CONFIG.HP, R:CONFIG.HP }, teams:{ L:makeTeam(), R:makeTeam() }, winner:null, resultReady:false, stats:{ L:{ bad:0 }, R:{ bad:0 } }, unlockedNow:[], perfectNow:false,
  paused:null, pausedBy:'', pausedAt:0, pausedAnims:[], tickTimer:null, fxTimers:[], finishTimer:null,
};
const mine = t => !S.online || t === S.me;
const viewer = t => mine(t) || S.spectator;      // 这一边的作答面板是否显示（老师观战时两边都显示）
const armedAt = {};
const isArmed = k => Date.now() - (armedAt[k] || 0) < 3000;
function armed(k) { if (isArmed(k)) { armedAt[k] = 0; return true; } armedAt[k] = Date.now(); setTimeout(render, 3100); render(); return false; }
// V2: S.order stores complete questions, not just indices. P1 supplies this deck.
const newOrder = () => QuestionEngine.create(CONFIG.ROUNDS);
function installOrder(deck) {
  if (!QuestionEngine.isDeck(deck)) return false;
  // Only carry known, validated data; discard unexpected nested properties.
  S.order = deck.map(q=>({id:q.id,family:q.family,c:q.c,d:q.d,a:q.a,
    zh:{q:q.zh.q,o:q.zh.o.slice(),e:q.zh.e},en:{q:q.en.q,o:q.en.o.slice(),e:q.en.e}}));
  if (!S.spectator) QuestionEngine.remember(S.order);
  return true;
}
function getQuestion(t) { return S.order[S.teams[t].index] || null; }
let questionVersionWarned = false;
function warnQuestionVersion() {
  if (questionVersionWarned) return;
  questionVersionWarned = true;
  alert(S.lang === 'zh' ? '题库或游戏版本不一致。请所有玩家和老师刷新游戏，使用同一最新版后重新进房。' : 'Question-bank or game versions differ. All players and the teacher should refresh to the latest game and rejoin.');
}
function go(screen) { S.screen = screen; render(); }
