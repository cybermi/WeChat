# 邻语 · 文字聊天室

一个轻量、温暖的纯前端文字聊天室，适合直接部署到 GitHub Pages。

## 功能

- 发送文字消息，支持 `Enter` 发送和 `Shift + Enter` 换行
- 消息和个人资料保存在浏览器本地
- 使用 `BroadcastChannel` 在同一浏览器的多个标签页之间实时同步
- 昵称、头像颜色、表情和深浅色主题
- 桌面端与移动端响应式布局
- GitHub Pages 自动部署

## 本地运行

直接打开 `index.html`，或在项目目录启动任意静态文件服务器：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 部署

推送到 GitHub 后，在仓库的 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。工作流会自动发布网站。

> 这是无需后端的前端演示版，跨标签页同步只发生在同一浏览器中。若需要不同设备、不同用户之间真正实时聊天，需要接入 Supabase、Firebase 或自建 WebSocket 服务。
