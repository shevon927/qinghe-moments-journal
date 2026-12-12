import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";

const store = getStore("qinghe-journal-posts");
const json = (body, status = 200) => Response.json(body, { status });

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
    const user = await getUser();
    if (!user) return json({ error: "请先登录。" }, 401);
    const key = `user/${user.id}/posts`;

    if (request.method === "GET") {
      const saved = await store.get(key, { type: "text" });
      if (saved === null) return json({ posts: [] });
      try {
        const parsed = JSON.parse(saved);
        return json({ posts: Array.isArray(parsed) ? parsed : [] });
      } catch {
        return json({ error: "云端记录格式无法读取。" }, 500);
      }
    }

    if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
    verifyRequestOrigin(request);
    const body = await request.json();
    const list = body?.posts;
    if (!Array.isArray(list) || list.length > 5000 || !list.every(validPost)) {
      return json({ error: "记录内容不符合要求。" }, 400);
    }
    await store.set(key, JSON.stringify(list), { metadata: { owner: user.id, updatedAt: new Date().toISOString() } });
    return json({ saved: list.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "云同步失败。";
    return json({ error: message.slice(0, 240) }, 500);
  }
}
