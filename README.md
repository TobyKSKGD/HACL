<p align="center">
  <img src="resources/icon-source/hacl/hacl-256.png" width="128" height="128" alt="HACL · Terminal Mouse" />
</p>

<h1 align="center">HACL · Hello Agent Client Launcher</h1>

<p align="center"><strong>Your agents. Your tools. Your memory.</strong></p>

HACL 是一个从 [Orca](https://github.com/stablyai/orca) 出发的个人多 Agent 启动器，灵感来自 Minecraft 启动器 HMCL 和 PCL。

我想在同一个项目里打开两个 Codex。一个带着前端开发工具，另一个带着视频制作工具。关掉它们，原来的 Codex 依然和打开前一样。换一个 Agent 时，我也想带走自己积累的工具和记忆。

## 第一个目标

用 HACL 开发 HACL。先在本机发现已有的 Agent，打开这个仓库，发起一次对话。重启之后，能回到同一个项目，把昨天的工作继续做完。

## 在 macOS 上用 HACL 开发 HACL

将源码放在 `~/Developer/HACL`。很多 Mac 会把 `~/HACL` 和 `~/hacl` 识别成同一目录，启动时如果发现数据目录本身是 Git 仓库，HACL 会拒绝写入。

| 用途       | 日常版                               | 开发版                                   |
| ---------- | ------------------------------------ | ---------------------------------------- |
| 默认项目   | `~/hacl/projects`                    | `~/hacl-dev/projects`                    |
| Git 工作区 | `~/hacl/workspaces`                  | `~/hacl-dev/workspaces`                  |
| 应用状态   | `~/Library/Application Support/HACL` | `~/Library/Application Support/HACL-Dev` |

1. 首次安装需要 Node.js、项目指定版本的 pnpm 和 Xcode 命令行工具。在仓库里执行 `pnpm install --frozen-lockfile`，安装依赖和 Git 钩子。
2. 执行 `npm run build:mac` 构建当前 CPU 架构的本地应用，校验签名后更新 `~/Applications/HACL.app`，旧版保留为 `~/Applications/.HACL.app.previous`。运行中的 HACL 检测到安装包被替换后会提示重启；只构建到 `dist/` 可用 `npm run build:mac:dist`。
3. 用日常版打开源码仓库，启动 Agent 修改代码。在仓库终端执行 `npm run dev` 查看改动。重启开发版不会关闭日常版，额外的 Git worktree 默认在 `HACL-Dev-wt` 下各用独立配置。

当前版本关闭 Orca 应用更新、上游遥测和反馈提交，并已移除插件市场及相关插件运行时。开发版默认不导入 Orca 数据。Agent 与 Git 托管仍可使用本机账号和网络，应用目录隔离不提供系统级沙箱。

### 公开仓库的提交保护

Husky 在提交前检查暂存内容，在推送前检查待发送的各个提交。检查包含常见凭据、家目录路径、聊天导出、数据库和截图文件名。用 `git config --get core.hooksPath` 确认结果为 `.husky/_`。跳过安装脚本时可执行 `node_modules/.bin/husky` 启用。

只暂存本次修改的文件，用 `git diff --cached` 复核，执行 `node config/scripts/hacl/privacy.mjs pre-commit` 可以单独运行检查。规则无法识别任意图片和二进制内容，也无法清除已经公开的历史。真实会话、私钥和记忆库请始终放在仓库外。

## 开发方向

- **工作台** · 保留 Orca 的多会话交互，先借鉴 Codex Desktop 的对话布局和信息层级，再根据日常体验逐步形成 HACL 的设计。
- **实例与挂载包** · 为每个实例选择额外的 Skills。遇到同名能力时展示来源，默认保留原生版本。
- **个人记忆库** · 让用户决定哪些内容值得长期保留、哪些可以提供给当前会话，并支持查看、编辑、备份与迁移。

## 特别致谢 Orca

感谢 [Orca](https://github.com/stablyai/orca) 团队和所有贡献者。第一次打开 Orca，它就找到了我已经安装的 Agent，连终端偏好也一并识别了。HACL 希望延续这种打开就能工作的体验。

HACL 是独立维护的衍生项目，源码基于 [Orca v1.4.326](https://github.com/stablyai/orca/tree/27524a42ce82a97ec55cf1ea27f0c7c4179a1dd2)。上游代码版权归 Lovecast Inc. 所有，原始版权声明和 MIT 许可全文见 [LICENSE](LICENSE)。第三方组件遵循各自的许可条款。
