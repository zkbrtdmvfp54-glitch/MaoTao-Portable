# 技能体验版联调

桌面使用 `feat/skill-plaza-v2.1.28`，官网使用 `web/skill-plaza-v2.1.28`。两份源码可以分别放在相邻文件夹中。只打体验包时，无需 Supabase 管理权限或在线迁移。

## Windows 本地构建

在桌面仓库根目录用 PowerShell 执行。下例假设官网目录名是 `MaoTao-Website-gallery`。设置 `MAOTAO_SKILLS_HTML` 可以额外导出供浏览器双击打开的离线预览。

```powershell
$env:MAOTAO_SKILLS_SITE = (Resolve-Path '../MaoTao-Website-gallery/docs').Path
$env:MAOTAO_SKILLS_HTML = Join-Path (Split-Path (Get-Location).Path) '官网技能广场预览.html'
npm ci
npm test
cargo test --locked --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-msvc
npx --yes @tauri-apps/cli@2.13.0 build --target x86_64-pc-windows-msvc --bundles nsis --config src-tauri/tauri.skills-preview.conf.json
```

- 体验版使用 `studio.maotao.desktop.pet.preview` 和 `MAOTAO-Skills-Preview.exe`。打包时先执行 `scripts/prepare-skill-preview.cjs`，将独立的官网副本和本地技能下载记录放进 `dist-web-skills`。技能栏及体验广场使用同源存储，不会将试用记录写入线上账号。
- 官网的 `docs/demo/skill-catalog.js` 和桌面的 `src/renderer/skills/catalog.js` 内容要一致。构建时会检查两份目录表。只接收已知技能 ID 和正整数版本号，技能实现随客户端安装。
- 双击离线网页与在应用内打开广场使用不同的存储。测试自动同步时从桌宠的「技能」打开「技能广场」。浏览器预览可以复制技能码。
- 标准构建仍使用 `dist-web`、正式标识和登录账号的接口。验收前不要给体验版打发布标签或上传到正式渠道。

## 回归要点

1. 右键打开三栏菜单。四个内置场景直接进入。分别在小炒、咖啡、钢琴场景里点展示，旋转结束后仍在原场景。
2. 钢琴打开「音游」。双键、四键、六键均以猫脸和钢琴正面为中心。跑道上沿贴合琴身，向下展开，键帽对应判定线。调整窗口，检查琴身与轨道交界处。双排模式则用较长的琴键对齐谱面。
3. 以键盘、琴键、触控键及轨道混合输入，检查倒计时、节拍、连击、误击、暂停、恢复、结算和重来。点空白透出桌面。导入 MIDI 后重开再移除，损坏的文件不得进入曲库。
4. 通过内置广场下载喝水提醒，调间隔后直接点「试一下」。小猫捧杯后恢复原状。移除并同步，确认旧记录不会复活，重新下载可恢复。在线版本的隔离测试说明在官网仓库的 `supabase/README.md`。

曲库和采样来源分别见 [曲谱](../src/renderer/piano/scores/README.md) 和 [音源](../src/renderer/piano/samples/README.md)。
