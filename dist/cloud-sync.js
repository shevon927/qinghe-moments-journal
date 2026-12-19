(() => {
  const api = "/api";
  const style = document.createElement("style");
  style.textContent = `
    .cloud-panel{background:#fff;border:1px solid #efeee9;border-radius:12px;padding:15px 18px;margin:0 0 16px;box-shadow:0 8px 26px rgba(63,60,45,.025)}
    .cloud-panel h2{font:16px Georgia,"Noto Serif SC",serif;font-weight:500;margin:0 0 6px;color:#455949}
    .cloud-panel p{margin:4px 0;color:#777a71;font-size:12px;line-height:1.65}
    .cloud-form{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    .brand{cursor:pointer}.brand:focus-visible{outline:2px solid #708574;outline-offset:4px;border-radius:3px}
    [hidden]{display:none!important}
    .cloud-form[hidden],.cloud-actions[hidden],.journal-overlay[hidden]{display:none!important}
    .cloud-form input{min-width:150px;flex:1;border:1px solid #e7e8e1;border-radius:7px;padding:8px 10px;background:#fff;color:#454a43}
    .cloud-button{border:1px solid #dfe4dc;border-radius:18px;background:#fff;padding:7px 13px;color:#526959;font-size:12px;cursor:pointer}
    .cloud-button.primary{background:#708574;border-color:#708574;color:#fff}
    .cloud-button:disabled{opacity:.55;cursor:wait}
    .cloud-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .cloud-row-actions,.cloud-actions,.post-controls{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .cloud-actions{margin-top:10px}
    .post-controls{margin-left:auto}
    .post-controls button{border:1px solid #e6e8e1;border-radius:16px;background:#fff;color:#667366;padding:5px 10px;font-size:11px;cursor:pointer}
    .post-controls button[data-post-action="delete"]{color:#9b665c}
    .post-media img{cursor:zoom-in}
    .journal-overlay{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(22,24,22,.91)}
    .journal-lightbox{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;width:min(100%,1100px);height:min(92vh,900px)}
    .journal-lightbox img{grid-column:2;grid-row:1;width:100%;height:100%;object-fit:contain}
    .journal-lightbox button,.journal-edit-dialog button{border:0;border-radius:20px;padding:9px 14px;background:#fff;color:#455449;cursor:pointer}
    .journal-lightbox .lightbox-close{position:absolute;right:0;top:0;z-index:1;font-size:20px}
    .journal-lightbox .lightbox-prev{grid-column:1;grid-row:1}
    .journal-lightbox .lightbox-next{grid-column:3;grid-row:1}
    .lightbox-count{position:absolute;bottom:0;left:50%;transform:translateX(-50%);color:#fff;font-size:13px}
    .journal-edit-dialog{width:min(92vw,560px);border:0;border-radius:14px;padding:24px;color:#454a43;box-shadow:0 18px 60px rgba(0,0,0,.2)}
    .journal-edit-dialog::backdrop{background:rgba(34,39,34,.45)}
    .journal-edit-dialog h2{margin:0 0 14px;font-size:19px}
    .journal-edit-dialog label{display:block;margin:12px 0 6px;font-size:13px}
    .journal-edit-dialog textarea,.journal-edit-dialog select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #d9ded7;border-radius:8px;font:14px inherit}
    .journal-edit-dialog textarea{min-height:145px;resize:vertical}
    .journal-edit-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
    .journal-edit-dialog button.primary{background:#708574;color:#fff}
    #journal-categories button{overflow-wrap:anywhere;white-space:normal}
    #journal-categories .add-category{color:#526e58;font-size:14px}
    .category-row{flex-wrap:wrap}
    .category-row select{max-width:min(100%,22em)}
    .category-row .category-create,.journal-edit-dialog .category-create{background:#eff3ed;border:1px solid #dce5da;border-radius:18px;color:#47614e;font-size:13px;padding:7px 12px;cursor:pointer}
    .journal-edit-dialog .category-create{margin-top:8px}
    .category-create:hover{background:#e2eadf}
    #category-dialog{max-width:380px}
    #category-name{box-sizing:border-box;width:100%;border:1px solid #d9ded7;border-radius:8px;padding:11px;font:inherit}
    #category-error{color:#984532;font-size:13px}
    @media(max-width:760px){.cloud-panel{padding:13px 14px}.cloud-form input{min-width:100%}.journal-lightbox{grid-template-columns:38px minmax(0,1fr) 38px;gap:6px;height:82vh}.journal-lightbox button{padding:7px 9px}.journal-lightbox .lightbox-close{right:0;top:-4px}}
  `;
  document.head.append(style);

  const panel = document.createElement("section");
  panel.className = "cloud-panel";
  panel.innerHTML = `
    <div class="cloud-row"><div><h2>公开日记</h2><p id="cloud-status">正在读取公开记录…</p></div>
      <div class="cloud-row-actions"><button id="cloud-login-toggle" class="cloud-button" hidden>作者登录</button><button id="cloud-logout" class="cloud-button" hidden>退出作者账号</button></div>
    </div>
    <form id="cloud-login" class="cloud-form" hidden>
      <input id="cloud-email" type="email" autocomplete="username" placeholder="作者邮箱" required>
      <input id="cloud-password" type="password" autocomplete="current-password" placeholder="密码" required>
      <button class="cloud-button primary" type="submit">登录管理</button>
    </form>
    <div id="cloud-actions" class="cloud-actions" hidden><button id="cloud-publish-old" class="cloud-button primary"></button></div>
  `;
  document.querySelector(".topline").insertAdjacentElement("afterend", panel);

  const feed = document.querySelector("#feed");
  const composer = document.querySelector(".composer");
  composer.hidden = true;
  const status = panel.querySelector("#cloud-status");
  const loginForm = panel.querySelector("#cloud-login");
  const loginToggle = panel.querySelector("#cloud-login-toggle");
  const logoutButton = panel.querySelector("#cloud-logout");
  const actions = panel.querySelector("#cloud-actions");
  const publishOldButton = panel.querySelector("#cloud-publish-old");
  const localGetPosts = getPosts;
  const localSavePosts = savePosts;
  let signedInUser = null;
  let isOwner = false;
  let remotePosts = [];
  const offline = location.protocol === "file:";
  let base = "[]";
  let pending = [];
  let busy = false;

  function setStatus(message) { status.textContent = offline ? "本地预览 · 记录仅保存在当前浏览器，不会上传。" : message; }
  function hasOwnerAccess(user) {
    return Array.isArray(user?.roles) && user.roles.includes("owner");
  }
  const archiveMedia = new Map();
  function remoteMediaUrl(key) { return archiveMedia.get(key) || `${api}/media?id=${encodeURIComponent(key)}`; }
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
    if (response.ok && !payload) throw new Error("服务器没有返回有效的同步结果。");
    if (!response.ok) throw new Error(payload?.error || (response.status === 401 ? "请先登录。" : `请求失败（${response.status}）。`));
    if(path==="posts" && payload?.assets) for(const [key,url] of Object.entries(payload.assets)) archiveMedia.set(key,url);
    return payload;
  }
  function markPublicMedia(posts) {
    return posts.map(post => ({ ...post, media: (post.media || []).map(media => ({ ...media, cloud: true, legacyCloud: false, url: remoteMediaUrl(media.key) })) }));
  }
  function markLegacyMedia(posts) {
    return posts.map(post => ({ ...post, media: (post.media || []).map(media => ({ ...media, cloud: false, legacyCloud: true, url: remoteMediaUrl(media.key) })) }));
  }
  async function uploadPendingMedia(posts) {
    const result = structuredClone(posts);
    for (const post of result) {
      for (const media of post.media || []) {
        if (media.cloud) { media.url = remoteMediaUrl(media.key); continue; }
        let file = null;
        if (media.legacyCloud) {
          file = await localMediaBlob(media.key).catch(()=>null);
        }
        if (!file && media.legacyCloud) {
          const response = await fetch(remoteMediaUrl(media.key), { credentials: "same-origin" });
          if (response.ok) file = await response.blob();
        }
        if (!file) file = await localMediaBlob(media.key);
        if (!file) throw new Error("有一张图片或视频无法读取，请在原设备检查后再发布。");
        const mediaType = media.type || file.type || "application/octet-stream";
        if (file.size > 100 * 1024 * 1024) throw new Error("单个图片或视频超过 100 MB，暂时无法同步。");
        if (file.size <= 4 * 1024 * 1024) {
          await cloudRequest(`media?id=${encodeURIComponent(media.key)}`, {
            method: "PUT",
            headers: { "Content-Type": mediaType },
            body: file
          });
        } else {
          const chunkSize = 3 * 1024 * 1024;
          const parts = Math.ceil(file.size / chunkSize);
          media.parts = parts;
          for (let part = 0; part < parts; part++) {
            await cloudRequest(`media?id=${encodeURIComponent(media.key)}&part=${part}&parts=${parts}`, {
              method: "PUT",
              headers: { "Content-Type": mediaType },
              body: file.slice(part * chunkSize, Math.min(file.size, (part + 1) * chunkSize), mediaType)
            });
          }
        }
        media.cloud = true;
        media.legacyCloud = false;
        media.url = remoteMediaUrl(media.key);
      }
    }
    return result;
  }
  async function pushPosts(posts) {
    if (offline) {
      if (!await localSavePosts(posts)) throw Error("本地保存失败，请检查浏览器空间。");
      remotePosts = posts;
      return posts;
    }
    const prepared = await uploadPendingMedia(posts);
    await cloudRequest("posts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ posts: prepared, base })
    });
    base = JSON.stringify(prepared);
    pending = pending.filter(old => !prepared.some(post=>post.id===old.id));

    remotePosts = prepared;
    
    return prepared;
  }
  function addPostControls() {
    feed.querySelectorAll(".post").forEach(article => {
      if (!isOwner || article.querySelector(".post-controls")) return;
      const controls = document.createElement("div");
      controls.className = "post-controls";
      controls.innerHTML = `<button type="button" data-post-action="edit">编辑</button><button type="button" data-post-action="delete">删除</button>`;
      article.querySelector(".post-actions")?.append(controls);
    });
  }
  async function renderJournal() {
    await render();
  }
  const renderFeed = render;
  render = async () => { syncCategories(); await renderFeed(); addPostControls(); };
  async function refreshPublic() {
    isOwner = false;
    signedInUser = null;
    composer.hidden = true;
    loginToggle.hidden = false;
    loginForm.hidden = true;
    logoutButton.hidden = true;
    actions.hidden = true;
    try {
      const result = await cloudRequest("posts");
      remotePosts = markPublicMedia(Array.isArray(result.posts) ? result.posts : []);
      
      setStatus("任何人都可以公开浏览；作者登录后才能发布、编辑和删除。");
    } catch (error) {
      remotePosts = [];
      
      setStatus(`公开记录暂时无法加载：${error.message}`);
    }
    await renderJournal();
  }
  async function refreshOwner() {

    const result = await cloudRequest("posts");
    base = JSON.stringify(result.posts);
    const published = markPublicMedia(Array.isArray(result.posts) ? result.posts : []);

    remotePosts = published;
    
    loginForm.hidden = true;
    loginToggle.hidden = true;
    logoutButton.hidden = false;
    composer.hidden = false;
    actions.hidden = true;

    pending = [];
    await renderJournal();
    setStatus("作者已登录，已公开 " + published.length + " 条记录。");
  }

  getPosts = async function getPostsWithPublicCloud() {
    return remotePosts.slice();
  };
  savePosts = async function savePublicPosts(posts) {
    if (!isOwner) {
      setStatus("作者登录后才能发布记录；访客可以直接浏览公开内容。");
      return false;
    }
    if (busy) return false;
    busy = true;
    document.querySelector("#publish").disabled = true;
    try {
      setStatus("正在发布到公开网站…");
      await pushPosts(posts);
      setStatus(`已发布并公开同步，共 ${remotePosts.length} 条记录。`);
    } catch (error) {
      setStatus(`发布未完成，输入内容已保留。${error.message}`);
      return false;
    } finally { busy = false; document.querySelector("#publish").disabled = false; }
    return true;
  };

  loginToggle.addEventListener("click", () => {
    loginToggle.hidden = true;
    loginForm.hidden = false;
    panel.querySelector("#cloud-email").focus();
  });

  const brandLogin = document.querySelector(".brand");
  if (brandLogin) {
    brandLogin.setAttribute("role", "button");
    brandLogin.setAttribute("tabindex", "0");
    brandLogin.setAttribute("aria-label", "Qinghe 作者登录");
    brandLogin.title = "点击作者登录";
    const openAuthorLogin = () => {
      if (offline) return;
      if (signedInUser) {
        setStatus(isOwner ? "作者已登录，历史记录会自动同步。" : "当前登录会话尚未包含 owner 权限；角色变更后需重新登录一次。");
        return;
      }
      loginForm.hidden = false;
      panel.scrollIntoView({ behavior: "smooth", block: "center" });
      panel.querySelector("#cloud-email").focus();
    };
    brandLogin.addEventListener("click", openAuthorLogin);
    brandLogin.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openAuthorLogin();
      }
    });
  }
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = loginForm.querySelector("button[type=submit]");
    submit.disabled = true;
    setStatus("正在验证作者账号…");
    try {
      const user = await cloudRequest("auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email: panel.querySelector("#cloud-email").value, password: panel.querySelector("#cloud-password").value })
      });
      panel.querySelector("#cloud-password").value = "";
      signedInUser = user;
      isOwner = hasOwnerAccess(user);
      if (!isOwner) {
        composer.hidden = true;
        logoutButton.hidden = false;
        loginForm.hidden = true;
        setStatus("账号已登录，但还没有作者管理权限。请在 Netlify Identity 用户设置中把角色设为 owner，然后重新登录。");
        await refreshPublic();
        signedInUser = user;
        logoutButton.hidden = false;
        return;
      }
      await refreshOwner().catch(error => { loginForm.hidden=true; logoutButton.hidden=false; composer.hidden=true; setStatus("作者已登录，读取记录失败。"+error.message); });
    } catch (error) {
      signedInUser = null;
      isOwner = false;
      setStatus(`登录失败：${error.message}`);
    } finally { submit.disabled = false; }
  });

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
      await cloudRequest("auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
      await refreshPublic();
    } catch (error) { setStatus(`退出失败：${error.message}`); }
    finally { logoutButton.disabled = false; }
  });

  const editor = document.createElement("dialog");
  editor.className = "journal-edit-dialog";
  editor.innerHTML = `<form id="journal-edit-form"><h2>编辑记录</h2><label for="journal-edit-text">文字</label><textarea id="journal-edit-text" maxlength="50000"></textarea><label for="journal-edit-category">分类</label><select id="journal-edit-category"><option value="摄影">摄影日记</option><option value="生活">生活片段</option><option value="文字">随手写写</option><option value="课程宣传">课程宣传</option></select><div class="journal-edit-actions"><button type="button" id="journal-edit-cancel">取消</button><button type="submit" class="primary">保存修改</button></div></form>`;
  document.body.append(editor);
  const categoryKey = "qinghe-custom-categories-v1";
  const categoryMenu = document.getElementById("journal-categories");
  const postCategory = document.getElementById("post-category");
  const editCategory = editor.querySelector("#journal-edit-category");
  const addCategory = document.createElement("button");
  addCategory.className = "add-category";
  addCategory.type = "button";
  addCategory.hidden = true;
  addCategory.innerHTML = "<span>＋</span>新增分类";
  categoryMenu.append(addCategory);
  const renameCategory = document.createElement("button");
  renameCategory.type = "button";
  renameCategory.hidden = true;
  renameCategory.className = "add-category";
  renameCategory.innerHTML = "<span>✎</span>修改分类名称";
  categoryMenu.append(renameCategory);
  const labelKey = "qinghe-preview-category-labels-v1";
  function readLabels(){
    return new Map(JSON.parse(localStorage.getItem(labelKey) || "[]"));
  }
  function categoryShortcut(select){
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-create";
    button.textContent = "＋ 新增分类";
    button.hidden = true;
    button.onclick = () => openCategoryDialog(select);
    select.after(button);
    return button;
  }
  const shortcuts = [postCategory,editCategory].map(categoryShortcut);
  let categoryTarget = postCategory;
  const categoryDialog = document.createElement("dialog");
  categoryDialog.id = "category-dialog";
  categoryDialog.className = "journal-edit-dialog";
  categoryDialog.setAttribute("aria-labelledby","category-title");
  categoryDialog.innerHTML = '<form><h2 id="category-title">新增分类</h2><label for="category-name">分类名称</label><input id="category-name" autofocus required maxlength="32" placeholder="例如，读书笔记" autocomplete="off"><p id="category-error" role="alert"></p><div class="journal-edit-actions"><button type="button">取消</button><button type="submit" class="primary">保存</button></div></form>';
  document.body.append(categoryDialog);
  const nameField = categoryDialog.querySelector("input");
  const picker = document.createElement("select");
  picker.setAttribute("aria-label","选择要修改的分类");
  nameField.previousElementSibling.before(picker);
  picker.onchange = () => {
    nameField.value = picker.selectedOptions[0].text;
    categoryError.textContent = "";
    nameField.focus();
    nameField.select();
  };
  renameCategory.onclick = () => {
    if(!isOwner)return;
    picker.replaceChildren(...Array.from(postCategory.options).filter(o=>o.value).map(o=>new Option(o.text,o.value)));
    picker.value = activeFilter !== "all" ? activeFilter : postCategory.value || picker.options[0].value;
    picker.hidden = false;
    categoryDialog.querySelector("h2").textContent = "修改分类名称";
    categoryDialog.showModal();
    picker.onchange();
  };
  const categoryError = categoryDialog.querySelector("#category-error");
  function savedCategories(){
    const names = JSON.parse(localStorage.getItem(categoryKey) || "[]");
    if(!Array.isArray(names)) throw Error("分类数据异常");
    return names;
  }
  function categoryExists(name,except){
    const key = name.toLowerCase();
    return ["all","日常记录","全部日常"].includes(key) || Array.from(postCategory.options)
      .some(o => o.value !== except && (o.value.toLowerCase() === key || o.text.toLowerCase() === key));
  }
  function syncCategories(){
    addCategory.hidden = renameCategory.hidden = !isOwner;
    shortcuts.forEach(button => button.hidden = !isOwner);
    let names = [];
    if(isOwner){
      try { names = savedCategories(); } catch { /* Keep published categories accessible. */ }
    }
    for(const post of remotePosts) if(Array.isArray(post.tags)) names.push(...post.tags);
    for(const name of new Set(names)){
      if(typeof name !== "string" || !name.trim() || Array.from(postCategory.options).some(o=>o.value===name)) continue;
      const item = document.createElement("button");
      item.type = "button";
      item.dataset.filter = name;
      const icon = document.createElement("span");
      icon.textContent = "◇";
      item.append(icon,name);
      categoryMenu.insertBefore(item,addCategory);
      postCategory.add(new Option(name,name));
      editCategory.add(new Option(name,name));
    }
    let labels;
    try { labels = readLabels(); } catch { return; }
    for(const select of [postCategory,editCategory]){
      for(const option of select.options){
        if(labels.has(option.value)) option.text = labels.get(option.value);
      }
    }
    for(const button of categoryMenu.querySelectorAll("button[data-filter]")){
      const key = button.dataset.filter;
      if(labels.has(key)) button.replaceChildren(button.firstElementChild,labels.get(key));
    }
  }
  addCategory.onclick = () => openCategoryDialog(postCategory);
  function openCategoryDialog(select){
    picker.hidden = true;
    categoryDialog.querySelector("h2").textContent = "新增分类";
    categoryTarget = select;
    nameField.value = "";
    categoryError.textContent = "";
    categoryDialog.showModal();
  };
  categoryDialog.querySelector("button").onclick = () => categoryDialog.close();
  categoryDialog.querySelector("form").onsubmit = event => {
    event.preventDefault();
    if(!isOwner) return;
    const name = nameField.value.trim();
    if(!/^[\p{L}\p{N} .·_-]{1,32}$/u.test(name)){
      categoryError.textContent = "请填写分类名称，可用中英文、数字、空格和 . · _ -";
      return;
    }
    try {
      syncCategories();
      const original = picker.hidden ? undefined : picker.value;
      if(categoryExists(name,original)){
        categoryError.textContent = "这个分类已存在，请换个名称。";
        return;
      }
      if(original){
        const labels = readLabels();
        labels.set(original,name);
        localStorage.setItem(labelKey,JSON.stringify([...labels]));
        categoryDialog.close();
        render();
        toast("分类已改名 · "+name);
        return;
      }
      localStorage.setItem(categoryKey,JSON.stringify([...savedCategories(),name]));
    } catch {
      categoryError.textContent = "保存失败，请检查浏览器的本地存储设置。";
      return;
    }
    syncCategories();
    categoryTarget.value = name;
    categoryDialog.close();
    toast("已新增分类 · "+name);
  };
  let editingId = null;
  editor.querySelector("#journal-edit-cancel").addEventListener("click", () => editor.close());
  editor.querySelector("#journal-edit-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!isOwner || !editingId) return;
    const save = editor.querySelector("button[type=submit]");
    save.disabled = true;
    try {
      const text = editor.querySelector("#journal-edit-text").value;
      const tag = editor.querySelector("#journal-edit-category").value;
      const changed = remotePosts.map(post => post.id === editingId ? { ...post, text, tags: [tag] } : post);
      await pushPosts(changed);
      editor.close();
      setStatus("文章已更新并公开。");
      await renderJournal();
    } catch (error) { setStatus(`修改未完成：${error.message}`); }
    finally { save.disabled = false; }
  });

  feed.addEventListener("click", async event => {
    const image = event.target.closest(".post-media img");
    if (image) { openLightbox(image); return; }
    const action = event.target.closest("[data-post-action]");
    if (!action || !isOwner) return;
    const article = action.closest(".post");
    const post = remotePosts.find(item => item.id === article?.dataset.postId);
    if (!post) return;
    if (action.dataset.postAction === "edit") {
      editingId = post.id;
      editor.querySelector("#journal-edit-text").value = post.text || "";
      editor.querySelector("#journal-edit-category").value = (post.tags || [])[0] || "文字";
      editor.showModal();
      return;
    }
    if (action.dataset.postAction === "delete") {
      if (!window.confirm("确定删除这条记录吗？")) return;
      action.disabled = true;
      try {
        await pushPosts(remotePosts.filter(item => item.id !== post.id));
        setStatus("记录已删除。");
        await renderJournal();
      } catch (error) { setStatus(`删除未完成：${error.message}`); action.disabled = false; }
    }
  });

  const lightbox = document.createElement("div");
  lightbox.className = "journal-overlay";
  lightbox.hidden = true;
  lightbox.innerHTML = `<div class="journal-lightbox"><button type="button" class="lightbox-close" aria-label="关闭">×</button><button type="button" class="lightbox-prev" aria-label="上一张">‹</button><img alt="放大查看"><button type="button" class="lightbox-next" aria-label="下一张">›</button><span class="lightbox-count"></span></div>`;
  document.body.append(lightbox);
  let gallery = [];
  let galleryIndex = 0;
  const lightboxImage = lightbox.querySelector("img");
  function updateLightbox() {
    if (!gallery.length) return;
    lightboxImage.src = gallery[galleryIndex].currentSrc || gallery[galleryIndex].src;
    lightboxImage.alt = gallery[galleryIndex].alt || "放大查看";
    lightbox.querySelector(".lightbox-count").textContent = `${galleryIndex + 1} / ${gallery.length}`;
    lightbox.querySelector(".lightbox-prev").hidden = gallery.length < 2;
    lightbox.querySelector(".lightbox-next").hidden = gallery.length < 2;
  }
  function openLightbox(selected) {
    gallery = [...feed.querySelectorAll(".post-media img")];
    galleryIndex = Math.max(0, gallery.indexOf(selected));
    updateLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImage.removeAttribute("src");
    document.body.style.overflow = "";
  }
  function moveLightbox(delta) {
    if (gallery.length < 2) return;
    galleryIndex = (galleryIndex + delta + gallery.length) % gallery.length;
    updateLightbox();
  }
  lightbox.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  lightbox.querySelector(".lightbox-prev").addEventListener("click", () => moveLightbox(-1));
  lightbox.querySelector(".lightbox-next").addEventListener("click", () => moveLightbox(1));
  lightbox.addEventListener("click", event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", event => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
  });

  let touchStart;
  lightbox.addEventListener('touchstart', e=>{touchStart=e.touches.length===1?e.touches[0]:null},{passive:true});
  lightbox.addEventListener('touchend', e=>{
    if(!touchStart)return;
    const dx=e.changedTouches[0].clientX-touchStart.clientX,dy=e.changedTouches[0].clientY-touchStart.clientY;
    if(Math.abs(dx)>Math.max(45,Math.abs(dy)))moveLightbox(dx>0?-1:1);
    touchStart=null;
  },{passive:true});
  async function checkLogin() {

    try {
      const user = await cloudRequest("auth");
      signedInUser = user;
      isOwner = hasOwnerAccess(user);
      if (isOwner) await refreshOwner().catch(error => { logoutButton.hidden=false; composer.hidden=true; setStatus("作者已登录，读取记录失败。"+error.message); });
      else {
        await refreshPublic();
        signedInUser = user;
        logoutButton.hidden = false;
        setStatus("当前会话还没有 owner 权限；如果刚设置角色，请退出并重新登录一次。");
      }
    } catch {
      await refreshPublic();
    }
  }

  if (!offline) setInterval(() => { if(signedInUser) cloudRequest("auth").catch(()=>{}); }, 45000);
  if (offline) {
    isOwner = true;
    panel.querySelector("h2").textContent = "青和 · 本地预览";
    brandLogin.title = "本地预览";
    brandLogin.setAttribute("aria-label","青和本地预览");
    setStatus("内容只保存在此浏览器，不会发布到网站。");
    const writeButton=document.createElement("button");
    writeButton.className="cloud-button primary";
    panel.querySelector(".cloud-row-actions").append(writeButton);
    function showComposer(open){
      composer.hidden=!open;
      writeButton.textContent=open?"收起发布框":"＋ 写记录";
      writeButton.setAttribute("aria-expanded",String(open));
    }
    writeButton.onclick=()=>{showComposer(composer.hidden);if(!composer.hidden)caption.focus()};
    localGetPosts().then(async posts => {
      remotePosts = posts;
      showComposer(!posts.length);
      await renderJournal();
      if(posts.length) {
        status.textContent="本地已保存 "+posts.length+" 条 · 点击记录查看全文";
        requestAnimationFrame(()=>scrollTo(0,0));
      }
    }).catch(error=>{showComposer(true);status.textContent="本地记录加载失败，"+error.message});
  } else void checkLogin();
})();
