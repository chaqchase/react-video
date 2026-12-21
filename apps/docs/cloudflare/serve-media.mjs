/** `bytes=a-b`, `bytes=a-`, or `bytes=-n`, as `[start, end]` inclusive, or null if it can't be served. */
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    return suffix === 0 ? null : [Math.max(0, size - suffix), size - 1];
  }
  const start = Number(match[1]);
  const end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  return start > end || start >= size ? null : [start, end];
}

/** Static assets always answer in full, but media players ask for ranges, and Safari insists on them. */
export async function serveMedia(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Allow-Headers": "Range",
      },
    });
  }
  const range = request.headers.get("Range");
  const headers = new Headers(request.headers);
  headers.delete("Range");
  const asset = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers }));
  if (asset.status !== 200) return asset;

  const full = new Headers(asset.headers);
  full.set("Accept-Ranges", "bytes");
  // Public demo files are also used by the playground's exported projects.
  full.set("Access-Control-Allow-Origin", "*");
  full.set("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges");
  if (!range || request.method !== "GET") return new Response(asset.body, { status: 200, headers: full });

  const body = await asset.arrayBuffer();
  const bounds = parseRange(range, body.byteLength);
  if (!bounds) {
    full.set("Content-Range", `bytes */${body.byteLength}`);
    full.delete("Content-Length");
    return new Response(null, { status: 416, headers: full });
  }
  const [start, end] = bounds;
  full.set("Content-Range", `bytes ${start}-${end}/${body.byteLength}`);
  full.set("Content-Length", String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers: full });
}
