import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
const MAX_CHUNK_BYTES = 3 * 1024 * 1024;
const json = (body, status = 200) => Response.json(body, { status });

function getMediaId(request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{1,100}$/.test(id)) return null;
  return id;
}

export default async function media(request) {
  try {
    const store = getStore({name:"qinghe-journal-media", consistency:"strong"});
    const id = getMediaId(request);
    if (!id) return json({ error: "媒体编号无效。" }, 400);

    if (request.method === "GET") {
      let item = await store.getWithMetadata(`public/${id}`, { type: "blob" });
      let isLegacyPrivateMedia = false;
      if (!item) {
        try {
          const user = await getUser();
          if (user?.roles?.includes("owner")) {
            item = await store.getWithMetadata(`user/${user.id}/${id}`, { type: "blob" });
            isLegacyPrivateMedia = Boolean(item);
          }
        } catch {}
      }
      if (!item) return new Response("Not found", { status: 404 });
      const offset = Number(new URL(request.url).searchParams.get("offset") || 0);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset >= item.data.size) return new Response(null,{status:416});
      const data = new URL(request.url).searchParams.has("offset") ? item.data.slice(offset, offset + MAX_CHUNK_BYTES) : item.data;
      return new Response(data, {
        headers: {
          "Content-Type": item.metadata?.contentType ?? "application/octet-stream",
          "Cache-Control": isLegacyPrivateMedia ? "private, no-store" : "public, max-age=3600",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
    verifyRequestOrigin(request);
    const user = await getUser();
    if (!user) return json({ error: "作者登录后才能发布媒体。" }, 401);
    if (!user.roles?.includes("owner")) return json({ error: "此账号尚未设置作者权限。" }, 403);
    const type = request.headers.get("content-type")?.split(";")[0] ?? "";
    if (!/^(image|video)\//.test(type)) return json({ error: "仅支持图片和视频。" }, 415);
    const url = new URL(request.url);
    const partParam = url.searchParams.get("part");
    const partsParam = url.searchParams.get("parts");
    if (partParam !== null || partsParam !== null) {
      const part = Number(partParam);
      const parts = Number(partsParam);
      if (!Number.isInteger(part) || !Number.isInteger(parts) || parts < 2 || parts > Math.ceil(MAX_TOTAL_BYTES / MAX_CHUNK_BYTES) || part < 0 || part >= parts) {
        return json({ error: "分片参数无效。" }, 400);
      }
      const chunk = await request.blob();
      if (!chunk.size || chunk.size > MAX_CHUNK_BYTES) return json({ error: "媒体分片大小无效。" }, 413);
      const prefix = `uploads/${user.id}/${id}/${parts}`;
      const chunkKey = `${prefix}/${part}`;
      await store.set(chunkKey, chunk);
      if (part !== parts - 1) return json({ saved: true, complete: false });
      const chunks = await Promise.all(Array.from({ length: parts }, (_, index) => store.get(`${prefix}/${index}`, { type: "blob" })));
      if (chunks.some(item => !item)) return json({ error: "媒体分片不完整，请重试同步。" }, 409);
      const data = new Blob(chunks, { type });
      if (!data.size || data.size > MAX_TOTAL_BYTES) return json({ error: "单个媒体文件不能超过 100 MB。" }, 413);
      await store.set(`public/${id}`, data, { metadata: { contentType: type, owner: user.id, visibility: "public" } });
      await Promise.all(Array.from({ length: parts }, (_, index) => store.delete(`${prefix}/${index}`)));
      return json({ saved: true, complete: true });
    }

    const data = await request.blob();
    if (!data.size || data.size > MAX_BYTES) return json({ error: "单次媒体上传不能超过 4 MB。" }, 413);
    await store.set(`public/${id}`, data, { metadata: { contentType: type, owner: user.id, visibility: "public" } });
    return json({ saved: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "媒体同步失败。";
    return json({ error: message.slice(0, 240) }, 500);
  }
}
