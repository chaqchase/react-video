# Contributing

## Setup

You need Node 24 (see `.node-version`) and pnpm 11. Run `corepack enable`, or let pnpm 9.7+ switch itself using the `packageManager` field. You only need `ffmpeg`, version 8.1 or newer, to generate test media.

```bash
pnpm install
pnpm media   # generate test media into apps/docs/public/media
pnpm build
```

## Checks

CI runs these, and all of them feed the single required `ci-ok` check.

| Command | What it checks |
| --- | --- |
| `pnpm typecheck` | TypeScript across the workspace |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests on React 19; set `REACT_VERSION=18` for React 18 |
| `pnpm size` | Size budget for each entry |
| `pnpm lint:pkg` | `publint` and `attw` against the packed tarball |
| `pnpm --filter react-video-kit test:treeshake` | Unused parts drop out in esbuild, Rollup, and webpack |
| `pnpm test:ssr` | Packed tarball in real Next.js apps, including Turbopack tree-shaking |
| `pnpm --filter docs check` | Generated plugin data, example registration, docs links TypeScript compilation of playground output, exported project bundles and public demo media range requests |
| `pnpm test:e2e` | Docs examples in Chrome, Firefox, and WebKit |

Without Chrome installed, the `chrome` Playwright project falls back to bundled Chromium, which can't play H.264. Set `E2E_CHROME_CHANNEL=chrome` when Chrome is available.

## Definition of done

Every feature PR includes the code, tests, a size budget, a docs page, an example registered in `apps/docs/examples/registry.ts`, and a changeset.

## Device checklist

CI can't reach hardware or real services, so nothing below has run yet. The public docs don't list these, so keep this up to date and run through it before a stable release.

- **iPhone and iPad:** native HLS and `preferEngine`, DASH through Managed Media Source, native fullscreen and its caption handover, subtitles from native HLS, native live, touch gestures, the 4 second idle wait, the autoplay muted fallback, and keeping autoplay permission between playlist items. Neither ad engine has run on these devices.
- **Desktop Safari:** fullscreen, which WebKit won't enter headless, and picture in picture's presentation mode. Audio tracks from a real multi-language stream. Whether AirPlay can send protected content.
- **Any browser:** picture in picture and orientation locking, which only have simulated or no tests. The autoplay fallback against a browser's real refusal. Managed Media Source. Lock screens, notifications, and hardware media keys through Media Session.
- **Touch controls** — On iOS and Android, cancel a hold with a second touch, swipe across a seekable video, scroll vertically, pinch a mismatched frame, and verify the screen lock releases. Check that ending a hold restores the selected speed.
- **Hosted players** — Try public YouTube and Vimeo videos after consent. Check SDK loading, a blocked script, seeking and changing source during playback. Confirm that leaving the iframe stops audio.
- **Account progress** — Test two sessions with the same content ID and different signed URLs. Check restart, resume, declined prompts, network failure and clearing progress near the end.
- **Playground** — After publishing, open a StackBlitz project from each template. Confirm the generated player starts with its sample assets or documented stream placeholders. Keep private URLs out of exported files.
- **AirPlay:** the real picker and a real device.
- **Chromecast:** a session with the real Cast SDK and a real device, plus DRM over Cast on the default and a custom receiver.
- **Ads:** `ima()` against Google's real SDK and real ad tags, including its countdown, skip button, and any mid-roll or post-roll.
- **DRM:** Widevine, PlayReady, and FairPlay against a licence server. Only Clear Key through dash.js has run with real decryption, in Chromium and Firefox.
- **Streaming:** DASH live against any stream. Live has only run against the simulated HLS stream.
- **Quality:** the hidden menu row during native HLS.
- **Google Analytics:** a real GA4 property. Check `video_start`, `video_progress`, and `video_complete` in DebugView through both `gtag` and Tag Manager, that Consent Mode holds them back when denied, and that the parameters show up once they're registered as custom dimensions.
- **Error codes:** the paths only fake engines have reached. A real `hls-key` and `hls-codecs` from hls.js, `dash-unsupported` from dash.js, the `keystatuseschange` failures (`drm-output-restricted`, `drm-expired`) from a real CDM, `drm-license` and `drm-denied` from a real licence server, `ads-*` from real IMA tags, and `cast-*` from a real Cast session.
- **Assistive technology:** VoiceOver on macOS and iOS, NVDA and JAWS on Windows, TalkBack on Android, Voice Control, and real switch devices. `e2e/a11y.spec.ts` checks names, roles, values, and focus, but not what's actually spoken or how a real device drives it. Listen for each control's name and value, for each announcement being said once (buffering, skip, up next, unmute, ads, casting, errors), and for the transcript's current line.
- **Tab order:** Safari and Firefox, which only have Chromium's results to go on. Bar themes keep DOM order because `reading-flow: flex-visual` skipped most controls under `display: contents` groups in Chromium 156, so try it again as browsers change.

## Releases

Changesets drives releases, and `release.yml` publishes with npm trusted publishing from the `npm` environment.

- `main` is v4, and publishes to `latest`. There's no pre-release mode.
- `v3` maintains 3.x. Publish from it with `--tag v3`, so a patch never takes `latest` from v4.
- Cherry-pick between branches; never merge them.

## Deploying the docs

The site is one Cloudflare Worker, `react-video-kit-docs`, served at `react-video-kit.chaqchase.com` and deployed with the `cf` CLI. OpenNext builds the Next.js app in `apps/docs`, and `apps/docs/cloudflare` deploys it. That folder is its own package so `cf` doesn't detect Next.js and run its own build. Its `worker.mjs` wraps OpenNext's handler to:

- redirect the old `react-vide-kit.chaqchase.com` to the new domain
- answer byte ranges for `/media/*`, which static assets don't, and which Safari needs to play video

To deploy:

- Run `pnpm media` first. `public/media` is gitignored, and the demos ship without it.
- Log in once with `pnpm --filter docs-cloudflare exec cf auth login`.
- From `apps/docs`, run `pnpm run deploy`. It builds for Cloudflare, then runs `cf deploy`. Use `pnpm run`, because `pnpm deploy` is a built-in pnpm command.
- To check without uploading, run `pnpm build:cloudflare`, then `pnpm run deploy --dry-run` in `apps/docs/cloudflare`.

Pages must stay prerendered. The Worker has no filesystem, so a route that reads `content/` or `examples/` at request time fails there, even though `next start` serves it.
