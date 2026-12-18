# Money Battle V2（理财对战）

两队理财问答对战：答对就攻击对方。支持同屏对战和两台设备联机（Supabase）。

## 怎么打开
必须通过网址打开（GitHub Pages 即可），不能直接双击 `index.html`，因为游戏要读取角色文件夹。
本机测试：在这个文件夹里运行 `python3 -m http.server 8000`，再打开 http://localhost:8000 。

## 文件夹
```
index.html            页面骨架
css/                  style.css 版面和占位角色；sprite.css 通用精灵动画
data/questions.js     理财题库（中英文）
js/config.js          游戏数值 + Supabase 网址和 key
js/i18n.js            界面中英文文字
js/state.js           全局状态
js/roster.js          读取角色名册
js/storage.js         玩家数据读写（游客模式 = 内存；以后接 Supabase 登录）
js/progress.js        连胜和解锁规则
js/audio.js           音效
js/sprite-engine.js   通用精灵动画引擎
js/net.js             联机
js/game.js            选角、战斗规则、暂停
js/fx.js              攻击动画和特效
js/fighters.js        占位机器人角色
js/render.js          画面更新
js/input.js           按键和触控
js/main.js            启动
characters/           每个角色一个文件夹 + roster.json（顺序和解锁条件）
sounds/               音效说明
tools/make-sprites.py 把原始动作条处理成游戏用的素材
```

## 加一个新角色
1. 新建 `characters/<id>/`，放进 `character.json`（可以复制 `ah-chye` 的）。
2. 没有素材时，`"sprite": null`，游戏会用 `palette` 的颜色画占位机器人。
3. 有素材时，用 `tools/make-sprites.py` 生成动作图，或自己把图放进去并在 `character.json` 的 `sprite` 里写好。
   - 动作条：洋红底 10 张，idle(6) dash(6) punch(5) kick(6) special(10) hit(3) down(7) whiff(4) win(6) intro(8)。每张的 `scale` = idle 站立帧高度 ÷ 该图站立帧高度；帧连在一起（如火球）用 `cuts` 手动切线。
   - 头像：每个角色有一张设定图（`<名字>_Pixel_Sprite_Sheet.png`，下排是大头照）。在 spec 里写 `"portrait": {"file": "设定图.png", "box": [x0,y0,x1,y1]}`，从中切出 210×168 的头像（头发要完整）。没写 `portrait` 时才会从待机第一帧切。
4. 把 `<id>` 加到 `characters/roster.json`。顺序就是选角页的顺序，不要改已有角色的顺序（联机时两台设备按顺序编号）。

## 数值（js/config.js）
`HP` 每人血量 100；`DMG` 每次答对的伤害 10；`ROUNDS` 每场题数 15；`TIME` 每题 20 秒。
现在 15 题里要答对 10 题才能 K.O.，所以多数比赛会打满 15 题，用血量比胜负。想更快或更久，改这几个数就行。

## 老师观战（投影到电视）
主选单点「老师观战」，输入和学生一样的房间密码（名字可不填）。老师不占玩家位置，也不影响连胜：
- 选角页：看到两位学生的名字和所选角色。
- 战斗：左右两边的题目、倒数、血量、战斗动画都显示；锁定答案后才显示他选了哪一项；两边都答完才亮出正确答案。
- 一局结束后学生回到选角，老师画面会自动跟着回去；中途进来的老师会自动同步当前战况。
- 老师只有「回主选单」，不能暂停或操作。

## 玩家数据与解锁规则
- 所有玩家数据的读写都在 `js/storage.js`。现在是游客模式：只存在内存，刷新页面就清零。以后接 Supabase 登录，只改这个文件。
- 玩家：联机时是自己这一侧；同屏对战时是 P1（左边）。
- 赢一场连胜 +1；输、或比赛中途退出（含「重开本局」）连胜清零；平局不算输赢，连胜不变。
- 满分：这一场没有答错、没有超时。结算时显示 PERFECT! 并累计满分次数。
- 财神爷：10 连胜。百万哥：10 连胜，并且这 10 场里至少有一场满分。解锁后本次会话内一直保留。
- 条件写在 `characters/roster.json`：`"unlock": {"streak": 10}` 或 `{"streak": 10, "perfect": true}`。
- 测试时网址后面加 `?unlock=all` 可以临时解锁全部。

## 联机设置
`js/config.js` 里的 `ONLINE.SUPABASE_URL` 和 `SUPABASE_KEY` 只能放 Publishable / anon key。绝对不要放 secret 或 service_role key。
