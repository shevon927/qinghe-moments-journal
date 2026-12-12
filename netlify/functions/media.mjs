import { getStore } from "@netlify/blobs";
import { getUser, verifyRequestOrigin } from "@netlify/identity";

const store = getStore("qinghe-journal-media");
const MAX_BYTES = 4 * 1024 * 1024;
const json = (body, status = 200) => Response.json(body, { status });

function getMediaKey(request, userId) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{1,100}$/.test(id)) return null;
  return `user/${userId}/${id}`;
}

export default async function media(request) {
  try {
    const user = await getUser();
    if (!user) return json({ error: "请先登录。" }, 401);
    const key = getMediaKey(request, user.id);
    if (!key) return json({ error: "媒体编号无效。" }, 400);

    if (request.method === "GET") {
      const item = await store.getWithMetadata(key, { type: "blob" });
      if (!item) return new Response("Not found", { status: 404 });
      return new Response(item.data, {
        headers: {
          "Content-Type": item.metadata?.contentType ?? "application/octet-stream",
          "Cache-Control": "private, max-age=3600",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
    verifyRequestOrigin(request);
    const type = request.headers.get("content-type")?.split(";")[0] ?? "";
    if (!/^(image|video)\//.test(type)) return json({ error: "仅支持图片和视频。" }, 415);
    const data = await request.blob();
    if (!data.size || data.size > MAX_BYTES) return json({ error: "单个媒体文件不能超过 4 MB。" }, 413);
    await store.set(key, data, { metadata: { contentType: type } });
    return json({ saved: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "媒体同步失败。";
    return json({ error: message.slice(0, 240) }, 500);
  }
}
