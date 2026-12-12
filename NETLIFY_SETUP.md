# Netlify 部署与云同步

这个项目使用 Netlify Functions 处理登录、记录和媒体上传；Netlify Blobs 保存日记和图片/视频。同步接口要求 Netlify Identity 登录，记录按登录用户 ID 隔离。浏览器本地内容在首次迁移时需要点击“备份本机记录到云端”或“合并并上传本机记录”才会上传。

## 第一次部署

1. 将项目根目录连接到 Netlify 部署，发布目录为 `dist`，Functions 目录为 `netlify/functions`。部署时生成浏览器登录模块。
2. 启用 Netlify Identity 和 Google 登录。首次使用的 Google 账号需要允许注册；每个账号只能访问自己的云端日记。
3. 在原电脑和原来记日记的浏览器里打开正式网站，点击「使用 Google 登录」。无需设置单独的日记网站密码。
4. 点击「备份本机记录到云端」或「合并并上传本机记录」。确认成功后，在另一台电脑打开同一网址，用同一 Google 账号登录并核对日记和媒体。

## 数据与访问

- 日记文字保存在 Netlify Blobs 的 `qinghe-journal-posts` store。
- 图片和视频保存在 `qinghe-journal-media` store；单个文件限制 4 MB。
- Functions 在服务端检查 Identity 会话，并以用户 ID 隔离存储键。
- 未登录时可以继续保存在当前浏览器，但不会上传。
- 若本机数据无法读取或网络失败，页面会保留本机记录并显示待同步状态。
