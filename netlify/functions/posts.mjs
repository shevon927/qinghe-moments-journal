import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";

const json = (body, status = 200) => Response.json(body, { status });
const publicKey = "public/posts";

async function readPosts(store, key) {
  const saved = await store.get(key, { type: "text" });
  if (saved === null) return [];
  const parsed = JSON.parse(saved);
  return Array.isArray(parsed) ? parsed : [];
}

function validPost(post) {
  if (!post || typeof post !== "object" || Array.isArray(post)) return false;
  if (!/^[\w-]{1,100}$/.test(String(post.id ?? ""))) return false;
  if (typeof post.text !== "string" || post.text.length > 50000) return false;
  if (!Array.isArray(post.media) || post.media.length > 20) return false;
  if (!Array.isArray(post.tags) || post.tags.length > 8) return false;
  if (post.tags.some(tag => typeof tag !== "string" || !/^[\p{L}\p{N}\s·_-]{1,32}$/u.test(tag))) return false;
  if (post.media.some(media => !media || typeof media !== "object" || !/^[\w-]{1,100}$/.test(String(media.key ?? "")) || !/^(image|video)\//.test(String(media.type ?? "")))) return false;
  return true;
}

export default async function posts(request) {
  try {
    const store = getStore({name:"qinghe-journal-posts", consistency:"strong"});
    if (request.method === "GET") {
      const published = await readPosts(store, publicKey);
      let legacyPosts = [];
      try {
        const user = await getUser();
        if (user?.roles?.includes("owner")) legacyPosts = await readPosts(store, `user/${user.id}/posts`);
      } catch {}
      return Response.json({ posts: published, legacyPosts }, { headers: { "Cache-Control": "private, no-store" } });
    }

    if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
    verifyRequestOrigin(request);
    const user = await getUser();
    if (!user) return json({ error: "作者登录后才能发布或管理文章。" }, 401);
    if (!user.roles?.includes("owner")) return json({ error: "此账号尚未设置作者权限。" }, 403);

    const body = await request.json();
    const list = body?.posts;
    if (!Array.isArray(list) || list.length > 5000 || !list.every(validPost)) {
      return json({ error: "记录内容不符合要求。" }, 400);
    }
    await store.set(publicKey, JSON.stringify(list), { metadata: { owner: user.id, visibility: "public", updatedAt: new Date().toISOString() } });
    return json({ saved: list.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "云同步失败。";
    return json({ error: message.slice(0, 240) }, 500);
  }
}
