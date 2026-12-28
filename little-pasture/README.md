# 小牧场 · 异地接档

当前开发分支为 `dev/little-pasture`，独立工程在 `little-pasture/`。官网和 0.3.2 发行包保持不变。已有工作区请先保存自己的改动。

```powershell
git clone --branch dev/little-pasture --single-branch --filter=blob:none --sparse https://github.com/zkbrtdmvfp54-glitch/MaoTao-Portable.git LittlePasture-dev
Set-Location LittlePasture-dev
git sparse-checkout set little-pasture docs/assets/pasture
Set-Location little-pasture
node .\造型\构建衣橱.cjs
node .\造型\验证随行.cjs
node .\造型\验证羊群.cjs
node .\造型\验证画圈.cjs
node .\造型\验证金币.cjs
node .\造型\验证徽章.cjs
node .\官网展示\构建试玩.cjs
& .\桌面端\构建独立版.ps1
```

需要 Node.js、Windows x64、.NET Framework 4.8 和 WebView2 运行时。构建脚本会验证 Microsoft.Web.WebView2 1.0.3650.58 的哈希。已有包可用 `-Package` 指定路径。双击生成的 `小牧场.exe` 打开。可用 `--selftest` 做私有光标自检，日志在临时目录的 PastureTest-进程号子目录里。

## 当前节点

- 0.4.0 开发中。0.3.2 基础功能含系统指针或六色圆点、3D 换装、交互、金币、打卡日历和徽章。
- [追随轨迹](桌面端/追随轨迹.cs)和[立体随行](造型/立体随行.js)已改为从自身位置追赶。快速反向可越过小羊，微抖不推开小羊。晕倒时锁定落地点，醒来再跑回。Windows 隔离自检已通过。
- [黄色木栏](造型/木栅栏.js)、[羊群](造型/羊群.js)、[羊圈](造型/羊圈.js)已建好，沿用 SoftMesh 和 WearPaint。黄色细立柱、双横栏、可开合左门、半透明地面。原羊加 4 只随机换装的访客，总计上限 5 只。访客不写入金币、衣橱和进度。
- 下一步接入桌面“关进羊圈”操作、可拖动透明窗口、点击召唤与送回、声音和恢复跟随。羊圈模块在这个节点还未接入 Windows 菜单。先拉取分支最新提交，确认有没有后续更新。
- 小牧场不依赖毛桃主程序。官网源文件在仓库 `docs/`，这个开发分支没有部署改动。个人进度和用户上传的参考视频均不进仓库。

![黄色羊圈](小牧场-黄色木栏试排.png)
