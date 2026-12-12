import { acceptInvite, handleAuthCallback, updateUser } from "@netlify/identity";

function showPasswordForm(type, token) {
  const isInvite = type === "invite";
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(34,39,34,.42);display:grid;place-items:center;padding:20px";
  overlay.innerHTML = `
    <section style="box-sizing:border-box;width:min(100%,420px);padding:28px;background:#fff;border-radius:16px;box-shadow:0 18px 60px rgba(0,0,0,.18);font-family:system-ui,sans-serif;color:#455449">
      <h2 style="margin:0 0 8px;font-size:21px">${isInvite ? "设置云同步密码" : "重设登录密码"}</h2>
      <p style="margin:0 0 18px;color:#737970;font-size:14px;line-height:1.6">${isInvite ? "设置完成后，用这个邮箱和密码在其他电脑登录，继续查看和发布日记。" : "设置一个新密码，之后用它登录日记并跨设备同步。"}</p>
      <form id="identity-invite-form">
        <label style="display:block;margin-bottom:6px;font-size:13px">密码</label>
        <input id="identity-invite-password" type="password" minlength="8" autocomplete="new-password" required placeholder="至少 8 位" style="box-sizing:border-box;width:100%;padding:11px 12px;border:1px solid #d9ded7;border-radius:8px;font-size:15px">
        <label style="display:block;margin:14px 0 6px;font-size:13px">再次输入密码</label>
        <input id="identity-invite-confirm" type="password" minlength="8" autocomplete="new-password" required placeholder="确认密码" style="box-sizing:border-box;width:100%;padding:11px 12px;border:1px solid #d9ded7;border-radius:8px;font-size:15px">
        <p id="identity-invite-status" role="status" style="min-height:20px;margin:10px 0;color:#a3483d;font-size:13px"></p>
        <button type="submit" style="width:100%;padding:11px;border:0;border-radius:8px;background:#708574;color:white;font-size:15px;cursor:pointer">完成账号设置</button>
      </form>
    </section>`;
  document.body.append(overlay);
  const form = overlay.querySelector("#identity-invite-form");
  const password = overlay.querySelector("#identity-invite-password");
  const confirm = overlay.querySelector("#identity-invite-confirm");
  const status = overlay.querySelector("#identity-invite-status");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (password.value !== confirm.value) {
      status.textContent = "两次输入的密码不一致。";
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    status.style.color = "#737970";
    status.textContent = "正在完成账号设置…";
    try {
      if (isInvite) await acceptInvite(token, password.value);
      else await updateUser({ password: password.value });
      history.replaceState(null, "", `${location.pathname}${location.search}`);
      status.style.color = "#52725a";
      status.textContent = "设置完成，正在打开日记…";
      location.reload();
    } catch (error) {
      status.style.color = "#a3483d";
      status.textContent = `设置失败：${error instanceof Error ? error.message : "请重新打开邀请邮件中的链接。"}`;
      button.disabled = false;
    }
  });
  password.focus();
}

try {
  const result = await handleAuthCallback();
  if (result?.type === "invite" && result.token) showPasswordForm("invite", result.token);
  else if (result?.type === "recovery") showPasswordForm("recovery", null);
} catch (error) {
  console.error("Netlify Identity callback failed:", error);
}
