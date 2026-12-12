# Netlify 部署与云同步

这个项目使用 Netlify Functions 处理登录、记录和媒体上传；Netlify Blobs 保存日记和图片/视频。同步接口要求 Netlify Identity 登录，记录按登录用户 ID 隔离。浏览器本地内容在首次迁移时需要点击“备份本机记录到云端”或“合并并上传本机记录”才会上传。

## 第一次部署

1. 将项目根目录连接到 Netlify 部署，发布目录为 `dist`，Functions 目录为 `netlify/functions`。
2. 在 Netlify 项目的 Identity 页面启用 Netlify Identity，并邀请你自己的邮箱；本网页只提供登录，不开放公开注册。
3. 触发一次新部署，让 Functions 和 Blobs 接口生效。
4. 打开网站，用收到邀请后设置的 Identity 密码登录。首次迁移本机记录时，确认点击页面里的同步按钮。

## 数据与访问

- 日记文字保存在 Netlify Blobs 的 `qinghe-journal-posts` store。
- 图片和视频保存在 `qinghe-journal-media` store；单个文件限制 4 MB。
- Functions 在服务端检查 Identity 会话，并以用户 ID 隔离存储键。
- 未登录时可以继续保存在当前浏览器，但不会上传。
- 若本机数据无法读取或网络失败，页面会保留本机记录并显示待同步状态。
