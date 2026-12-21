"use client";

import { definePlugin } from "../../core/plugin";

export function embedSource(src: string) {
  let url: URL;
  try { url = new URL(src); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www[.]/, "");
  const [, first, second] = url.pathname.split("/");
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = host === "vimeo.com" ? first : first === "video" ? second : null;
    if (id && /^[0-9]+$/.test(id)) return { name: "vimeo", id } as const;
  }
  const id = host === "youtu.be" ? first :
    host === "youtube.com" || host === "m.youtube.com" ?
      first === "watch" ? url.searchParams.get("v") : first === "embed" || first === "shorts" ? second : null
    : null;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? { name: "youtube", id } as const : null;
}

export const embeds = definePlugin("embeds", () => ({
  setup(context) {
    for (const name of ["youtube", "vimeo"] as const) {
      context.registerProvider({
        name,
        canPlay: ({ src }) => embedSource(src)?.name === name,
        load: async () => (await import("./provider")).providerFor(name),
      });
    }
  },
}));
