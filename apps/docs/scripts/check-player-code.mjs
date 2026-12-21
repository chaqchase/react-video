// Compile actual playground output against the workspace package, including optional plugins.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const require = createRequire(new URL("../../../packages/core/package.json", import.meta.url));
const { buildSync } = require("esbuild");
const dir = mkdtempSync(join(process.cwd(), ".player-check-"));
try {
  const outfile = join(dir, "builder.cjs");
  buildSync({
    stdin: {
      contents: 'export * from "./lib/builder"; export * from "./lib/export-project"; export { DEFAULTS } from "./components/playground/url-state";',
      resolveDir: process.cwd(),
    },
    bundle: true, platform: "node", external: ["react", "react-video-kit"], outfile,
  });
  const { exportProject, generateCode, DEFAULTS, PLUGINS, SOURCES } = require(outfile);
  const css = join(dir, "style.d.ts");
  writeFileSync(css, 'declare module "*.css";');
  const files = [css];
  function check(name, config) {
    const path = join(dir, name + ".tsx");
    writeFileSync(path, generateCode({ ...DEFAULTS, ...config }));
    files.push(path);
  }
  for (const { id } of SOURCES) check(id, { source: id });
  for (const { id } of PLUGINS) check("only-" + id, { plugins: [id] });
  for (const layout of ["complete", "minimal"]) {
    check(layout + "-empty", { layout, plugins: [] });
    check(layout + "-all", { layout, plugins: PLUGINS.map(({ id }) => id), touch: true, feed: true });
  }
  // Bundle each starter project as a browser app, with the workspace build standing in
  // for the next npm release. Validate the public samples even when the site is offline.
  const projects = [
    ...SOURCES.map(({ id }) => ({ source: id })),
    { layout: "minimal", plugins: ["transcript", "captions", "bookmarks", "caption-style"] },
    { plugins: ["playlist", "episodes", "chapters", "thumbnails"] },
    { plugins: ["embeds"], previewUrl: "https://youtu.be/abc123def45?token=private" },
    { source: "hls", previewUrl: "https://example.test/movie.m3u8?token=private" },
  ];
  for (const [i, config] of projects.entries()) {
    const project = exportProject({ ...DEFAULTS, ...config });
    const { peerDependencies } = require("./package.json");
    for (const engine of ["hls.js", "dashjs"]) {
      if (project.dependencies[engine]) assert.equal(project.dependencies[engine], peerDependencies[engine]);
    }
    const folder = join(dir, "project-" + i);
    mkdirSync(join(folder, "src"), { recursive: true });
    mkdirSync(join(folder, "public"));
    for (const [name, contents] of Object.entries(project.files)) {
      assert.doesNotMatch(contents, /token=private|abc123def45|example[.]test/);
      writeFileSync(join(folder, name), contents);
    }
    const source = project.files["src/Player.tsx"];
    for (const [, asset] of source.matchAll(/https:\/\/react-video-kit[.]chaqchase[.]com\/media\/([^"`]+)["`]/g)) {
      for (const height of [720, 360, 270]) {
        const path = join("public/media", asset.replace("${height}", String(height)));
        if (existsSync("public/media/sample-720.mp4")) assert.ok(existsSync(path), path);
      }
    }
    if (config.source === "drm") assert.ok(source.includes("/media/drm/manifest.mpd"));
    if (config.source === "live") assert.ok(source.includes("/live/stream.m3u8"));
    if (config.source === "dvr") assert.ok(source.includes("/live/dvr.m3u8"));
    const entry = join(folder, "src/index.tsx");
    buildSync({
      entryPoints: [entry], platform: "browser", bundle: true, write: false,
      outdir: join(folder, "dist"), external: ["hls.js", "dashjs"],
    });
  }
  console.log("Bundled " + projects.length + " exported projects.");
  const program = ts.createProgram(files, {
    noEmit: true, strict: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
  });
  const errors = ts.getPreEmitDiagnostics(program);
  if (errors.length) {
    console.error(ts.formatDiagnostics(errors, { getCanonicalFileName: name => name, getCurrentDirectory: process.cwd, getNewLine: () => "\n" }));
    process.exitCode = 1;
  } else console.log("Compiled " + (files.length - 1) + " playground examples.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
