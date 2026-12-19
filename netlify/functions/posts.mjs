import archive from "../../src/journal.mjs";
const mediaKeys=new Set(archive.flatMap(p=>p.media.map(m=>m.key)));
import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";

const json = (body, status = 200) => Response.json(body, { status });
const publicKey = "public/posts";

async function visiblePosts(store) {
  const [current, deleted] = await Promise.all([readPosts(store,publicKey),readPosts(store,"journal/deleted")]);
  const ids = new Set([...current.map(p=>p.id),...deleted]);
  return [...current,...archive.filter(p=>!ids.has(p.id))].sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
}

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
  if (post.tags.some(tag => typeof tag !== "string" || !/^[\p{L}\p{N}\s.·_-]{1,32}$/u.test(tag))) return false;
  if (post.media.some(media => !media || typeof media !== "object" || !/^[\w-]{1,100}$/.test(String(media.key ?? "")) || !/^(image|video)\//.test(String(media.type ?? "")))) return false;
  return true;
}

export default async function posts(request) {
  try {
    const store = getStore({name:"qinghe-journal-posts", consistency:"strong"});
    if (request.method === "GET") {
      const published = await visiblePosts(store);
      const assets = {};
      for(const p of published)for(const m of p.media||[]){
        if(mediaKeys.has(m.key))assets[m.key]="/Qinghe-media/"+m.key+(m.type==="video/mp4"?".mp4":".jpg");
      }
      return Response.json({ posts: published, assets }, { headers: { "Cache-Control": "private, no-store" } });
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
    const current = await visiblePosts(store);
    if (body.base !== JSON.stringify(current)) return json({error:"其他页面已更新记录，请刷新后再试。"},409);
    const removed = current.filter(old => !list.some(post => post.id === old.id));
    if (removed.length) {
      const ids = await readPosts(store,"journal/deleted");
      await store.set("journal/deleted",JSON.stringify([...new Set([...ids,...removed.map(p=>p.id)])]));
    }
    await store.set(publicKey, JSON.stringify(list), { metadata: { owner: user.id, visibility: "public", updatedAt: new Date().toISOString() } });
    return json({ saved: list.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "云同步失败。";
    return json({ error: message.slice(0, 240) }, 500);
  }
}
