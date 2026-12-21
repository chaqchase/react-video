// The Worker's entry: OpenNext's handler, behind a redirect from the domain the site
// used to have (it had a typo in it), and byte ranges for the demo media. Plain
// JavaScript, since the build writes the handler and it isn't there to type-check
// against until then.
import { serveMedia } from "./serve-media.mjs";
import handler from "../.open-next/worker.js";

const HOST = "react-video-kit.chaqchase.com";
const OLD_HOSTS = new Set(["react-vide-kit.chaqchase.com"]);

const worker = {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (OLD_HOSTS.has(url.hostname)) {
      url.hostname = HOST;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname.startsWith("/media/")) return serveMedia(request, env);
    return handler.fetch(request, env, ctx);
  },
};

export default worker;
