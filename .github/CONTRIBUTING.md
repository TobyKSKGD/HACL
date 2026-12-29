# 参与 HACL 开发

HACL 处于源码导入阶段。当前优先解决应用身份和数据目录隔离，让 HACL 和 Orca 可以在同一台电脑上独立运行。

在 [HACL Issues](https://github.com/TobyKSKGD/HACL/issues) 反馈问题时，请说明系统版本、使用的 Agent、复现步骤和预期结果。公开日志和截图前，请移除登录凭据、个人对话和私有项目路径。

提交改动时，请说明解决的具体问题以及验证方式。如果改动涉及数据目录、原生客户端配置或会话恢复，请说明对已有数据的影响和回退方法。

## 上游资料

- [Orca v1.4.326 开发指南](https://github.com/stablyai/orca/blob/27524a42ce82a97ec55cf1ea27f0c7c4179a1dd2/.github/CONTRIBUTING.md)
- [上游架构说明](../docs/ARCHITECTURE.md)

仓库中的构建脚本和技术文档仍有大量 Orca 名称与服务配置。开发时请区分两个项目的应用数据、发布渠道和问题跟踪页面。
