# Bubideo

Windows x64 影视库与 iPad 局域网主屏幕版。版本以根目录 VERSION 为准。所有 AI 在修改前必须先阅读 [AGENTS.md](AGENTS.md)。历史见 [CHANGELOG.md](CHANGELOG.md)。

## 第一次上传 GitHub

1. 建议先在 https://github.com/new 创建名为 Bubideo 的 Private 仓库。首次不要勾选生成 README 或许可证。
2. 解压源码 ZIP。进入能直接看见 AGENTS.md、VERSION、Bubideo.cs 的目录，连同 resources、tests、scripts、changes、.gitignore 和 .github 一起上传。保留目录结构，勿把外层目录或 ZIP 当成源代码提交。
3. 确认 GitHub 仓库首页能看到 AGENTS.md、.gitignore 和 .github/workflows/build.yml。网页漏掉点开头的文件时，建议改用 GitHub Desktop 克隆空仓库，复制源码、检查 Changes、Commit 后再 Push。不要把已经构建或使用过的整个文件夹拖到网页。
4. 私有仓库也不可上传个人库、密钥或共享链接。本项目没有为全部代码统一授予开源许可。公开前核查 Kura 衍生代码、Cue、海报和第三方组件的授权，保留 NOTICE 与各许可证。

## 构建 Windows 绿色版

- Windows 10/11 x64，需 .NET Framework 4.8、tar.exe 和 Microsoft Edge WebView2 Runtime。解压到可写的短路径，双击 Build.cmd。首次需联网下载固定版本 Node.js 与 WebView2 SDK，脚本会验证 SHA-256。构建成功后打开 dist 文件夹。
- 可选方式为 GitHub Actions → Build Windows portable → Run workflow。在成功的运行记录下载 Bubideo-Windows 产物并解压。工作流只构建，不自动发布。无外部发布权限。
- 向用户分发时在 GitHub Releases 新建以 v 加 VERSION 内容命名的标签，上传 dist 下的 ZIP 和 .sha256。普通仓库只保留源码。源码 ZIP 和绿色版 ZIP 用途不同。
- 本地运行检查需要 Node.js 24，命令为 node tests/check.mjs。Build.cmd 也会用已下载的运行时执行检查。首次运行建议使用空白测试目录。构建缓存可在结束后手动清理 .cache。
- scripts/assets.txt 是资源文件清单。新增或删除资源时同步更新，路径相对 resources，使用正斜杠。源码包本身不含可直接运行的 EXE。

## 使用与升级

完整解压绿色版后启动 Bubideo.exe，Browser.cmd 是备用入口。同一份程序只打开一个实例。播放器支持的格式受浏览器限制。FFprobe 可置于 tools 下。

升级先退出旧程序，备份 library，把它复制到新解压的程序目录后启动。不要覆盖旧副本。此版本沿用旧版数据格式。需要回退时使用原版本和原备份。

普通库和私人空间可分别添加同一绝对目录。自动识别可能误判，混合目录先关闭普通库自动刮削，核对分类后再联网或共享。私人空间没有密码锁。原 Kura 用户可在私人刮削中心选择「导入旧库」，读取已有资料和本地缓存封面，不迁移账号。

iPad 与 Windows 连接同一可信网络。在所需片库点击手机图标并开启共享，用 iPad 扫码，在 Safari 分享菜单中添加到主屏幕。Windows 需在线。两库独立开启。链接通过 HTTP 访问，持有者可观看本库影片、修改收藏及播放记录。不要公开或转发链接，不要做公网端口映射。关闭共享后链接失效。

## 版本约定

例如 0.01.1 → 0.01.2 为修复或小改动，0.01.2 → 0.02.1 为重大更新。按数字字段比较。多 AI 并行开发不要分别修改 VERSION，发布负责人统一合并更新日志和定版。

