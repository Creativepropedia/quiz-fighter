# sounds

游戏默认用代码合成音效（`js/audio.js`），不需要任何音频文件。

想换成真实音频：
1. 把音频文件放进某个角色的文件夹，例如 `characters/ah-chye/special.mp3`。
2. 在该角色的 `character.json` 里写上：
   ```json
   "sfx": { "special": "special.mp3", "hit": "hit.mp3", "win": "win.mp3" }
   ```
3. 事件名：`click` `lock` `count` `go` `hit` `special` `wrong` `ko` `win`。
   - `hit`、`special`、`win` 用的是出招者/胜利者的角色文件；其余事件用合成音效。

`sounds/` 这个文件夹留给以后放通用的背景音乐和共用音效。
