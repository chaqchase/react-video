import { generateCode, generateCss, installed, type BuilderConfig } from "./builder";

export function exportProject(state: BuilderConfig) {
  const plugins = installed(state);
  const dependencies = {
    "@types/react": "^19.0.0", "@types/react-dom": "^19.0.0",
    react: "^19.0.0", "react-dom": "^19.0.0", "react-video-kit": "^4.2.0",
    ...(plugins.some(({ id }) => id === "hls") ? { "hls.js": "^1.7.0" } : {}),
    ...(plugins.some(({ id }) => id === "dash") ? { dashjs: "^5.0.0" } : {}),
  };
  const base = "https://react-video-kit.chaqchase.com/media/";
  const player = generateCode(state)
    .replaceAll("/video.mp4", base + "sample-720.mp4")
    .replaceAll("/video-${height}.mp4", base + "sample-${height}.mp4")
    .replaceAll("/vertical.mp4", base + "sample-vertical.mp4")
    .replaceAll("/stream.m3u8", base + "hls/master.m3u8")
    .replaceAll("/live.m3u8", "https://react-video-kit.chaqchase.com/live/stream.m3u8")
    .replaceAll("/live-dvr.m3u8", "https://react-video-kit.chaqchase.com/live/dvr.m3u8")
    .replaceAll('"/manifest.mpd"', '"' + base + 'dash/manifest.mpd"')
    .replaceAll("/protected.mpd", base + "drm/manifest.mpd")
    .replaceAll("/first.mp4", base + "episodes/1.mp4")
    .replaceAll("/second.mp4", base + "episodes/2.mp4")
    .replaceAll('"/captions.en.vtt"', '"' + base + 'captions.en.vtt"')
    .replaceAll('"/chapters.vtt"', '"' + base + 'chapters.vtt"')
    .replaceAll('"/thumbnails.vtt"', '"' + base + 'thumbnails.vtt"');
  const files = {
    "public/index.html": '<div id="root"></div>',
    "src/index.tsx": 'import React from "react";\nimport { createRoot } from "react-dom/client";\nimport { Player } from "./Player";\nimport "./styles.css";\ncreateRoot(document.getElementById("root")!).render(<Player />);',
    "src/Player.tsx": 'import React from "react";\n' + player,
    "src/styles.css": generateCss(state.tokens),
  };
  return { files, dependencies };
}
