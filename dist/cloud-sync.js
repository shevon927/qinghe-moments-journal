(() => {
  const api = "/api";
  const style = document.createElement("style");
  style.textContent = `
    .cloud-panel{background:#fff;border:1px solid #efeee9;border-radius:12px;padding:15px 18px;margin:0 0 16px;box-shadow:0 8px 26px rgba(63,60,45,.025)}
    .cloud-panel h2{font:16px Georgia,"Noto Serif SC",serif;font-weight:500;margin:0 0 6px;color:#455949}
    .cloud-panel p{margin:4px 0;color:#777a71;font-size:12px;line-height:1.65}
    .cloud-form{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    .cloud-form input{min-width:150px;flex:1;border:1px solid #e7e8e1;border-radius:7px;padding:8px 10px;background:#fff;color:#454a43}
    .cloud-button{border:1px solid #dfe4dc;border-radius:18px;background:#fff;padding:7px 13px;color:#526959;font-size:12px}
    .cloud-button.primary{background:#708574;border-color:#708574;color:#fff}
    .cloud-button:disabled{opacity:.55;cursor:wait}
    .cloud-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .cloud-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}
    @media(max-width:760px){.cloud-panel{padding:13px 14px}.cloud-form input{min-width:100%}}
  `;
  document.head.append(style);

  const panel = document.createElement("section");
  panel.className = "cloud-panel";
  panel.innerHTML = `
    <div class="cloud-row"><div><h2>日记云同步</h2><p id="cloud-status">正在检查登录状态…</p></div><button id="cloud-logout" class="cloud-button" hidden>退出</button></div>
    <form id="cloud-login" class="cloud-form" hidden>
      <input id="cloud-email" type="email" autocomplete="username" placeholder="Netlify Identity 邮箱" required>
      <input id="cloud-password" type="password" autocomplete="current-password" placeholder="密码" required>
      <button class="cloud-button primary" type="submit">登录并同步</button>
    </form>
    <div id="cloud-actions" class="cloud-actions" hidden><button id="cloud-import" class="cloud-button primary"></button></div>
  `;
  document.querySelector(".topline").insertAdjacentElement("afterend", panel);

  const status = panel.querySelector("#cloud-status");
  const loginForm = panel.querySelector("#cloud-login");
  const logoutButton = panel.querySelector("#cloud-logout");
  const actions = panel.querySelector("#cloud-actions");
  const importButton = panel.querySelector("#cloud-import");
  const localGetPosts = getPosts;
  const localSavePosts = savePosts;
  let signedInUser = null;
  let remotePosts = null;
  let cloudReady = false;
  let busy = false;

  function setStatus(message) { status.textContent = message; }
  function remoteMediaUrl(key) { return `${api}/media?id=${encodeURIComponent(key)}`; }
  async function localMediaBlob(key) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const req = db.transaction("files").objectStore("files").get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function cloudRequest(path, options = {}) {
    const response = await fetch(`${api}/${path}`, { credentials: "same-origin", ...options });
    const payload = response.headers.get("content-type")?.includes("application/json") ? await response.json() : null;
    if (!response.ok) throw new Error(payload?.error || (response.status === 401 ? "请先登录。" : `请求失败（${response.status}）。`));
    return payload;
  }
  function markCloudMedia(posts) {
    return posts.map(post => ({ ...post, media: (post.media || []).map(media => ({ ...media, cloud: true, url: remoteMediaUrl(media.key) })) }));
  }
  async function uploadPendingMedia(posts) {
    const result = structuredClone(posts);
    for (const post of result) {
      for (const media of post.media || []) {
        if (media.cloud) { media.url = remoteMediaUrl(media.key); continue; }
        const file = await localMediaBlob(media.key);
        if (!file) throw new Error("本机有一张图片或视频无法读取，请在原设备检查后再同步。");
        if (file.size > 4 * 1024 * 1024) throw new Error("单个图片或视频不能超过 4 MB。");
        await cloudRequest(`media?id=${encodeURIComponent(media.key)}`, {
          method: "PUT",
          headers: { "Content-Type": media.type || file.type || "application/octet-stream" },
          body: file
        });
        media.cloud = true;
        media.url = remoteMediaUrl(media.key);
      }
    }
    return result;
  }
  async function pushPosts(posts) {
    const prepared = await uploadPendingMedia(posts);
    await cloudRequest("posts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ posts: prepared })
    });
    await localSavePosts(prepared);
    remotePosts = prepared;
    cloudReady = true;
    return prepared;
  }
  async function refreshCloud() {
    const local = await localGetPosts();
    const result = await cloudRequest("posts");
    const remote = markCloudMedia(Array.isArray(result.posts) ? result.posts : []);
    remotePosts = remote;
    cloudReady = true;
    loginForm.hidden = true;
    logoutButton.hidden = false;
    actions.hidden = true;

    if (remote.length === 0 && local.length > 0) {
      setStatus(`已登录。发现这台设备上有 ${local.length} 条本机记录，确认后才会上传。`);
      importButton.textContent = "备份本机记录到云端";
      importButton.onclick = async () => {
        if (busy) return;
        busy = true; importButton.disabled = true;
        try {
          const saved = await pushPosts(local);
          remotePosts = saved;
          setStatus(`同步完成，共 ${saved.length} 条记录。`);
          actions.hidden = true;
          await render();
        } catch (error) { setStatus(`同步未完成：${error.message}`); }
        finally { busy = false; importButton.disabled = false; }
      };
      actions.hidden = false;
    } else if (remote.length > 0) {
      const remoteIds = new Set(remote.map(post => post.id));
      const localOnly = local.filter(post => !remoteIds.has(post.id));
      remotePosts = remote;
      setStatus(`已登录并同步 ${remote.length} 条云端记录。`);
      if (localOnly.length > 0) {
        setStatus(`云端有 ${remote.length} 条记录；本机另有 ${localOnly.length} 条未同步记录。`);
        importButton.textContent = `合并并上传本机 ${localOnly.length} 条记录`;
        importButton.onclick = async () => {
          if (busy) return;
          busy = true; importButton.disabled = true;
          try {
            const merged = [...remote, ...localOnly].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
            const saved = await pushPosts(merged);
            setStatus(`合并完成，共 ${saved.length} 条记录。`);
            actions.hidden = true;
            await render();
          } catch (error) { setStatus(`同步未完成：${error.message}`); }
          finally { busy = false; importButton.disabled = false; }
        };
        actions.hidden = false;
      }
    } else {
      setStatus("已登录，云同步已就绪。新记录会保存到云端。");
    }
    await render();
  }

  getPosts = async function getPostsWithCloud() {
    if (signedInUser && cloudReady && Array.isArray(remotePosts)) return remotePosts;
    return localGetPosts();
  };
  savePosts = async function savePostsLocallyAndInCloud(posts) {
    if (!await localSavePosts(posts)) return false;
    if (signedInUser) {
      try {
        setStatus("正在保存到云端…");
        await pushPosts(posts);
        setStatus(`已登录并同步 ${remotePosts.length} 条云端记录。`);
      } catch (error) {
        setStatus(`本机已保存，云同步待重试：${error.message}`);
      }
    }
    return true;
  };

  async function checkLogin() {
    try {
      const user = await cloudRequest("auth");
      signedInUser = user;
      await refreshCloud();
    } catch (error) {
      signedInUser = null;
      cloudReady = false;
      remotePosts = null;
      logoutButton.hidden = true;
      actions.hidden = true;
      loginForm.hidden = false;
      if (error.message.includes("404") || error.message.toLowerCase().includes("identity")) {
        setStatus("Netlify Identity 尚未启用。部署后启用 Identity 并邀请你的邮箱，再回来登录。");
      } else {
        setStatus("登录后即可跨设备同步；未登录时记录仍保存在本机。");
      }
    }
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = loginForm.querySelector("button[type=submit]");
    submit.disabled = true;
    setStatus("正在登录…");
    try {
      signedInUser = await cloudRequest("auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email: panel.querySelector("#cloud-email").value, password: panel.querySelector("#cloud-password").value })
      });
      panel.querySelector("#cloud-password").value = "";
      await refreshCloud();
    } catch (error) {
      signedInUser = null;
      setStatus(`登录失败：${error.message}`);
    } finally { submit.disabled = false; }
  });

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
      await cloudRequest("auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
      signedInUser = null; remotePosts = null; cloudReady = false;
      setStatus("已退出登录；本机记录仍保留。");
      loginForm.hidden = false; logoutButton.hidden = true; actions.hidden = true;
      await render();
    } catch (error) { setStatus(`退出失败：${error.message}`); }
    finally { logoutButton.disabled = false; }
  });

  void checkLogin();
})();
