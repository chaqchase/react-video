import assert from "node:assert/strict";
import { serveMedia } from "../cloudflare/serve-media.mjs";

const address = "https://demo.test/media/sample.mp4";
const env = {
  ASSETS: {
    fetch(request) {
      assert.ok(["GET", "HEAD"].includes(request.method));
      assert.equal(request.headers.get("Range"), null);
      return new Response(request.method === "HEAD" ? null : "0123456789");
    },
  },
};
for (const [method, range, status, expected, bounds] of [
  ["OPTIONS", null, 204, ""],
  ["HEAD", null, 200, ""],
  ["GET", null, 200, "0123456789"],
  ["GET", "bytes=3-6", 206, "3456", "bytes 3-6/10"],
  ["GET", "bytes=-4", 206, "6789", "bytes 6-9/10"],
  ["GET", "bytes=8-", 206, "89", "bytes 8-9/10"],
  ["GET", "bytes=10-", 416, "", "bytes */10"],
]) {
  const headers = range ? { Range: range } : {};
  const response = await serveMedia(new Request(address, { method, headers }), env);
  assert.equal(response.status, status);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  if (bounds) assert.equal(response.headers.get("Content-Range"), bounds);
  if (method === "OPTIONS") assert.equal(response.headers.get("Access-Control-Allow-Headers"), "Range");
  assert.equal(await response.text(), expected);
}
console.log("Public sample requests and byte ranges passed.");
