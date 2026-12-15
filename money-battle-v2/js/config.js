const CONFIG = { HP:100, DMG:20, TIME:20, ROUNDS:10, FEEDBACK_MS:1450, COUNTDOWN:3, PEER_TTL:7000, PROGRESS_LOCAL:false }   // PROGRESS_LOCAL：同屏对战是否也计入 P1 的连胜（默认只算联机）;
// 联机：填入你的 Supabase 项目网址和 anon key（Project Settings → API）。留空时只能在同一浏览器的两个分页里测试。
const ONLINE = { SUPABASE_URL:'https://nwhguesfzjphlswihkeb.supabase.co', SUPABASE_KEY:'sb_publishable_5cvfkk8Ku8SFFawuhHEvFA_6C8vBeyh', LIB:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.86.2/dist/umd/supabase.js' };
