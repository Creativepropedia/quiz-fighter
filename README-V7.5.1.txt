MONEY BATTLE — V7.5.1 CLIENT SECURITY HARDENING
================================================

这是增量升级，不是完整仓库，也不需要付费服务。
以 V7.4.1 为基础，保留 V6.1 进入画面、12 个角色、6 个场景、
三局两胜、平局重赛、原有音频和 VFX、手机横竖屏及老师观战。
不删除旧文件，不修改 Supabase 设置，不需要清理 localStorage。

上传之前：
1. 先让正在联机的玩家和老师结束比赛。
2. 备份当前 GitHub 版本（例如 Code > Download ZIP）。保留上一版。
3. 解压本包，在 GitHub repo 根目录 (quiz-fighter) 按 Add file > Upload files。
4. 拖入解压后的 js/、css/、audio/ 文件夹，以及 index.html、
   SECURITY.md、COPYRIGHT.md、README-V7.5.1.txt。
   不要拖入外层文件夹，不要删除仓库其他文件。
5. Commit changes。等待 GitHub Pages 部署成功；两台设备和老师都刷新。
   本版本的联机协议为 7.5.1，新旧版本不能混用。
   如果刚好还有旧缓存，彻底关闭页面后重新打开，或使用无痕页面复测。

Console 检查：
window.__game.Security.audit()

应显示：
  version: "7.5.1"
  protocol: "7.5.1"
  mode: "client-validation-only"
  debugUnlock: false
  roomAuthenticated: false

roomAuthenticated 为 false 是预期结果，不是安装故障。
accepted / rejected 是此页面收到的消息统计，旧消息和重复消息也可能计入拒绝，
不代表一定有人作弊。pendingAnswers 在缺失答题消息补发后应逐渐清空。

安全边界：
- 关闭原来的开发者直接解锁入口；正常隐藏角色解锁及原有本机进度保留。
- 检查联机消息、角色身份、题号、答案、比赛状态和回合版本；
  缓存乱序答题并补发，避免常见网络抖动导致血量重复变化。
- 不提供服务器认证、防伪造账号或真正的防作弊。
- GitHub Pages 的源码、素材与题库仍然可以被读取；没有防下载保证。
- SECURITY.md 和 COPYRIGHT.md 为新增文档，原 README.md 不覆盖。
- V7.4.1 的音频、结算 renderer/system、CSS、4 个已有结算音频原样再附一份，
  防止上一次部分文件未成功上传。未重新制作任何声音或角色素材。

建议实机验收：
- 同屏 2:0、2:1、DRAW；双方各自连胜及正常解锁。
- 两台设备使用新房间联机，确认答题同步、扣血、必杀技、暂停/继续。
- 老师在战斗开始前及中途加入，检查双方 HP 和最终结算。
- iPhone Safari / 主屏幕模式、Android 竖横屏，检查特效、音效和结果。
- 真实 Supabase 联机由部署后实机复验；本地测试使用 BroadcastChannel，
  没有连接或修改生产房间。若有异常，恢复上一个完整版本并让所有设备刷新。
