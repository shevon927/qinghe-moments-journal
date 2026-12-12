# 青和日记：Netlify 部署与公开同步

网站访客无需登录即可浏览公开文章与媒体。作者通过 Netlify Identity 登录后才能发布、编辑和删除。服务端只允许 `owner` 角色写入公开内容。

## 首次配置

1. Netlify 连接 GitHub 仓库并部署；发布目录为 `dist`，Functions 目录为 `netlify/functions`，构建命令由 `netlify.toml` 配置。
2. 在项目 Identity 设置中启用 Identity，并邀请作者邮箱。
3. 在 Identity 用户详情中把作者角色设为 `owner`。保存后重新登录，使角色生效。
4. 等待 Netlify 显示最新部署已发布，再通过网站右上方的“作者登录”管理文章。
5. 原设备上有未公开记录时，作者登录后可选择“将旧记录公开发布”。确认后文章及其中的图片/视频会对所有访客开放。

## 数据与访问

- 公开文章保存在 Netlify Blobs 的 `qinghe-journal-posts` store 的 `public/posts` 键中。
- 公开图片和视频保存在 `qinghe-journal-media` store 的 `public/` 前缀下；单个文件限制 4 MB。
- 公开 GET 接口不要求登录；发布和媒体上传接口要求已登录的 `owner` 角色。
- 旧版按 Identity 用户保存的记录只返回给对应作者；需要确认后才会迁移到公开内容。
- 未发布的本机记录仍保存在当前浏览器；作者可在原设备登录后选择公开发布。
- 跨设备浏览无需登录。作者需要登录才能新增、编辑或删除内容。
