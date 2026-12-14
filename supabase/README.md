# 毛桃账号与作品广场

官网与桌面端共用 Supabase Auth、个人资料和作品。访客能预览公开作品。登录后可以发布、点赞、下载，或在「我的发布」管理自己的作品。

## 部署与更新

1. 准备 Supabase 项目，启用密码登录。按文件名顺序执行 `migrations/202612150001_maotao_accounts.sql` 和 `migrations/202612150002_desktop_studio.sql`。第二个文件补齐桌面自由捏猫的细节参数。已安装的项目只运行尚未执行的迁移。
2. 使用已登录的 Supabase CLI，在本仓库根目录执行 `supabase functions deploy maotao-signup --project-ref <项目引用> --no-verify-jwt`。仅注册函数需要接受尚未登录的调用。托管函数通过环境读取 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY`。禁止把服务端凭据放到前端、配置示例、构建日志或版本库。
3. 在桌面源码的 `src/renderer/email-auth-config.js` 填入项目 URL 和可发布的客户端标识。若替换项目，同步调整 `src-tauri/tauri.conf.json` 允许的连接域名。文件名沿用旧路径，登录不依赖邮件。
4. 在桌面源码根目录执行下列命令。第二条的参数指向含 `docs/demo/creator.html` 的官网工作区。该命令会更新两端共用的账号代码、配置、SDK 与许可文件。

```sh
npm ci --prefix tools/account
node tools/account/build.mjs "../毛桃桌面宠物-keyboard-viewport-fix"
```

5. 在官网仓库根目录执行本地检查，核对后通过 GitHub Pages 发布 `docs/`。不要把 `supabase/` 部署成静态文件。

```sh
npm ci --prefix supabase
npm test --prefix supabase
deno check --no-config --no-lock supabase/functions/maotao-signup/index.ts
```

数据库测试使用 PGlite 内存实例和两个虚构用户，不需要联网注册或操作线上作品。桌面端的账号、密码、分类和异常处理测试在 `scripts/account.test.cjs`。

## 账号与隐私

- 登录名固定，3–24 位小写英文字母、数字或下划线，第一位须为字母或数字。注册和登录都会把大写转成小写。密码至少 8 个字符，最多 72 个 UTF-8 字节。修改密码需要当前密码。暂未提供忘记密码找回，请提醒用户妥善保管。
- 注册函数将登录名映射为 Auth 内部标识，写入经过服务端确认的 `app_metadata.maotao_handle`。不要求用户提供邮箱或手机，不发送验证码。旧邮箱账号和旧本机资料不会自动绑定到新账号。注册按小时使用来源地址摘要限流，每个摘要每小时最多 10 次尝试。
- 客户端使用公开标识及用户自己的会话。`maotao_private` 中的表禁止客户端直接访问。公开的作品卡片仅显示昵称、头像色、作品和统计，不展示登录名或个人简介。不要把 `maotao_private` 加入 Data API 暴露的 schema。
- 用户确认发布后只上传选中的小猫或键盘数据。未发布的草稿、收藏、键入内容和本机便签不参与跨设备同步。网站「我的作品 → 本机草稿 → 导入方案」支持作品 JSON，也支持桌面自由捏猫导出的 `maotao-custom-cat` v1。导入后先预览，点击确认才会发布。
- 每个账号最多保留 40 件作品，含已下架的作品。单件设计上限 5 MiB，五个手绘图层各限 1024 × 1024、PNG 数据 URL 长度小于 1,600,000。列表不返回贴图，打开详情时读取完整设计。
- 每个其他账号对每件作品同时最多有一个赞，支持取消。下载按账号去重，记录发起下载的动作，不代表文件已成功写入磁盘。作者自己的互动不计入。下架后仅本人可见，重新上架保留统计。仅作者可以永久删除已下架的作品，关联的点赞和下载会一并移除。

## 上线自检

用账号 A 编辑资料，在桌面与官网互相查看，发布一只手绘猫和一把自定义键盘。用账号 B 在两个广场中分别点赞、重复下载。确认 A 的作品分别显示 1 赞、1 下载，账户合计 2 赞、2 下载。取消点赞后核对减数。下架后检查其他账号打不开旧链接，重新上架后检查统计保留。清理测试作品后确认列表与合计恢复。
