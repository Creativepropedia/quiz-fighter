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
js/progress.js        连胜和解锁（存在本机）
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
4. 把 `<id>` 加到 `characters/roster.json`。顺序就是选角页的顺序，不要改已有角色的顺序（联机时两台设备按顺序编号）。

## 解锁规则
在 `characters/roster.json` 里：
- `"unlock": {"streak": 10}`：联机 10 连胜。
- `"unlock": {"streak": 10, "perfect": true}`：10 连胜，并且这 10 场里至少有一场全程没答错、没超时。
- 连胜只算联机对战；输、平手、中途退出都会清零。已解锁的角色不会再被锁回去。
- 想让同屏对战也算 P1 的连胜：`js/config.js` 里把 `PROGRESS_LOCAL` 改成 `true`。
- 测试时网址后面加 `?unlock=all` 可以临时解锁全部。

## 联机设置
`js/config.js` 里的 `ONLINE.SUPABASE_URL` 和 `SUPABASE_KEY` 只能放 Publishable / anon key。绝对不要放 secret 或 service_role key。
