import { refreshSession, getUser, login, logout, verifyRequestOrigin } from "@netlify/identity";

const json = (body, status = 200) => Response.json(body, { status, headers: {"Cache-Control":"private, no-store"} });

export default async function auth(request) {
  try {
    if (request.method === "GET") {
      await refreshSession();
      const user = await getUser();
      if (!user) return json({ authenticated: false }, 401);
      return json({ authenticated: true, id: user.id, email: user.email ?? "", roles: user.roles ?? [] });
    }

    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    verifyRequestOrigin(request);

    const body = await request.json();
    if (body.action === "login") {
      const email = String(body.email ?? "").trim().slice(0, 254);
      const password = String(body.password ?? "");
      if (!email || !password || password.length > 512) return json({ error: "请输入邮箱和密码。" }, 400);
      const user = await login(email, password);
      return json({ authenticated: true, id: user.id, email: user.email ?? email, roles: user.roles ?? [] });
    }

    if (body.action === "logout") {
      await logout();
      return json({ authenticated: false });
    }

    return json({ error: "不支持的操作。" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "身份验证失败。";
    return json({ error: message.slice(0, 240) }, 401);
  }
}
